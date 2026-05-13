import 'server-only';

import type {
  ActivityRow,
  Department,
  Hashtag,
  KudosCard,
  KudosFilter,
  KudosPageParams,
  LeaderboardEntry,
  MyStats,
  PaginatedKudos,
  SpotlightBoard,
  UserSpotlightDetail,
} from '@/types/kudos';

/**
 * Server-only read API for the Sun* Kudos Live board.
 *
 * SCAFFOLD — signatures are stable so route handlers and feature components
 * can be authored against them. Bodies will be implemented per-story in
 * subsequent task phases (US9 first for `getAllKudosPage`).
 *
 * Every function:
 *   - takes `viewerId: string | null` so it can hydrate per-row fields
 *     (`viewerHasLiked`, `viewerIsSender`);
 *   - returns the shapes declared in `@/types/kudos`;
 *   - performs RLS-aware queries via `createClient()` from
 *     `@/lib/supabase/server`.
 *
 * Conditional helpers (e.g. `getRankUpLeaderboard`) are intentionally out
 * — they require a schema addition pending Q13 resolution.
 */

interface ViewerArg {
  viewerId: string | null;
}

export type AllKudosPageArgs = KudosPageParams & ViewerArg;

/**
 * TEMPORARY: returns mock factory data so /sun-kudos renders end-to-end
 * before `supabase db reset` is applied. Swap-out plan when the
 * migration lands:
 *   1. delete the `mockGetAllKudosPage` import + call
 *   2. write the typed Supabase query (SELECT kudos JOIN profiles JOIN
 *      kudos_hashtags JOIN kudos_images, paginated, hydrated with
 *      viewerHasLiked via EXISTS subquery)
 *   3. drop `lib/kudos/mock-data.ts`.
 */
export async function getAllKudosPage(
  args: AllKudosPageArgs,
): Promise<PaginatedKudos> {
  const { mockGetAllKudosPage } = await import('./mock-data');
  return mockGetAllKudosPage({
    cursor: args.cursor,
    limit: args.limit,
    viewerId: args.viewerId,
  });
}

export interface HighlightArgs extends KudosFilter, ViewerArg {
  limit?: number;
}

/** TEMPORARY mock body — swap to typed Supabase query once the migration is real. */
export async function getHighlight(args: HighlightArgs): Promise<KudosCard[]> {
  const { mockGetHighlight } = await import('./mock-data');
  return mockGetHighlight({ viewerId: args.viewerId, limit: args.limit });
}

export interface SpotlightArgs extends KudosFilter {
  /** Hard cap (per plan §Risks Q9, default 500). */
  limit?: number;
}

/** TEMPORARY mock body. */
export async function getSpotlight(args: SpotlightArgs): Promise<SpotlightBoard> {
  const { mockGetSpotlight } = await import('./mock-data');
  return mockGetSpotlight({
    hashtagId: args.hashtagId,
    departmentId: args.departmentId,
    limit: args.limit,
  });
}

/** TEMPORARY mock body. */
export async function getActivityTicker(args: {
  limit?: number;
} = {}): Promise<ActivityRow[]> {
  const { mockGetActivityTicker } = await import('./mock-data');
  return mockGetActivityTicker({ limit: args.limit });
}

/** TEMPORARY mock body — lazy per-node detail for the Spotlight hover tooltip. */
export async function getUserSpotlightDetail(args: {
  userId: string;
}): Promise<UserSpotlightDetail> {
  const { mockGetUserSpotlightDetail } = await import('./mock-data');
  return mockGetUserSpotlightDetail({ userId: args.userId });
}

/** TEMPORARY mock body. */
export async function getMyStats({
  viewerId,
}: ViewerArg): Promise<MyStats> {
  const { mockGetMyStats } = await import('./mock-data');
  return mockGetMyStats({ viewerId });
}

/** TEMPORARY mock body. */
export async function getGiftLeaderboard(args: {
  limit?: number;
} = {}): Promise<LeaderboardEntry[]> {
  const { mockGetGiftLeaderboard } = await import('./mock-data');
  return mockGetGiftLeaderboard({ limit: args.limit });
}

/** TEMPORARY mock body. */
export async function getHashtags(): Promise<Hashtag[]> {
  const { mockGetHashtags } = await import('./mock-data');
  return mockGetHashtags();
}

/** TEMPORARY mock body. */
export async function getDepartments(): Promise<Department[]> {
  const { mockGetDepartments } = await import('./mock-data');
  return mockGetDepartments();
}
