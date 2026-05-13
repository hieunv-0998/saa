import { describe, expect, it, vi } from 'vitest';

// Pattern from `lib/i18n/server-cookie.test.ts:3` — mock-data.ts is
// 'server-only' to prevent client-bundle inclusion; neutralise that
// guard for the vitest jsdom environment.
vi.mock('server-only', () => ({}));

import { mockGetAllKudosPage } from './mock-data';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Regression for the upcoming `POST /api/kudos` Zod validation —
 * `kudosCreateSchema.recipientId` is a `.uuid()` so any mock sender /
 * recipient / image id that doesn't match the canonical 8-4-4-4-12 hex
 * shape would 400 the submit flow once the Viết Kudo modal calls the
 * endpoint. The mock corpus MUST emit UUID-shaped ids end-to-end.
 *
 * Sister-test to `lib/kudos/mock-ids.test.ts` — that file pins the
 * helpers in isolation; this file pins what mock-data.ts actually
 * threads through `buildKudosCard`.
 */
describe('mockGetAllKudosPage → KudosCard ids', () => {
  const page = mockGetAllKudosPage({ cursor: null, limit: 20, viewerId: null });

  it('returns ≥1 mock kudos cards', () => {
    expect(page.items.length).toBeGreaterThan(0);
  });

  it('every card.id is UUID-shaped', () => {
    for (const card of page.items) {
      expect(card.id, `bad card.id: ${card.id}`).toMatch(uuidPattern);
    }
  });

  it('every card.sender.id and card.recipient.id is UUID-shaped', () => {
    for (const card of page.items) {
      expect(card.sender.id, `bad sender.id: ${card.sender.id}`).toMatch(
        uuidPattern,
      );
      expect(
        card.recipient.id,
        `bad recipient.id: ${card.recipient.id}`,
      ).toMatch(uuidPattern);
    }
  });

  it('every attached image.id is UUID-shaped', () => {
    for (const card of page.items) {
      for (const image of card.images) {
        expect(image.id, `bad image.id: ${image.id}`).toMatch(uuidPattern);
      }
    }
  });

  it('sender.id !== recipient.id for every card (DB CHECK constraint)', () => {
    // public.kudos has `CHECK (sender_id <> recipient_id)` at migration
    // line 85, so the mock corpus must respect the same invariant or
    // submitting one of these cards would violate the constraint.
    for (const card of page.items) {
      expect(
        card.sender.id,
        `self-kudos in card ${card.id}`,
      ).not.toBe(card.recipient.id);
    }
  });
});
