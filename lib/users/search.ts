import 'server-only';

import type { UserSummary } from '@/types/kudos';

/**
 * Server-side Sunner directory search. Backs `A.2` user-search overlay
 * (resolved Q14 — `B.7.3` Spotlight inline filter is client-only, no API).
 *
 * SCAFFOLD — implementation lands in US13 (Phase 12).
 */

export interface SearchUsersArgs {
  /** Already-validated query (1..100 chars). */
  q: string;
  /** Used to exclude the viewer from their own search results. */
  viewerId: string;
  /** Max rows returned (default 20). */
  limit?: number;
}

export async function searchUsers(
  _args: SearchUsersArgs,
): Promise<UserSummary[]> {
  throw new Error('searchUsers: not implemented (US13 / Phase 12)');
}
