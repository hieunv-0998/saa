import { describe, expect, it, vi } from 'vitest';

// Pattern from `lib/i18n/server-cookie.test.ts:3` — the `server-only`
// import is a runtime guard against client bundle inclusion; it needs
// to be neutralised for vitest's jsdom environment.
vi.mock('server-only', () => ({}));

import { searchUsers } from './search';
import { mockUserId } from '@/lib/kudos/mock-ids';

describe('searchUsers (mock corpus)', () => {
  it('returns UserSummary rows whose `id` matches the canonical UUID format', async () => {
    const results = await searchUsers({ q: 'Nguyễn', viewerId: null });
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    expect(results.length).toBeGreaterThan(0);
    for (const row of results) {
      expect(row.id, `bad id shape: ${row.id}`).toMatch(uuidPattern);
    }
  });

  /**
   * Regression for the recipient-id Zod validation path: before commit
   * `2bb72ab`'s sibling fix, the mock roster emitted `mock-roster-user-<i>`
   * ids that would have failed `kudosCreateSchema.recipientId.uuid()` once
   * the Viết Kudo modal calls `POST /api/kudos`. The mock corpus must
   * emit UUID-shaped ids so the autocomplete → submit path works
   * end-to-end with the local mock backend.
   */
  it('emits canonical-UUID ids that the recipient-id validator can accept', async () => {
    const results = await searchUsers({ q: 'Hi', viewerId: null });
    expect(results.length).toBeGreaterThan(0);
    // The shape is enforced by mockUserId, so just confirm at least one
    // result actually equals what mockUserId would emit for some seed.
    const seen = new Set(results.map((r) => r.id));
    let matched = false;
    for (let i = 0; i < 25; i++) {
      if (seen.has(mockUserId(i))) {
        matched = true;
        break;
      }
    }
    expect(matched, 'no result matched any mockUserId(0..24)').toBe(true);
  });

  it('includes the viewer when includeSelf=true (FR-020 @mention path)', async () => {
    // The mention autocomplete inside the textarea must include the
    // viewer so self-mentions are pickable. Verified with a query
    // matching the viewer's name (`Hiệp` → mockUserId(0)).
    const viewerId = mockUserId(0);
    const withSelf = await searchUsers({
      q: 'Hiệp',
      viewerId,
      includeSelf: true,
    });
    expect(withSelf.some((r) => r.id === viewerId)).toBe(true);
  });

  it('filters out the viewer from the results when viewerId is supplied', async () => {
    // The mock roster filter compares row.id to viewerId after the
    // helper computes ids via mockUserId(i). Picking a real mockUserId
    // ensures the filter clause hits the same UUID format both sides.
    // `Hiệp` is the substring of the first name in the mock roster
    // (`Đỗ Hoàng Hiệp` at index 0 → mockUserId(0)).
    const viewerId = mockUserId(0);
    const allResults = await searchUsers({ q: 'Hiệp', viewerId: null });
    const filtered = await searchUsers({ q: 'Hiệp', viewerId });
    expect(allResults.some((r) => r.id === viewerId)).toBe(true);
    expect(filtered.some((r) => r.id === viewerId)).toBe(false);
  });

  it('returns an empty list for whitespace-only input', async () => {
    expect(await searchUsers({ q: '   ', viewerId: null })).toEqual([]);
    expect(await searchUsers({ q: '', viewerId: null })).toEqual([]);
  });
});
