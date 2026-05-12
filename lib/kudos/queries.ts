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
    page: args.page,
    limit: args.limit,
    viewerId: args.viewerId,
  });
}

export interface HighlightArgs extends KudosFilter, ViewerArg {
  limit?: number;
}

export async function getHighlight(_args: HighlightArgs): Promise<KudosCard[]> {
  throw new Error('getHighlight: not implemented (US2 / Phase 4)');
}

export interface SpotlightArgs extends KudosFilter {
  /** Hard cap (per plan §Risks Q9, default 500). */
  limit?: number;
}

export async function getSpotlight(_args: SpotlightArgs): Promise<SpotlightBoard> {
  throw new Error('getSpotlight: not implemented (US8 / Phase 13)');
}

export async function getActivityTicker(_args: {
  limit?: number;
}): Promise<ActivityRow[]> {
  throw new Error('getActivityTicker: not implemented (US8 / Phase 13)');
}

export async function getMyStats({
  viewerId,
}: ViewerArg): Promise<MyStats> {
  if (!viewerId) {
    throw new Error('getMyStats: requires an authenticated viewer');
  }
  throw new Error('getMyStats: not implemented (US10 / Phase 14)');
}

export async function getGiftLeaderboard(_args: {
  limit?: number;
}): Promise<LeaderboardEntry[]> {
  throw new Error('getGiftLeaderboard: not implemented (US11 / Phase 15)');
}

export async function getHashtags(): Promise<Hashtag[]> {
  throw new Error('getHashtags: not implemented (US3 / Phase 5)');
}

export async function getDepartments(): Promise<Department[]> {
  throw new Error('getDepartments: not implemented (US3 / Phase 5)');
}
