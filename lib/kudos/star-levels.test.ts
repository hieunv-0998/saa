import { describe, expect, it } from 'vitest';
import { getStarLevel } from './star-levels';

describe('getStarLevel', () => {
  it('returns 0 below 10 Kudos', () => {
    expect(getStarLevel(0)).toBe(0);
    expect(getStarLevel(9)).toBe(0);
  });

  it('returns 1 at 10–19 Kudos', () => {
    expect(getStarLevel(10)).toBe(1);
    expect(getStarLevel(19)).toBe(1);
  });

  it('returns 2 at 20–49 Kudos', () => {
    expect(getStarLevel(20)).toBe(2);
    expect(getStarLevel(49)).toBe(2);
  });

  it('caps at 3 from 50 Kudos onward', () => {
    expect(getStarLevel(50)).toBe(3);
    expect(getStarLevel(500)).toBe(3);
  });

  it('treats invalid input defensively as 0', () => {
    expect(getStarLevel(NaN)).toBe(0);
    expect(getStarLevel(-1)).toBe(0);
    expect(getStarLevel(Infinity)).toBe(3);
  });
});
