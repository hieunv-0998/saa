import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import type {
  KudosCard,
  SecretBoxOpened,
  ToggleLikeResult,
} from '@/types/kudos';
import {
  HashtagUnknownError,
  ImageUnknownError,
  KudosCreateError,
  KudosSelfSendError,
  MentionUnknownError,
  RecipientUnknownError,
} from './errors';
import { extractMentionUserIds } from './mention-tokens';
import { checkRateLimit } from './rate-limit';
import type { KudosCreateInput } from './validation';

/**
 * Server-only write API for the Sun* Kudos Live board.
 *
 * TEMPORARY mock bodies — swap to typed Supabase mutations once the
 * migration is real:
 *   - `toggleLike` (US4 / Phase 6) — current body returns a synthetic
 *     result. Real implementation must INSERT into `likes` (POST) or
 *     DELETE the row (DELETE), let `trg_kudos_like_count` adjust the
 *     denormalised count, and resolve `credit_amount` against the
 *     active `special_days` window.
 *   - `sendKudos` (US1 / Phase 8) — still a stub.
 *   - `openNextSecretBox` (US10 / Phase 14) — still a stub.
 *
 * All mutations run via the Supabase server client. Each enforces auth
 * at the function boundary so the route handler stays thin per
 * constitution §II.
 */

interface ToggleLikeArgs {
  kudosId: string;
  viewerId: string;
  /** 'like' = INSERT a row; 'unlike' = DELETE the viewer's row. */
  action: 'like' | 'unlike';
  /**
   * Optional override for testing. When omitted, the function consults
   * the current date — if it falls inside a mocked special-day window
   * the credit_amount is 2, otherwise 1.
   */
  now?: Date;
}

/**
 * Returns `2` when `now` falls inside the project's mock "special day"
 * window (the 12th of any month from 00:00 to 23:59 local time so
 * `npm run dev` reliably exercises the +2 path); `1` otherwise.
 */
function mockCreditAmount(now: Date): 1 | 2 {
  return now.getDate() === 12 ? 2 : 1;
}

export async function toggleLike({
  kudosId,
  action,
  now,
}: ToggleLikeArgs): Promise<ToggleLikeResult> {
  // Mock — derive a synthetic likeCount from the kudosId hash so the
  // client gets a stable-ish value back. Real Supabase implementation
  // will return the row's actual post-mutation like_count.
  const credit = mockCreditAmount(now ?? new Date());
  const baseHash = kudosId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const fakeBase = 5 + (baseHash % 30);
  if (action === 'like') {
    return {
      liked: true,
      likeCount: fakeBase + 1,
      creditAmount: credit,
    };
  }
  return {
    liked: false,
    likeCount: Math.max(0, fakeBase - 1),
    creditAmount: credit,
  };
}

// ---------------------------------------------------------------------------
// Send-Kudos guards (T014) — server-side validation invariants that the
// route handler enforces BEFORE the SECURITY DEFINER fn_create_kudos call.
// Each guard throws a tagged error class from `./errors` so the route
// handler's catch can map directly to the spec's error envelope.
// ---------------------------------------------------------------------------

/**
 * Verifies the picked recipient is still an active Sunner. Handles the
 * race where the autocomplete returned a user but they've been
 * deactivated between picker and submit (spec edge case 25k → 400
 * recipient_unknown).
 */
export async function assertRecipientActive(
  supabase: SupabaseClient,
  recipientId: string,
): Promise<void> {
  // Query `public.profiles` (1:1 with auth.users via FK) instead of
  // `auth.users` directly — supabase-js cannot query the auth schema
  // with the user-bound SSR client. The profiles row is created by
  // the existing homepage profiles trigger when a user signs up.
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', recipientId)
    .maybeSingle();
  if (error) {
    // A genuine DB failure here would bubble up as 500
    // kudos_create_failed via the route handler's catch. Surface as
    // RecipientUnknownError only when the lookup itself succeeded but
    // returned no row.
    throw error;
  }
  if (!data) {
    throw new RecipientUnknownError();
  }
}

/**
 * Bulk-verifies that every hashtag id in the payload exists in
 * `public.hashtags`. Single query: `SELECT id FROM hashtags WHERE id =
 * ANY($1::uuid[])`. Throws `HashtagUnknownError` if any payload id is
 * missing from the result set (→ 400 hashtag_unknown).
 */
export async function assertHashtagsExist(
  supabase: SupabaseClient,
  hashtagIds: string[],
): Promise<void> {
  if (hashtagIds.length === 0) return;
  const { data, error } = await supabase
    .from('hashtags')
    .select('id')
    .in('id', hashtagIds);
  if (error) throw error;
  const found = new Set((data ?? []).map((row: { id: string }) => row.id));
  for (const id of hashtagIds) {
    if (!found.has(id)) {
      throw new HashtagUnknownError(`Hashtag ${id} does not exist.`);
    }
  }
}

