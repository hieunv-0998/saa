/**
 * Highlight Kudos ranking — top-N sort by `like_count DESC`, tie-broken
 * by `created_at DESC`. Pure helper so it can be reused server-side
 * (initial highlight payload) and client-side (optimistic re-rank after
 * a heart toggle).
 */

export interface RankableKudos {
  id: string;
  likeCount: number;
  createdAt: string | Date;
}

function toTimestamp(value: string | Date): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

export function rankHighlightTopN<T extends RankableKudos>(
  items: readonly T[],
  limit = 5,
): T[] {
  if (limit <= 0) return [];
  return [...items]
    .sort((a, b) => {
      if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
      return toTimestamp(b.createdAt) - toTimestamp(a.createdAt);
    })
    .slice(0, limit);
}
