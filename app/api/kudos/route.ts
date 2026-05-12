import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAllKudosPage } from '@/lib/kudos/queries';
import {
  filterParamsSchema,
  paginationParamsSchema,
} from '@/lib/kudos/validation';
import { respond } from '@/lib/api/respond';

/**
 * GET /api/kudos
 *
 * Returns a single batch of the All Kudos feed for the current viewer.
 * The client calls this on every `Load more` click to fetch the next
 * page (page=N+1) and append the items to its accumulator. Initial
 * batch is fetched server-side by the page Server Component, NOT via
 * this route (page=1 on mount).
 *
 * Thin handler per constitution §II — validates query params with
 * Zod, resolves auth via the SSR client, delegates the read to
 * `lib/kudos/queries.getAllKudosPage`, and returns the typed envelope
 * unchanged. Errors flow through `respond.error` so no internals leak.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  const pagination = paginationParamsSchema.safeParse({
    page: params.get('page'),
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
      page: pagination.data.page,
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
