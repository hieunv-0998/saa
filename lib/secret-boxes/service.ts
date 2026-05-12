import 'server-only';

import type { SecretBoxOpened } from '@/types/kudos';

/**
 * Open the next unopened Secret Box for the viewer.
 *
 * SCAFFOLD — implementation lands in US10 (Phase 14). The body MUST run
 * in a single transaction: SELECT FOR UPDATE the oldest unopened box for
 * `ownerId`, set `opened_at = now()`, return the box. If no unopened
 * box exists the function rejects so the route handler can return 4xx.
 */

export async function openNext(_args: {
  ownerId: string;
}): Promise<SecretBoxOpened> {
  throw new Error('openNext: not implemented (US10 / Phase 14)');
}
