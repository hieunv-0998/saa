/**
 * Star-level tier helper (per spec FR-019).
 *
 * Thresholds:
 *   - 0 stars: <10 Kudos received
 *   - 1 star:  ≥10 Kudos received
 *   - 2 stars: ≥20 Kudos received
 *   - 3 stars: ≥50 Kudos received (cap; Q5 — higher tiers TBD with product,
 *     for now we cap at 3 to keep the badge component closed).
 */

export type StarLevel = 0 | 1 | 2 | 3;

const TIER_THRESHOLDS: readonly [StarLevel, number][] = [
  [3, 50],
  [2, 20],
  [1, 10],
];

export function getStarLevel(kudosReceivedCount: number): StarLevel {
  // Defensive: NaN and negative counts collapse to tier 0.
  // Infinity is allowed to flow through the comparisons → caps at tier 3.
  if (Number.isNaN(kudosReceivedCount) || kudosReceivedCount < 0) return 0;
  for (const [tier, min] of TIER_THRESHOLDS) {
    if (kudosReceivedCount >= min) return tier;
  }
  return 0;
}
