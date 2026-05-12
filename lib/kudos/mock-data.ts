import 'server-only';

import type { KudosCard, PaginatedKudos } from '@/types/kudos';
import { getStarLevel } from '@/lib/kudos/star-levels';

/**
 * TEMPORARY mock data source for the Sun* Kudos board.
 *
 * Returns a deterministic page of factory-built Kudos so the
 * `/sun-kudos` page renders end-to-end before the Supabase migration
 * is applied. SWAP TO REAL SUPABASE QUERY when:
 *   1. `supabase db reset` has applied `20260512043658_kudos_board.sql`
 *   2. `supabase gen types typescript --local > types/database.types.ts`
 *      has regenerated the typed schema.
 *
 * Server-only so the mock corpus never ships to the client bundle.
 */

const SAMPLE_AVATARS = [
  '/assets/sun-kudos/images/avatar-sample-1.png',
  '/assets/sun-kudos/images/avatar-sample-2.png',
  null,
];

const SAMPLE_DEPARTMENTS = [
  { id: 'dept-engineering', name: 'Engineering', slug: 'engineering', displayOrder: 20 },
  { id: 'dept-design', name: 'Design', slug: 'design', displayOrder: 30 },
  { id: 'dept-marketing', name: 'Marketing', slug: 'marketing', displayOrder: 10 },
  { id: 'dept-product', name: 'Product', slug: 'product', displayOrder: 40 },
];

const SAMPLE_HASHTAGS = [
  { id: 'tag-dedicated', name: '#Dedicated', slug: 'dedicated' },
  { id: 'tag-inspiring', name: '#Inspiring', slug: 'inspiring' },
  { id: 'tag-creative', name: '#Creative', slug: 'creative' },
  { id: 'tag-team-player', name: '#TeamPlayer', slug: 'team-player' },
];

const SAMPLE_NAMES = [
  'Nguyễn Bá Chức',
  'Đỗ Hoàng Hiệp',
  'Mai Phương Thúy',
  'Lê Kiều Trang',
  'Dương Thúy An',
  'Nguyễn Hoàng Linh',
  'Nguyễn Văn Quy',
  'Trần Thị Mai',
  'Hồ Quang Hiếu',
  'Phạm Quỳnh Anh',
];

const SAMPLE_MESSAGES = [
  'Thank you for the late-night push on the release — your dedication kept the team on track.',
  'Your design walkthrough yesterday was inspiring; the new flow feels effortless. Thank you!',
  'Cảm ơn bạn vì đã hỗ trợ team mình dù lịch của bạn rất bận. Bạn đúng là một Sunner đáng quý!',
  'Big thanks for the thoughtful code review — every comment made the change better.',
  'You handled that escalation with so much patience and care. The customer noticed.',
  'Thanks for stepping in to onboard the new hire. They told me they felt welcomed from day one.',
];

const SAMPLE_IMAGE_PATHS = [
  '/assets/sun-kudos/images/sample-image.png',
  '/assets/sun-kudos/images/sample-image.png',
];

const TOTAL_MOCK_KUDOS = 47;

function buildKudosCard(seed: number, viewerId: string | null): KudosCard {
  const senderIdx = seed % SAMPLE_NAMES.length;
  const recipientIdx = (seed + 3) % SAMPLE_NAMES.length;
  const senderName = SAMPLE_NAMES[senderIdx];
  const recipientName = SAMPLE_NAMES[recipientIdx];
  const senderId = `mock-user-${senderIdx}`;
  const recipientId = `mock-user-${recipientIdx}`;
  const senderReceived = 12 + (seed % 60);
  const recipientReceived = 8 + (seed % 50);
  const hashtagCount = 2 + (seed % 3);
  const imageCount = seed % 4; // 0..3 images per card
  const likeCount = 3 + (seed * 7) % 38;
  // Deterministic relative timestamp: every card 4h apart, newest first.
  const createdAt = new Date(2026, 4, 12, 18 - (seed % 12), seed % 60).toISOString();

  return {
    id: `mock-kudos-${seed}`,
    sender: {
      id: senderId,
      fullName: senderName,
      avatarUrl: SAMPLE_AVATARS[senderIdx % SAMPLE_AVATARS.length],
      department: SAMPLE_DEPARTMENTS[senderIdx % SAMPLE_DEPARTMENTS.length],
      kudosReceivedCount: senderReceived,
      starLevel: getStarLevel(senderReceived),
    },
    recipient: {
      id: recipientId,
      fullName: recipientName,
      avatarUrl: SAMPLE_AVATARS[recipientIdx % SAMPLE_AVATARS.length],
      department: SAMPLE_DEPARTMENTS[recipientIdx % SAMPLE_DEPARTMENTS.length],
      kudosReceivedCount: recipientReceived,
      starLevel: getStarLevel(recipientReceived),
    },
    message: SAMPLE_MESSAGES[seed % SAMPLE_MESSAGES.length],
    hashtags: Array.from({ length: hashtagCount }, (_, i) => {
      const tag = SAMPLE_HASHTAGS[(seed + i) % SAMPLE_HASHTAGS.length];
      return tag;
    }),
    images: Array.from({ length: imageCount }, (_, i) => ({
      id: `mock-img-${seed}-${i}`,
      storagePath: `mock/${seed}-${i}.png`,
      url: SAMPLE_IMAGE_PATHS[i % SAMPLE_IMAGE_PATHS.length],
      position: i,
    })),
    likeCount,
    createdAt,
    viewerHasLiked: viewerId ? seed % 4 === 0 : false,
    viewerIsSender: viewerId !== null && senderId === viewerId,
  };
}

export function mockGetAllKudosPage({
  page,
  limit,
  viewerId,
}: {
  page: number;
  limit: number;
  viewerId: string | null;
}): PaginatedKudos {
  const total = TOTAL_MOCK_KUDOS;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const clampedPage = Math.min(Math.max(1, page), totalPages);
  const start = (clampedPage - 1) * limit;
  const end = Math.min(start + limit, total);
  const items: KudosCard[] = [];
  for (let i = start; i < end; i++) {
    items.push(buildKudosCard(i, viewerId));
  }
  return { items, page: clampedPage, limit, total, totalPages };
}
