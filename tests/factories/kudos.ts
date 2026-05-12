/**
 * Test factories for the Sun* Kudos board.
 *
 * Pure-function constructors that produce deterministic shapes matching
 * the types in `@/types/kudos`. Used by Vitest component + integration
 * tests to keep fixtures lean and consistent.
 *
 * These are NOT Supabase factories — they don't INSERT anything; they
 * just build object trees. Integration tests that need real DB rows
 * will use `supabase` client calls directly against the local instance.
 */

import type {
  ActivityRow,
  Department,
  Hashtag,
  KudosCard,
  KudosImage,
  LeaderboardEntry,
  MyStats,
  PaginatedKudos,
  SecretBoxOpened,
  SpecialDay,
  SpotlightBoard,
  SpotlightNode,
  UserSummary,
} from '@/types/kudos';
import { getStarLevel, type StarLevel } from '@/lib/kudos/star-levels';

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  // Deterministic uuid-like id (NOT a real UUID; tests that need real
  // UUIDs should pass an override).
  const hex = counter.toString(16).padStart(8, '0');
  return `${prefix}-${hex}-0000-4000-8000-000000000000`;
}

export function resetFactoryCounter(): void {
  counter = 0;
}

export function createDepartment(overrides: Partial<Department> = {}): Department {
  return {
    id: nextId('dept'),
    name: 'Engineering',
    slug: 'engineering',
    displayOrder: 10,
    ...overrides,
  };
}

export function createHashtag(overrides: Partial<Hashtag> = {}): Hashtag {
  return {
    id: nextId('tag'),
    name: '#Dedicated',
    slug: 'dedicated',
    ...overrides,
  };
}

export function createUserSummary(
  overrides: Partial<UserSummary> = {},
): UserSummary {
  const kudosReceivedCount = overrides.kudosReceivedCount ?? 0;
  const starLevel: StarLevel =
    overrides.starLevel ?? getStarLevel(kudosReceivedCount);
  return {
    id: nextId('user'),
    fullName: 'Nguyen Van A',
    avatarUrl: null,
    department: createDepartment(),
    kudosReceivedCount,
    starLevel,
    ...overrides,
  };
}

export function createKudosImage(overrides: Partial<KudosImage> = {}): KudosImage {
  return {
    id: nextId('img'),
    storagePath: 'user-1/kudos-1/image.png',
    url: '/assets/sun-kudos/images/sample-image.png',
    position: 0,
    ...overrides,
  };
}

export function createKudosCard(overrides: Partial<KudosCard> = {}): KudosCard {
  const sender = overrides.sender ?? createUserSummary({ fullName: 'Sender' });
  const recipient =
    overrides.recipient ?? createUserSummary({ fullName: 'Recipient' });
  return {
    id: nextId('kudos'),
    sender,
    recipient,
    message: 'Thanks for the help on the launch!',
    hashtags: [],
    images: [],
    likeCount: 0,
    createdAt: '2026-05-12T10:00:00.000Z',
    viewerHasLiked: false,
    viewerIsSender: false,
    ...overrides,
  };
}

export function createPaginatedKudos(
  overrides: Partial<PaginatedKudos> = {},
): PaginatedKudos {
  const items = overrides.items ?? [createKudosCard()];
  const limit = overrides.limit ?? 20;
  const total = overrides.total ?? items.length;
  return {
    items,
    page: overrides.page ?? 1,
    limit,
    total,
    totalPages: overrides.totalPages ?? Math.max(1, Math.ceil(total / limit)),
  };
}

export function createSpotlightNode(
  overrides: Partial<SpotlightNode> = {},
): SpotlightNode {
  return {
    userId: nextId('user'),
    name: 'Đỗ Hoàng Hiệp',
    x: 0,
    y: 0,
    variant: 'md',
    ...overrides,
  };
}

export function createSpotlightBoard(
  overrides: Partial<SpotlightBoard> = {},
): SpotlightBoard {
  const nodes = overrides.nodes ?? [createSpotlightNode()];
  return {
    totalKudos: overrides.totalKudos ?? nodes.length,
    nodes,
  };
}

export function createActivityRow(overrides: Partial<ActivityRow> = {}): ActivityRow {
  return {
    id: nextId('act'),
    kudosId: nextId('kudos'),
    recipientName: 'Nguyễn Bá Chức',
    occurredAt: '2026-05-12T20:30:00.000Z',
    ...overrides,
  };
}

export function createMyStats(overrides: Partial<MyStats> = {}): MyStats {
  return {
    kudosReceived: 25,
    kudosSent: 12,
    heartsReceived: 38,
    secretBoxesOpened: 3,
    secretBoxesUnopened: 1,
    ...overrides,
  };
}

export function createLeaderboardEntry(
  overrides: Partial<LeaderboardEntry> = {},
): LeaderboardEntry {
  return {
    user: createUserSummary(),
    occurredAt: '2026-05-12T09:00:00.000Z',
    description: 'Received a Secret Box',
    ...overrides,
  };
}

export function createSpecialDay(overrides: Partial<SpecialDay> = {}): SpecialDay {
  return {
    id: nextId('sday'),
    startsAt: '2026-05-12T00:00:00.000Z',
    endsAt: '2026-05-12T23:59:59.000Z',
    likeCreditAmount: 2,
    note: 'Sun* anniversary',
    ...overrides,
  };
}

export function createSecretBoxOpened(
  overrides: Partial<SecretBoxOpened> = {},
): SecretBoxOpened {
  return {
    id: nextId('box'),
    rewardPayload: { kind: 'sticker-pack', value: 'gold' },
    openedAt: '2026-05-12T11:00:00.000Z',
    ...overrides,
  };
}
