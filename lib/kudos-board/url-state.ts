import type { ReadonlyURLSearchParams } from 'next/navigation';

/**
 * URL search-param state for the Sun* Kudos board.
 *
 * Filters (`hashtag`, `department`) are shared between the Highlight
 * carousel and the All Kudos feed; `page` is scoped to the feed.
 * Changing a filter resets `page` to 1; changing a non-filter (just
 * `page`) preserves the active filters.
 */

export interface BoardUrlState {
  hashtag: string | null;
  department: string | null;
  page: number;
}

const PARAM_HASHTAG = 'hashtag';
const PARAM_DEPARTMENT = 'department';
const PARAM_PAGE = 'page';

type SearchParamsLike =
  | URLSearchParams
  | ReadonlyURLSearchParams
  | { get: (key: string) => string | null };

function readNumber(raw: string | null, fallback: number): number {
  if (raw === null) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

export function parseBoardUrlState(
  params: SearchParamsLike | null | undefined,
): BoardUrlState {
  return {
    hashtag: params?.get(PARAM_HASHTAG) ?? null,
    department: params?.get(PARAM_DEPARTMENT) ?? null,
    page: readNumber(params?.get(PARAM_PAGE) ?? null, 1),
  };
}

export function serializeBoardUrlState(state: BoardUrlState): URLSearchParams {
  const out = new URLSearchParams();
  if (state.hashtag) out.set(PARAM_HASHTAG, state.hashtag);
  if (state.department) out.set(PARAM_DEPARTMENT, state.department);
  if (state.page > 1) out.set(PARAM_PAGE, String(state.page));
  return out;
}

interface UpdateOptions {
  /** When true (default for filter changes), resets page to 1. */
  resetPage?: boolean;
}

export function updateBoardUrlState(
  current: BoardUrlState,
  patch: Partial<BoardUrlState>,
  { resetPage }: UpdateOptions = {},
): BoardUrlState {
  const filterChanged =
    (patch.hashtag !== undefined && patch.hashtag !== current.hashtag) ||
    (patch.department !== undefined && patch.department !== current.department);
  const next: BoardUrlState = {
    hashtag: patch.hashtag !== undefined ? patch.hashtag : current.hashtag,
    department:
      patch.department !== undefined ? patch.department : current.department,
    page:
      patch.page !== undefined
        ? Math.max(1, patch.page)
        : filterChanged || resetPage
          ? 1
          : current.page,
  };
  return next;
}

/** Clamp a page to the available range; e.g. ?page=99 → totalPages. */
export function clampPage(requested: number, totalPages: number): number {
  if (totalPages < 1) return 1;
  if (requested < 1) return 1;
  if (requested > totalPages) return totalPages;
  return requested;
}
