import { describe, expect, it } from 'vitest';
import { rankHighlightTopN } from './ranking';

const k = (id: string, likeCount: number, createdAt: string) => ({
  id,
  likeCount,
  createdAt,
});

describe('rankHighlightTopN', () => {
  it('sorts by likeCount DESC and slices to limit', () => {
    const result = rankHighlightTopN(
      [
        k('a', 5, '2025-01-01'),
        k('b', 12, '2025-01-01'),
        k('c', 8, '2025-01-01'),
      ],
      2,
    );
    expect(result.map((x) => x.id)).toEqual(['b', 'c']);
  });

  it('breaks likeCount ties by createdAt DESC (newest first)', () => {
    const result = rankHighlightTopN(
      [
        k('older', 10, '2025-01-01'),
        k('newer', 10, '2025-06-01'),
      ],
      2,
    );
    expect(result.map((x) => x.id)).toEqual(['newer', 'older']);
  });

  it('returns [] when limit is 0 or negative', () => {
    expect(rankHighlightTopN([k('a', 1, '2025-01-01')], 0)).toEqual([]);
    expect(rankHighlightTopN([k('a', 1, '2025-01-01')], -1)).toEqual([]);
  });

  it('defaults to top 5', () => {
    const items = Array.from({ length: 8 }, (_, i) =>
      k(String(i), i, '2025-01-01'),
    );
    expect(rankHighlightTopN(items)).toHaveLength(5);
  });

  it('does not mutate the input array', () => {
    const input = [k('a', 1, '2025-01-01'), k('b', 2, '2025-01-01')];
    const snapshot = [...input];
    rankHighlightTopN(input, 2);
    expect(input).toEqual(snapshot);
  });
});
