import { describe, expect, it } from 'vitest';
import {
  ANONYMOUS_SENDER_ID,
  toKudosCard,
  type KudosRowForCard,
  type ToKudosCardOpts,
} from './to-kudos-card';
import type { UserSummary } from '@/types/kudos';

const VIEWER_ID = '11111111-1111-4111-9111-111111111111';
const RECIPIENT_ID = '22222222-2222-4222-9222-222222222222';

const realSender: UserSummary = {
  id: VIEWER_ID,
  fullName: 'Đỗ Hoàng Hiệp',
  avatarUrl: '/avatars/hiep.png',
  department: {
    id: 'd-eng',
    name: 'Engineering',
    slug: 'eng',
    displayOrder: 1,
  },
  kudosReceivedCount: 24,
  starLevel: 2,
};

const realRecipient: UserSummary = {
  id: RECIPIENT_ID,
  fullName: 'Mai Phương Thúy',
  avatarUrl: '/avatars/mai.png',
  department: {
    id: 'd-des',
    name: 'Design',
    slug: 'des',
    displayOrder: 2,
  },
  kudosReceivedCount: 19,
  starLevel: 1,
};

const baseRow: KudosRowForCard = {
  id: 'kudos-1',
  sender_id: VIEWER_ID,
  recipient_id: RECIPIENT_ID,
  message: 'Thanks!',
  like_count: 7,
  has_attachments: false,
  is_anonymous: false,
  anonymous_display_name: null,
  created_at: '2026-05-12T10:00:00Z',
};

const baseOpts: ToKudosCardOpts = {
  senderSummary: realSender,
  recipientSummary: realRecipient,
  hashtags: [],
  images: [],
  viewerId: 'a-different-viewer',
};

describe('toKudosCard — non-anonymous (default path)', () => {
  it('threads the real sender summary through unchanged', () => {
    const card = toKudosCard(baseRow, baseOpts);
    expect(card.sender).toEqual(realSender);
    expect(card.sender.anonymous).toBeUndefined();
    expect(card.recipient).toEqual(realRecipient);
  });

  it('derives viewerIsSender by comparing sender_id to viewerId', () => {
    const own = toKudosCard(baseRow, { ...baseOpts, viewerId: VIEWER_ID });
    expect(own.viewerIsSender).toBe(true);

    const other = toKudosCard(baseRow, {
      ...baseOpts,
      viewerId: 'other-viewer',
    });
    expect(other.viewerIsSender).toBe(false);
  });

  it('passes through likeCount, createdAt, message verbatim', () => {
    const card = toKudosCard(baseRow, baseOpts);
    expect(card.likeCount).toBe(7);
    expect(card.createdAt).toBe('2026-05-12T10:00:00Z');
    expect(card.message).toBe('Thanks!');
  });
});

describe('toKudosCard — anonymous redaction (security-critical, FR-018)', () => {
  const anonRow: KudosRowForCard = {
    ...baseRow,
    is_anonymous: true,
    anonymous_display_name: 'Người ẩn danh',
  };

  it('replaces the sender id with the opaque ANONYMOUS_SENDER_ID', () => {
    const card = toKudosCard(anonRow, baseOpts);
    expect(card.sender.id).toBe(ANONYMOUS_SENDER_ID);
  });

  it('sets sender.anonymous = true so read surfaces can branch on it', () => {
    const card = toKudosCard(anonRow, baseOpts);
    expect(card.sender.anonymous).toBe(true);
  });

  it('uses the anonymous_display_name as the public fullName', () => {
    const card = toKudosCard(anonRow, baseOpts);
    expect(card.sender.fullName).toBe('Người ẩn danh');
  });

  it('strips avatarUrl + department + star/count to prevent identity leakage', () => {
    const card = toKudosCard(anonRow, baseOpts);
    expect(card.sender.avatarUrl).toBeNull();
    expect(card.sender.department).toBeNull();
    expect(card.sender.kudosReceivedCount).toBe(0);
    expect(card.sender.starLevel).toBe(0);
  });

  it('viewerIsSender is FALSE even when viewerId === row.sender_id (no reverse-engineering)', () => {
    // Without this, a viewer looking at their own anonymous Kudos
    // would see the heart disabled — letting them confirm authorship.
    const card = toKudosCard(anonRow, { ...baseOpts, viewerId: VIEWER_ID });
    expect(card.viewerIsSender).toBe(false);
  });

  it('falls back to "Anonymous" when display name is missing (DB inconsistency guard)', () => {
    const cardNoName = toKudosCard(
      { ...anonRow, anonymous_display_name: null },
      baseOpts,
    );
    expect(cardNoName.sender.fullName).toBe('Anonymous');
  });

  /**
   * **The critical security invariant**: the real `sender_id` MUST
   * NOT appear anywhere in the serialised KudosCard. This is the
   * CI guard the plan's Risk Assessment called for ("a unit test
   * that snapshots an anonymous Kudos and grep-checks the JSON for
   * the sender UUID").
   */
  it('the real sender_id does NOT appear anywhere in the serialised card JSON', () => {
    const card = toKudosCard(anonRow, baseOpts);
    const json = JSON.stringify(card);
    expect(json).not.toContain(VIEWER_ID);
    // Also confirm the original sender's department / fullName /
    // avatar aren't leaked through any other field.
    expect(json).not.toContain('Đỗ Hoàng Hiệp');
    expect(json).not.toContain('/avatars/hiep.png');
    expect(json).not.toContain('Engineering');
  });

  it('snapshot — locks the anonymous redaction shape for regression detection', () => {
    const card = toKudosCard(anonRow, baseOpts);
    expect(card.sender).toMatchInlineSnapshot(`
      {
        "anonymous": true,
        "avatarUrl": null,
        "department": null,
        "fullName": "Người ẩn danh",
        "id": "<anonymous>",
        "kudosReceivedCount": 0,
        "starLevel": 0,
      }
    `);
  });
});

describe('toKudosCard — hashtags + images passthrough', () => {
  it('passes hashtags + images arrays through verbatim', () => {
    const card = toKudosCard(
      { ...baseRow, has_attachments: true },
      {
        ...baseOpts,
        hashtags: [{ id: 'h-1', name: '#TeamPlayer', slug: 'team-player' }],
        images: [
          {
            id: 'i-1',
            storagePath: 'sender/i-1.png',
            url: 'https://signed.example.com/i-1',
            position: 0,
          },
        ],
      },
    );
    expect(card.hashtags).toHaveLength(1);
    expect(card.images).toHaveLength(1);
  });
});
