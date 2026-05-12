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
 * SCAFFOLD — signatures only. Bodies will be implemented per-story:
 *   - `toggleLike`  → US4 (Phase 6)
 *   - `sendKudos`   → US1 (Phase 8)
 *   - `openNextSecretBox` → US10 (Phase 14)
 *
 * All mutations run via the Supabase server client (`@/lib/supabase/server`).
 * Each enforces auth at the function boundary so the route handler stays
 * thin per constitution §II.
 */

export async function toggleLike(_args: {
  kudosId: string;
  viewerId: string;
}): Promise<ToggleLikeResult> {
  throw new Error('toggleLike: not implemented (US4 / Phase 6)');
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
