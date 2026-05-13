import 'server-only';

import { getStarLevel } from '@/lib/kudos/star-levels';
import { mockDepartmentId, mockUserId } from '@/lib/kudos/mock-ids';
import type { UserSummary } from '@/types/kudos';

/**
 * Server-side Sunner directory search. Backs `A.2` user-search overlay
 * (resolved Q14 — `B.7.3` Spotlight inline filter is client-only, no API).
 *
 * TEMPORARY mock body — returns deterministic UserSummary matches from
 * the hard-coded Sunner roster. Swap to a typed Supabase query once the
 * profiles table is populated.
 */

export interface SearchUsersArgs {
  /** Already-validated query (1..100 chars). */
  q: string;
  /** Used to exclude the viewer from their own search results. */
  viewerId: string | null;
  /** Max rows returned (default 20). */
  limit?: number;
  /**
   * When `false` (the default), the viewer is filtered out of the
   * results — used by the Viết Kudo recipient picker (FR-004) and
   * the Live board's A.2 sunner-search overlay.
   *
   * When `true`, the viewer is included — used by the `@mention`
   * autocomplete (FR-020) where self-mentions are allowed inside the
   * Kudos message body.
   */
  includeSelf?: boolean;
}

const MOCK_ROSTER = [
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
];

// Match the department UUID seeds used in lib/kudos/mock-data.ts so
// that a UserSummary's `department.id` from search matches the same
// `id` returned by `mockGetDepartments`. UUID-shaped to satisfy
// `filterParamsSchema.department` and the wider API contract.
const MOCK_DEPARTMENTS = [
  { id: mockDepartmentId(1), name: 'Engineering', slug: 'engineering', displayOrder: 20 },
  { id: mockDepartmentId(2), name: 'Design', slug: 'design', displayOrder: 30 },
  { id: mockDepartmentId(3), name: 'Marketing', slug: 'marketing', displayOrder: 10 },
  { id: mockDepartmentId(4), name: 'Product', slug: 'product', displayOrder: 40 },
];

const MOCK_AVATARS = [
  '/assets/sun-kudos/images/avatar-sample-1.png',
  '/assets/sun-kudos/images/avatar-sample-2.png',
  null,
];

export async function searchUsers({
  q,
  viewerId,
  limit = 20,
  includeSelf = false,
}: SearchUsersArgs): Promise<UserSummary[]> {
  const needle = q.trim().toLowerCase();
  if (needle.length === 0) return [];
  const results: UserSummary[] = [];
  for (let i = 0; i < MOCK_ROSTER.length && results.length < limit; i++) {
    const name = MOCK_ROSTER[i];
    if (!name.toLowerCase().includes(needle)) continue;
    const userId = mockUserId(i);
    if (!includeSelf && userId === viewerId) continue;
    const received = 14 + (i * 6) % 60;
    results.push({
      id: userId,
      fullName: name,
      avatarUrl: MOCK_AVATARS[i % MOCK_AVATARS.length],
      department: MOCK_DEPARTMENTS[i % MOCK_DEPARTMENTS.length],
      kudosReceivedCount: received,
      starLevel: getStarLevel(received),
    });
  }
  return results;
}
