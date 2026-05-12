import type { ReadonlyURLSearchParams } from 'next/navigation';

/**
 * URL search-param state for the Sun* Kudos board.
 *
 * Filters (`hashtag`, `department`) are shared between the Highlight
 * carousel and the All Kudos feed. The All Kudos feed uses a manual
 * `Load more` accumulator (resolved Q7 revamp 2026-05-12) — it does
 * NOT serialise to the URL, so there's no `page` field here.
 */

export interface BoardUrlState {
  hashtag: string | null;
  department: string | null;
}

const PARAM_HASHTAG = 'hashtag';
const PARAM_DEPARTMENT = 'department';

type SearchParamsLike =
  | URLSearchParams
  | ReadonlyURLSearchParams
  | { get: (key: string) => string | null };

export function parseBoardUrlState(
  params: SearchParamsLike | null | undefined,
): BoardUrlState {
  return {
    hashtag: params?.get(PARAM_HASHTAG) ?? null,
    department: params?.get(PARAM_DEPARTMENT) ?? null,
  };
}

export function serializeBoardUrlState(state: BoardUrlState): URLSearchParams {
  const out = new URLSearchParams();
  if (state.hashtag) out.set(PARAM_HASHTAG, state.hashtag);
  if (state.department) out.set(PARAM_DEPARTMENT, state.department);
  return out;
}

export function updateBoardUrlState(
  current: BoardUrlState,
  patch: Partial<BoardUrlState>,
): BoardUrlState {
  return {
    hashtag: patch.hashtag !== undefined ? patch.hashtag : current.hashtag,
    department:
      patch.department !== undefined ? patch.department : current.department,
  };
}

/**
 * Build a stable cache / accumulator-reset key from the filter state.
 * AllKudosFeed re-mounts (via React `key`) whenever this changes, so
 * the load-more accumulator naturally resets to the first batch.
 */
export function filterCacheKey(state: BoardUrlState): string {
  return `${state.hashtag ?? ''}|${state.department ?? ''}`;
}
