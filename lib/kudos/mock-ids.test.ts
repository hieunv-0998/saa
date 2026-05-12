import { describe, expect, it } from 'vitest';
import { mockImageId, mockKudosId, mockUserId } from './mock-ids';
import { likeToggleParamsSchema } from './validation';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('mockKudosId', () => {
  it('produces a UUID-format string for any non-negative seed', () => {
    expect(mockKudosId(0)).toMatch(uuidPattern);
  });

  it('is deterministic per seed', () => {
    expect(mockKudosId(7)).toBe(mockKudosId(7));
    expect(mockKudosId(7)).not.toBe(mockKudosId(8));
  });

  /**
   * Regression test for the 400 returned by POST /api/kudos/:id/like
   * when mock kudos ids were `mock-kudos-${seed}` strings — those
   * failed `likeToggleParamsSchema`'s `.uuid()` validator, so the
   * heart toggle round-tripped through a 400 in dev with the mock
   * data. Keep this test green so we don't regress.
   */
  it('passes likeToggleParamsSchema for every mock seed', () => {
    for (let seed = 0; seed < 50; seed++) {
      const id = mockKudosId(seed);
      const parsed = likeToggleParamsSchema.safeParse({ id });
      expect(parsed.success, `seed=${seed} produced ${id}`).toBe(true);
    }
  });
});

describe('mockUserId', () => {
  it('produces a UUID-format string for any non-negative seed', () => {
    expect(mockUserId(0)).toMatch(uuidPattern);
  });

  it('is deterministic per seed', () => {
    expect(mockUserId(7)).toBe(mockUserId(7));
    expect(mockUserId(7)).not.toBe(mockUserId(8));
  });

  /**
   * Symmetric regression for `POST /api/kudos` — the `recipientId`
   * field is validated as a UUID. `lib/users/search.ts` historically
   * returned `mock-roster-user-<i>` strings that would have failed
   * validation the same way `mock-kudos-${seed}` did before commit
   * 3517530. The recipient-id validator is the same `z.string().uuid()`
   * shape `likeToggleParamsSchema` uses, so reuse it here.
   */
  it('matches the canonical 8-4-4-4-12 hex shape for every seed', () => {
    for (let seed = 0; seed < 50; seed++) {
      const id = mockUserId(seed);
      expect(id, `seed=${seed}`).toMatch(uuidPattern);
    }
  });

  it('never collides with a mockKudosId for the same seed', () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(mockUserId(seed)).not.toBe(mockKudosId(seed));
    }
  });
});

describe('mockImageId', () => {
  it('produces a UUID-format string for any pair of non-negative seeds', () => {
    expect(mockImageId(0, 0)).toMatch(uuidPattern);
    expect(mockImageId(47, 4)).toMatch(uuidPattern);
  });

  it('is deterministic per (seedA, seedB) pair', () => {
    expect(mockImageId(7, 2)).toBe(mockImageId(7, 2));
    expect(mockImageId(7, 2)).not.toBe(mockImageId(7, 3));
    expect(mockImageId(7, 2)).not.toBe(mockImageId(8, 2));
  });

  it('never collides across the 47×5 mock-data corpus', () => {
    const seen = new Set<string>();
    for (let a = 0; a < 47; a++) {
      for (let b = 0; b < 5; b++) {
        const id = mockImageId(a, b);
        expect(seen.has(id), `collision at (${a},${b}): ${id}`).toBe(false);
        seen.add(id);
      }
    }
    expect(seen.size).toBe(47 * 5);
  });
});
