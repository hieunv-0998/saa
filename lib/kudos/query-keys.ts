/**
 * Centralised TanStack Query key registry for the Sun* Kudos board.
 * Mutations invalidate by the keys returned here; consumers MUST use
 * these helpers instead of inlining tuples so the cache stays coherent.
 */

export interface KudosFilter {
  hashtagId?: string | null;
  departmentId?: string | null;
}

function normaliseFilter(filter: KudosFilter | undefined): KudosFilter {
  return {
    hashtagId: filter?.hashtagId ?? null,
    departmentId: filter?.departmentId ?? null,
  };
}

export const kudosKeys = {
  all: () => ['kudos'] as const,
  list: (filter: KudosFilter | undefined, page: number, limit: number) =>
    ['kudos', 'list', normaliseFilter(filter), page, limit] as const,
  highlight: (filter: KudosFilter | undefined) =>
    ['kudos', 'highlight', normaliseFilter(filter)] as const,
  spotlight: (filter: KudosFilter | undefined) =>
    ['kudos', 'spotlight', normaliseFilter(filter)] as const,
  activity: () => ['kudos', 'activity'] as const,
  myStats: () => ['kudos', 'me', 'stats'] as const,
  leaderboardGifts: () => ['kudos', 'leaderboard', 'gifts'] as const,
  leaderboardRankUps: () => ['kudos', 'leaderboard', 'rank-ups'] as const,
  hashtags: () => ['kudos', 'hashtags'] as const,
  departments: () => ['kudos', 'departments'] as const,
} as const;

export const usersKeys = {
  all: () => ['users'] as const,
  search: (q: string) => ['users', 'search', q.trim().toLowerCase()] as const,
  spotlightDetail: (userId: string) =>
    ['users', userId, 'spotlight-detail'] as const,
} as const;