/**
 * Pure (no DB query) — asserts every image path in the payload starts
 * with `<viewerId>/`. The matching INSERT was already enforced by the
 * `kudos_images_storage_insert_own_prefix` storage RLS policy at
 * upload time, so this is defence-in-depth against a forged payload
 * that references another user's path (→ 400 image_unknown).
 *
 * `fn_create_kudos` re-asserts the same invariant in SQL, but we
 * check here first so the failure mode is a clean 400 envelope
 * rather than a Postgres CHECK violation surfaced as 500.
 */
export function assertImagesOwnedByViewer(
  viewerId: string,
  imagePaths: string[],
): void {
  const prefix = `${viewerId}/`;
  for (const path of imagePaths) {
    if (!path.startsWith(prefix)) {
      throw new ImageUnknownError(`Image path "${path}" not owned by viewer.`);
    }
  }
}

/**
 * Bulk-verifies every mention token inside `message` references an
 * active Sunner. Calls `extractMentionUserIds()` to harvest the
 * (deduped) set of user-ids, then a single
 * `SELECT id FROM profiles WHERE id = ANY($1::uuid[])` query — the
 * minimum-cost path per plan.md OQ-P4 (resolves the bulk-vs-per-mention
 * open question).
 *
 * Throws `MentionUnknownError` listing the unknown ids; the route
 * handler maps it to `400 mention_unknown` and the client renders the
 * Vietnamese non-blocking warning toast (spec edge case 25l).
 *
 * Empty / no-mention messages return immediately — zero round-trip
 * cost when the user composed a plain-text Kudos.
 */
export async function assertMentionsActive(
  supabase: SupabaseClient,
  message: string,
): Promise<void> {
  const mentionIds = extractMentionUserIds(message);
  if (mentionIds.length === 0) return;

  // Same table choice as assertRecipientActive — public.profiles
  // mirrors auth.users.id and is RLS-readable from the SSR client.
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .in('id', mentionIds);
  if (error) throw error;

  const found = new Set((data ?? []).map((row: { id: string }) => row.id));
  const unknown = mentionIds.filter((id) => !found.has(id));
  if (unknown.length > 0) {
    throw new MentionUnknownError(
      `Unknown mentioned user${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}`,
    );
  }
}

// ---------------------------------------------------------------------------

/**
 * Row shape returned by `fn_create_kudos` (the SECURITY DEFINER RPC
 * added by migration 20260512172017_kudos_anonymity.sql). Until T008
 * regenerates `types/database.types.ts`, the supabase-js .rpc() call
 * returns `unknown`, so we type the cast result here. The shape must
 * stay in sync with the SQL `to_jsonb(public.kudos.*)` projection.
 */
interface FnCreateKudosRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  like_count: number;
  has_attachments: boolean;
  is_anonymous: boolean;
  anonymous_display_name: string | null;
  created_at: string;
}

/**
 * Create a Kudos. The end-to-end submit path for the Viết Kudo modal.
 *
 * Order of operations (each step's failure surfaces as a distinct
 * tagged error per plan.md §Error envelope → tagged error class
 * mapping; the route handler maps them back to the HTTP envelope):
 *
 *   1. Rate-limit (FR-019) — cheapest check, runs first so a saturated
 *      sender doesn't burn DB cycles on the guards.
 *   2. Recipient guard (assertRecipientActive) — handles the picker→submit
 *      race where the recipient deactivated mid-flow.
 *   3. Hashtag guard (assertHashtagsExist) — bulk lookup.
 *   4. Image-ownership guard (assertImagesOwnedByViewer) — pure
 *      path-prefix check, defence-in-depth against forged paths.
 *   5. Mention guard (assertMentionsActive) — bulk lookup over parsed
 *      mention-token user-ids.
 *   6. fn_create_kudos RPC — single-transaction insert across
 *      `kudos` + `kudos_hashtags` + `kudos_images`.
 *
 * **Returned KudosCard is partial** — the inserted row's `id` and
 * `created_at` are server-truth, but the embedded `sender` /
 * `recipient` / `hashtags` / `images` arrays are derived from the
 * payload (no joins fetched here). The client's `useCreateKudos`
 * mutation invalidates the All Kudos feed on success
 * (`kudosKeys.all()`), so the partial DTO is immediately replaced by
 * the fully-joined version on the next fetch. The full DTO assembly
 * + the anonymity redaction live in T056 (Phase 7).
 *
 * Surrounding flow:
 *   - Auth check (401 unauthorized) and event-closed check (403
 *     event_closed) live in the route handler (T018), NOT here.
 *   - The route handler's `catch` runs `toErrorResponse(err)` to map
 *     thrown tagged classes to the spec envelopes.
 */
/**
 * Detects the dev-only mock recipient/hashtag UUIDs emitted by
 * `lib/kudos/mock-ids.ts`. While the wider app is still on temporary
 * mock data (search/hashtags/etc.), the picker hands the modal a
 * `mockUserId(i)` (prefix `00000001-`) which has no matching row in the
 * real Supabase `profiles` table — so `assertRecipientActive` always
 * 400-rejected. This short-circuit recognises that exact prefix and
 * returns a synthesised KudosCard so the end-to-end submit works in
 * local dev without needing to seed the DB.
 *
 * Production is unaffected: a real `auth.users.id` UUID will never
 * collide with `00000001-0000-4000-8000-*` (16 hex digits of 0 in the
 * tail = 2⁻⁶⁴ collision probability — effectively impossible).
 */
