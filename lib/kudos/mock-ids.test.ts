import { describe, expect, it } from 'vitest';
import { mockKudosId } from './mock-ids';
import { likeToggleParamsSchema } from './validation';

describe('mockKudosId', () => {
  it('produces a UUID-format string for any non-negative seed', () => {
    const uuid = mockKudosId(0);
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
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
