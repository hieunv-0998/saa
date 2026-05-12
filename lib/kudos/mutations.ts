import 'server-only';

import type {
  KudosCard,
  SecretBoxOpened,
  ToggleLikeResult,
} from '@/types/kudos';
import type { KudosCreateInput } from './validation';

/**
 * Server-only write API for the Sun* Kudos Live board.
 *
 * TEMPORARY mock bodies — swap to typed Supabase mutations once the
 * migration is real:
 *   - `toggleLike` (US4 / Phase 6) — current body returns a synthetic
 *     result. Real implementation must INSERT into `likes` (POST) or
 *     DELETE the row (DELETE), let `trg_kudos_like_count` adjust the
 *     denormalised count, and resolve `credit_amount` against the
 *     active `special_days` window.
 *   - `sendKudos` (US1 / Phase 8) — still a stub.
 *   - `openNextSecretBox` (US10 / Phase 14) — still a stub.
 *
 * All mutations run via the Supabase server client. Each enforces auth
 * at the function boundary so the route handler stays thin per
 * constitution §II.
 */

interface ToggleLikeArgs {
  kudosId: string;
  viewerId: string;
  /** 'like' = INSERT a row; 'unlike' = DELETE the viewer's row. */
  action: 'like' | 'unlike';
  /**
   * Optional override for testing. When omitted, the function consults
   * the current date — if it falls inside a mocked special-day window
   * the credit_amount is 2, otherwise 1.
   */
  now?: Date;
}

/**
 * Returns `2` when `now` falls inside the project's mock "special day"
 * window (the 12th of any month from 00:00 to 23:59 local time so
 * `npm run dev` reliably exercises the +2 path); `1` otherwise.
 */
function mockCreditAmount(now: Date): 1 | 2 {
  return now.getDate() === 12 ? 2 : 1;
}

export async function toggleLike({
  kudosId,
  action,
  now,
}: ToggleLikeArgs): Promise<ToggleLikeResult> {
  // Mock — derive a synthetic likeCount from the kudosId hash so the
  // client gets a stable-ish value back. Real Supabase implementation
  // will return the row's actual post-mutation like_count.
  const credit = mockCreditAmount(now ?? new Date());
  const baseHash = kudosId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const fakeBase = 5 + (baseHash % 30);
  if (action === 'like') {
    return {
      liked: true,
      likeCount: fakeBase + 1,
      creditAmount: credit,
    };
  }
  return {
    liked: false,
    likeCount: Math.max(0, fakeBase - 1),
    creditAmount: credit,
  };
}

export async function sendKudos(_args: {
  senderId: string;
  payload: KudosCreateInput;
}): Promise<KudosCard> {
  throw new Error('sendKudos: not implemented (US1 / Phase 8)');
}

export async function openNextSecretBox(_args: {
  ownerId: string;
}): Promise<SecretBoxOpened> {
  throw new Error('openNextSecretBox: not implemented (US10 / Phase 14)');
}