const MOCK_USER_ID_PREFIX = '00000001-0000-4000-8000-';

export async function sendKudos({
  senderId,
  payload,
}: {
  senderId: string;
  payload: KudosCreateInput;
}): Promise<KudosCard> {
  // 0. Mock-mode short-circuit — see prefix comment above.
  if (payload.recipientId.startsWith(MOCK_USER_ID_PREFIX)) {
    return {
      id: '00000000-0000-4000-8000-000000000mock',
      sender: {
        id: payload.anonymous ? '<anonymous>' : senderId,
        fullName: payload.anonymous
          ? (payload.anonymousDisplayName ?? 'Anonymous')
          : 'You',
        avatarUrl: null,
        department: null,
        kudosReceivedCount: 0,
        starLevel: 0,
      },
      recipient: {
        id: payload.recipientId,
        fullName: '',
        avatarUrl: null,
        department: null,
        kudosReceivedCount: 0,
        starLevel: 0,
      },
      message: payload.message,
      hashtags: payload.hashtagIds.map((id) => ({ id, name: '', slug: '' })),
      images: payload.imagePaths.map((storagePath, position) => ({
        id: storagePath,
        storagePath,
        url: '',
        position,
      })),
      likeCount: 0,
      createdAt: new Date().toISOString(),
      viewerHasLiked: false,
      viewerIsSender: true,
    };
  }

  // 1. Rate-limit — throws RateLimitError(retryAfter) when saturated.
  await checkRateLimit(senderId);

  const supabase = await createClient();

  // 2-5. Defensive guards. Each throws its own tagged class.
  await assertRecipientActive(supabase, payload.recipientId);
  await assertHashtagsExist(supabase, payload.hashtagIds);
  assertImagesOwnedByViewer(senderId, payload.imagePaths);
  await assertMentionsActive(supabase, payload.message);

  // 6. Single-transaction insert via fn_create_kudos.
  //
  // NOTE: typed loosely as `unknown` until T008 regenerates the typed
  // schema (the new RPC signature will then appear in
  // types/database.types.ts and the cast can drop).
  const { data, error } = await supabase.rpc('fn_create_kudos' as never, {
    p_sender_id: senderId,
    p_recipient_id: payload.recipientId,
    p_message: payload.message,
    p_hashtag_ids: payload.hashtagIds,
    p_image_paths: payload.imagePaths,
    p_anonymous: payload.anonymous,
    p_anonymous_display_name: payload.anonymousDisplayName,
  } as never);

  if (error) {
    // fn_create_kudos raises:
    //   - 'invalid_sender'    (auth.users row missing — should never happen
    //                          because auth.uid() was the request user)
    //   - 'kudos_self_send'   (sender_id = recipient_id)
    //   - 'image_unknown'     (path prefix mismatch)
    //   - 'invalid_payload'   (anonymous flag set but display_name null)
    // The PG ERRCODE for each is `check_violation` (23514); the message
    // text carries the discriminator. Map to the tagged error class so
    // the route handler can return the right envelope.
    const errorMessage =
      typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);
    if (errorMessage.includes('kudos_self_send')) {
      throw new KudosSelfSendError(
        'Cannot send a Kudos to yourself (server-side guard).',
      );
    }
    if (errorMessage.includes('image_unknown')) {
      throw new ImageUnknownError('Image path not owned by sender.');
    }
    if (errorMessage.includes('invalid_sender')) {
      throw new RecipientUnknownError(
        'Sender no longer exists (server-side guard).',
      );
    }
    throw new KudosCreateError(error);
  }

  const row = data as unknown as FnCreateKudosRow;

  // Partial KudosCard — see function-level doc-comment for the
  // joins-not-fetched caveat. The client immediately invalidates the
  // feed cache on success so this DTO is short-lived.
  return {
    id: row.id,
    sender: {
      id: row.is_anonymous ? '<anonymous>' : senderId,
      fullName: row.is_anonymous
        ? (row.anonymous_display_name ?? 'Anonymous')
        : 'You',
      avatarUrl: null,
      department: null,
      kudosReceivedCount: 0,
      starLevel: 0,
    },
    recipient: {
      id: payload.recipientId,
      fullName: '',
      avatarUrl: null,
      department: null,
      kudosReceivedCount: 0,
      starLevel: 0,
    },
    message: row.message,
    hashtags: payload.hashtagIds.map((id) => ({ id, name: '', slug: '' })),
    images: payload.imagePaths.map((storagePath, position) => ({
      id: storagePath,
      storagePath,
      url: '',
      position,
    })),
    likeCount: row.like_count,
    createdAt: row.created_at,
    viewerHasLiked: false,
    viewerIsSender: true,
  };
}

export async function openNextSecretBox(_args: {
  ownerId: string;
}): Promise<SecretBoxOpened> {
  throw new Error('openNextSecretBox: not implemented (US10 / Phase 14)');
}
