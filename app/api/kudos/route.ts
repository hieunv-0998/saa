import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAllKudosPage } from '@/lib/kudos/queries';
import { sendKudos } from '@/lib/kudos/mutations';
import {
  EventClosedError,
  InvalidPayloadError,
  RateLimitError,
  toErrorResponse,
} from '@/lib/kudos/errors';
import {
  filterParamsSchema,
  kudosCreateSchema,
  paginationParamsSchema,
} from '@/lib/kudos/validation';
import { getEventConfig } from '@/lib/content/event';
import { respond } from '@/lib/api/respond';

/**
 * GET /api/kudos
 *
 * Returns a single batch of the All Kudos feed for the current viewer.
 * Cursor-paginated — the client calls this with the previous batch's
 * `nextCursor` to fetch the following batch and append items to its
 * accumulator. Omitting `cursor` returns the first batch. The initial
 * batch is fetched server-side by the page Server Component, NOT via
 * this route.
 *
 * Thin handler per constitution §II — validates query params with
 * Zod, resolves auth via the SSR client, delegates the read to
 * `lib/kudos/queries.getAllKudosPage`, and returns the typed envelope
 * unchanged. Errors flow through `respond.error` so no internals leak.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  const pagination = paginationParamsSchema.safeParse({
    cursor: params.get('cursor') ?? undefined,
    limit: params.get('limit'),
  });
  if (!pagination.success) {
    return respond.error(
      'invalid_pagination',
      pagination.error.issues.map((issue) => issue.message).join('; '),
      400,
    );
  }

  const filter = filterParamsSchema.safeParse({
    hashtag: params.get('hashtag') ?? undefined,
    department: params.get('department') ?? undefined,
  });
  if (!filter.success) {
    return respond.error(
      'invalid_filter',
      filter.error.issues.map((issue) => issue.message).join('; '),
      400,
    );
  }

  let viewerId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    viewerId = data.user?.id ?? null;
  } catch {
    // Supabase unreachable — fall through with viewerId = null. Mock
    // data path tolerates this; real queries will return public
    // (non-viewer-personalised) results which is the safe default.
  }

  try {
    const result = await getAllKudosPage({
      cursor: pagination.data.cursor ?? null,
      limit: pagination.data.limit,
      hashtagId: filter.data.hashtag ?? null,
      departmentId: filter.data.department ?? null,
      viewerId,
    });
    return respond.ok(result);
  } catch (error) {
    console.error('[GET /api/kudos] failed', error);
    return respond.error(
      'kudos_feed_failed',
      'Failed to load Kudos. Please try again.',
      500,
    );
  }
}

/**
 * POST /api/kudos
 *
 * The send-Kudos modal's submit endpoint (T018). Thin handler per
 * constitution §II — Zod-validate the body, resolve auth, run the
 * event-closed gate, delegate to `sendKudos`, and translate tagged
 * errors via `toErrorResponse` back to spec.md's envelope shapes.
 *
 * Surrounding service layer:
 *   - `kudosCreateSchema` defines the body shape (FR-002, FR-010).
 *   - `sendKudos` runs the 4 server-side guards + rate-limit + the
 *     `fn_create_kudos` RPC and throws tagged classes from
 *     `lib/kudos/errors.ts`.
 *   - `toErrorResponse` maps every tagged class to its
 *     `(code, message, status)` envelope per plan.md §Error envelope
 *     → tagged error class mapping.
 *
 * Error envelopes (per spec.md §POST /api/kudos):
 *   - 400 invalid_payload      — Zod-rejected body OR file/image issue
 *   - 400 kudos_self_send      — sender == recipient
 *   - 400 recipient_unknown    — picker→submit deactivation race
 *   - 400 hashtag_unknown      — payload hashtag id not in `hashtags`
 *   - 400 image_unknown        — image path not owned by sender
 *   - 400 mention_unknown      — mention user-id no longer active
 *   - 401 unauthorized         — no Supabase session
 *   - 403 event_closed         — Sun* Awards event not yet active
 *   - 429 rate_limited         — sender > FR-019 cap (+ Retry-After hdr)
 *   - 500 kudos_create_failed  — DB exception or unknown failure
 */
export async function POST(req: NextRequest) {
  // 1. Auth check — 401 if no session. Constitution §IV.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return respond.error(
      'unauthorized',
      'Authentication required.',
      401,
    );
  }

  // 2. Event-closed gate — 403 if `startsAt` is set AND in the future
  //    (pre-launch). `getEventConfig()` returns `startsAt: Date | null`;
  //    null = no fixed start configured = treat as active (dev / staging
  //    default). Past `startsAt` = active. Future `startsAt` = closed.
  const event = getEventConfig();
  if (event.startsAt && event.startsAt.getTime() > Date.now()) {
    const tuple = toErrorResponse(
      new EventClosedError(
        'Sun* Awards event has not started yet.',
      ),
    );
    return respond.error(tuple.code, tuple.message, tuple.status);
  }

  // 3. Body parse + Zod validation.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return respond.error(
      'invalid_payload',
      'Request body is not valid JSON.',
      400,
    );
  }
  const parsed = kudosCreateSchema.safeParse(body);
  if (!parsed.success) {
    // Include the failing field path so the client can pinpoint which
    // value is wrong (e.g. `hashtagIds.0: Invalid UUID`). Without the
    // path, every UUID failure read as a generic "Invalid UUID" which
    // was un-debuggable when mock-data hashtag ids weren't UUID-shaped.
    const tuple = toErrorResponse(
      new InvalidPayloadError(
        parsed.error.issues
          .map((issue) => {
            const path = issue.path.length > 0 ? issue.path.join('.') : 'body';
            return `${path}: ${issue.message}`;
          })
          .join('; '),
      ),
    );
    return respond.error(tuple.code, tuple.message, tuple.status);
  }

  // 4. Delegate to the service layer. Every thrown error is a tagged
  //    class (or unknown → catch-all 500). `toErrorResponse` resolves
  //    the matching envelope.
  try {
    const card = await sendKudos({
      senderId: user.id,
      payload: parsed.data,
    });
    return respond.ok({ data: card }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/kudos] failed', error);
    const tuple = toErrorResponse(error);
    // RateLimitError carries `retryAfter` — surface it as the
    // standard HTTP header so the client's cooldown UI stays in
    // sync with the server's bucket reset.
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: { code: tuple.code, message: tuple.message } },
        {
          status: tuple.status,
          headers: { 'Retry-After': String(error.retryAfter) },
        },
      );
    }
    return respond.error(tuple.code, tuple.message, tuple.status);
  }
}
