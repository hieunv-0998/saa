import 'server-only';

import type {
  ActivityRow,
  Department,
  Hashtag,
  KudosCard,
  LeaderboardEntry,
  MyStats,
  PaginatedKudos,
  SpotlightBoard,
  SpotlightNode,
  UserSpotlightDetail,
  UserSummary,
} from '@/types/kudos';
import { getStarLevel } from '@/lib/kudos/star-levels';
import {
  mockDepartmentId,
  mockHashtagId,
  mockImageId,
  mockKudosId,
  mockUserId,
} from '@/lib/kudos/mock-ids';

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

// Departments — must be valid UUIDs because `filterParamsSchema.department`
// validates them as `z.string().uuid()` (URL param round-trip).
const SAMPLE_DEPARTMENTS = [
  { id: mockDepartmentId(1), name: 'Engineering', slug: 'engineering', displayOrder: 20 },
  { id: mockDepartmentId(2), name: 'Design', slug: 'design', displayOrder: 30 },
  { id: mockDepartmentId(3), name: 'Marketing', slug: 'marketing', displayOrder: 10 },
  { id: mockDepartmentId(4), name: 'Product', slug: 'product', displayOrder: 40 },
];

// Hashtags — must be valid UUIDs because `kudosCreateSchema.hashtagIds`
// is `z.array(z.string().uuid())`. Picking `tag-dedicated` etc. used to
// trip a 400 invalid_payload "Invalid UUID" on POST /api/kudos.
// Seeds 0/1/3/4 align with the same names' positions in HASHTAG_NAMES
// (Dedicated/Inspiring/Creative/TeamPlayer) so sample kudos cards
// reference the same hashtag ids the API actually returns.
const SAMPLE_HASHTAGS = [
  { id: mockHashtagId(0), name: '#Dedicated', slug: 'dedicated' },
  { id: mockHashtagId(1), name: '#Inspiring', slug: 'inspiring' },
  { id: mockHashtagId(3), name: '#Creative', slug: 'creative' },
  { id: mockHashtagId(4), name: '#TeamPlayer', slug: 'team-player' },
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
  const senderId = mockUserId(senderIdx);
  const recipientId = mockUserId(recipientIdx);
  const senderReceived = 12 + (seed % 60);
  const recipientReceived = 8 + (seed % 50);
  const hashtagCount = 2 + (seed % 3);
  const imageCount = seed % 4; // 0..3 images per card
  const likeCount = 3 + (seed * 7) % 38;
  // Deterministic relative timestamp: every card 4h apart, newest first.
  const createdAt = new Date(2026, 4, 12, 18 - (seed % 12), seed % 60).toISOString();

  return {
    id: mockKudosId(seed),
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
      id: mockImageId(seed, i),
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

/**
 * Cursor pagination — `cursor` is the start index into the deterministic
 * mock stream encoded as a base-10 string. `null` (or empty) means
 * "start from index 0". The returned `nextCursor` is the index of the
 * first row NOT returned, or `null` when the stream is exhausted.
 *
 * NOTE: This mirrors the contract the real Supabase implementation will
 * use (opaque token decoded server-side, never parsed by the client).
 * When the migration lands, replace the index-string encoding with a
 * base64 `(created_at, id)` keyset; the function signature stays the
 * same.
 */
export function mockGetAllKudosPage({
  cursor,
  limit,
  viewerId,
}: {
  cursor: string | null;
  limit: number;
  viewerId: string | null;
}): PaginatedKudos {
  const total = TOTAL_MOCK_KUDOS;
  const start = decodeCursor(cursor, total);
  const end = Math.min(start + limit, total);
  const items: KudosCard[] = [];
  for (let i = start; i < end; i++) {
    items.push(buildKudosCard(i, viewerId));
  }
  const nextCursor = end < total ? String(end) : null;
  return { items, limit, nextCursor };
}

function decodeCursor(cursor: string | null, total: number): number {
  if (cursor == null || cursor.length === 0) return 0;
  const parsed = Number.parseInt(cursor, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(parsed, total);
}

// ---------------------------------------------------------------------------
// Highlight Kudos (US2)
// ---------------------------------------------------------------------------

export function mockGetHighlight({
  viewerId,
  limit = 5,
}: {
  viewerId: string | null;
  limit?: number;
}): KudosCard[] {
  // Pick the top-N "most liked" mock Kudos by seed-derived likeCount, mirroring
  // the real ranking (like_count DESC, created_at DESC).
  const all = Array.from({ length: TOTAL_MOCK_KUDOS }, (_, i) =>
    buildKudosCard(i, viewerId),
  );
  return [...all]
    .sort((a, b) => {
      if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    })
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Reference data — hashtags + departments (US3)
// ---------------------------------------------------------------------------

const HASHTAG_NAMES = [
  '#Dedicated',
  '#Inspiring',
  '#IDOL GIỚI TRẺ',
  '#Creative',
  '#TeamPlayer',
  '#Mentor',
  '#Innovator',
  '#ProblemSolver',
  '#GoTheExtraMile',
  '#Reliable',
  '#KindHearted',
  '#FastLearner',
  '#GreatListener',
  '#CustomerFirst',
  '#RootFurther',
];

export function mockGetHashtags(): Hashtag[] {
  return HASHTAG_NAMES.map((name, i) => ({
    id: mockHashtagId(i),
    name,
    slug: name
      .replace(/^#/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, ''),
  }));
}

const DEPARTMENT_FIXTURES: Department[] = [
  { id: mockDepartmentId(3), name: 'Marketing', slug: 'marketing', displayOrder: 10 },
  { id: mockDepartmentId(1), name: 'Engineering', slug: 'engineering', displayOrder: 20 },
  { id: mockDepartmentId(2), name: 'Design', slug: 'design', displayOrder: 30 },
  { id: mockDepartmentId(4), name: 'Product', slug: 'product', displayOrder: 40 },
  { id: mockDepartmentId(5), name: 'Human Resources', slug: 'human-resources', displayOrder: 50 },
  { id: mockDepartmentId(6), name: 'Finance', slug: 'finance', displayOrder: 60 },
  { id: mockDepartmentId(7), name: 'Sales', slug: 'sales', displayOrder: 70 },
  { id: mockDepartmentId(8), name: 'Customer Success', slug: 'customer-success', displayOrder: 80 },
  { id: mockDepartmentId(9), name: 'Quality Assurance', slug: 'quality-assurance', displayOrder: 90 },
  { id: mockDepartmentId(10), name: 'Operations', slug: 'operations', displayOrder: 100 },
];

export function mockGetDepartments(): Department[] {
  return DEPARTMENT_FIXTURES.slice().sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
}

// ---------------------------------------------------------------------------
// Viewer stats (US10)
// ---------------------------------------------------------------------------

export function mockGetMyStats({
  viewerId,
}: {
  viewerId: string | null;
}): MyStats {
  // Deterministic per viewerId so refreshes don't churn the numbers.
  const seed = viewerId
    ? viewerId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    : 0;
  return {
    kudosReceived: 18 + (seed % 30),
    kudosSent: 12 + (seed % 25),
    heartsReceived: 45 + (seed % 80),
    secretBoxesOpened: 2 + (seed % 4),
    secretBoxesUnopened: 1 + (seed % 3),
  };
}

// ---------------------------------------------------------------------------
// Gift leaderboard (US11)
// ---------------------------------------------------------------------------

const LEADERBOARD_NAMES = [
  'Đỗ Hoàng Hiệp',
  'Mai Phương Thúy',
  'Nguyễn Bá Chức',
  'Lê Kiều Trang',
  'Dương Thúy An',
  'Nguyễn Hoàng Linh',
  'Nguyễn Văn Quy',
  'Trần Thị Mai',
  'Hồ Quang Hiếu',
  'Phạm Quỳnh Anh',
];

const LEADERBOARD_DESCRIPTIONS = [
  'Just opened a Mystery Box',
  'Just opened a Golden Sticker Pack',
  'Just opened a Coffee Voucher',
  'Just opened a Sun* Mug',
  'Just opened a Mystery Box',
  'Just opened a Team Lunch Voucher',
  'Just opened a Mystery Box',
  'Just opened a Cinema Pair Ticket',
  'Just opened a Sun* Hoodie',
  'Just opened a Mystery Box',
];

// ---------------------------------------------------------------------------
// Spotlight board (US8)
// ---------------------------------------------------------------------------

/** Total kudos in the system — exposed in the B.7.1 `<N> KUDOS` label. */
const TOTAL_MOCK_KUDOS_FOR_SPOTLIGHT = 388;

/**
 * Names rendered on the Spotlight canvas. Mix of Sunner samples — the
 * real layout draws from `kudos_recipients` aggregated by recipient_id;
 * here we just spread a generous list with deterministic positions.
 */
const SPOTLIGHT_NAMES = [
  'Đỗ Hoàng Hiệp',
  'Mai Phương Thúy',
  'Nguyễn Bá Chức',
  'Lê Kiều Trang',
  'Dương Thúy An',
  'Nguyễn Hoàng Linh',
  'Nguyễn Văn Quy',
  'Trần Thị Mai',
  'Hồ Quang Hiếu',
  'Phạm Quỳnh Anh',
  'Lý Minh Tâm',
  'Vũ Quốc Đạt',
  'Nguyễn Phương Lan',
  'Đoàn Hoài Nam',
  'Hoàng Diệu Linh',
  'Trịnh Văn Khôi',
  'Phan Thanh Hà',
  'Bùi Thị Hồng',
  'Lê Anh Tú',
  'Tống Văn Bình',
  'Nguyễn Đức Hùng',
  'Trần Khánh Linh',
  'Đặng Quang Vinh',
  'Lê Mỹ Hạnh',
  'Phạm Văn Đức',
  'Hoàng Văn Trung',
  'Nguyễn Thu Hiền',
  'Lý Thanh Trúc',
  'Vũ Văn Toàn',
  'Phạm Thị Nga',
];

const SPOTLIGHT_VARIANTS: SpotlightNode['variant'][] = ['sm', 'md', 'lg'];

export function mockGetSpotlight({
  limit = 500,
}: {
  hashtagId?: string | null;
  departmentId?: string | null;
  limit?: number;
} = {}): SpotlightBoard {
  // Deterministic radial-ish layout: walk names in a phyllotaxis-style
  // distribution so positions don't all overlap on the centre.
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const SCALE = 28;
  const count = Math.min(limit, SPOTLIGHT_NAMES.length);
  const nodes: SpotlightNode[] = Array.from({ length: count }, (_, i) => {
    const radius = SCALE * Math.sqrt(i + 1);
    const angle = i * GOLDEN_ANGLE;
    const x = Math.round(Math.cos(angle) * radius);
    const y = Math.round(Math.sin(angle) * radius);
    return {
      userId: `spotlight-user-${i}`,
      name: SPOTLIGHT_NAMES[i],
      x,
      y,
      variant: SPOTLIGHT_VARIANTS[i % SPOTLIGHT_VARIANTS.length],
    };
  });
  return {
    totalKudos: TOTAL_MOCK_KUDOS_FOR_SPOTLIGHT,
    nodes,
  };
}

// ---------------------------------------------------------------------------
// Activity ticker (US8)
// ---------------------------------------------------------------------------

const ACTIVITY_TICKER_NAMES = [
  'Nguyễn Bá Chức',
  'Đỗ Hoàng Hiệp',
  'Mai Phương Thúy',
  'Lê Kiều Trang',
  'Dương Thúy An',
  'Hồ Quang Hiếu',
  'Vũ Quốc Đạt',
  'Bùi Thị Hồng',
];

export function mockGetActivityTicker({
  limit = 20,
}: {
  limit?: number;
} = {}): ActivityRow[] {
  const count = Math.min(limit, 30);
  return Array.from({ length: count }, (_, i) => {
    const minutesAgo = i * 7 + 2;
    const occurredAt = new Date(2026, 4, 12, 20, 30 - minutesAgo).toISOString();
    return {
      id: `activity-${i}`,
      kudosId: mockKudosId(i % TOTAL_MOCK_KUDOS),
      recipientName:
        ACTIVITY_TICKER_NAMES[i % ACTIVITY_TICKER_NAMES.length],
      occurredAt,
    };
  });
}

// ---------------------------------------------------------------------------
// User spotlight detail (US8 lazy hover detail)
// ---------------------------------------------------------------------------

export function mockGetUserSpotlightDetail({
  userId,
}: {
  userId: string;
}): UserSpotlightDetail {
  const indexMatch = /spotlight-user-(\d+)/.exec(userId);
  const i = indexMatch ? Number.parseInt(indexMatch[1], 10) : 0;
  const fullName = SPOTLIGHT_NAMES[i % SPOTLIGHT_NAMES.length] ?? 'Sunner';
  const received = 11 + (i * 5) % 60;
  const user: UserSummary = {
    id: userId,
    fullName,
    avatarUrl: SAMPLE_AVATARS[i % SAMPLE_AVATARS.length],
    department: SAMPLE_DEPARTMENTS[i % SAMPLE_DEPARTMENTS.length],
    kudosReceivedCount: received,
    starLevel: getStarLevel(received),
  };
  const senderName = SPOTLIGHT_NAMES[(i + 7) % SPOTLIGHT_NAMES.length];
  const receivedAt = new Date(2026, 4, 12, 20 - (i % 12), i % 60).toISOString();
  return {
    user,
    latestKudos: {
      id: mockKudosId(i % TOTAL_MOCK_KUDOS),
      senderName,
      message:
        SAMPLE_MESSAGES[i % SAMPLE_MESSAGES.length] ??
        'Thank you for being awesome!',
      receivedAt,
    },
  };
}

export function mockGetGiftLeaderboard({
  limit = 10,
}: {
  limit?: number;
} = {}): LeaderboardEntry[] {
  return LEADERBOARD_NAMES.slice(0, limit).map((fullName, i) => {
    const received = 14 + (i * 7) % 60;
    const user: UserSummary = {
      id: `lb-user-${i}`,
      fullName,
      avatarUrl: SAMPLE_AVATARS[i % SAMPLE_AVATARS.length],
      department: SAMPLE_DEPARTMENTS[i % SAMPLE_DEPARTMENTS.length],
      kudosReceivedCount: received,
      starLevel: getStarLevel(received),
    };
    const occurredAt = new Date(
      2026,
      4,
      12,
      20 - i,
      i * 3,
    ).toISOString();
    return {
      user,
      occurredAt,
      description: LEADERBOARD_DESCRIPTIONS[i % LEADERBOARD_DESCRIPTIONS.length],
    };
  });
}
