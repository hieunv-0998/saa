import { RateLimitError } from './errors';

/**
 * Per-sender Kudos creation rate limit (spec FR-019).
 *
 * **Substrate**: in-memory `Map`, scoped to the Node process. This is
 * deliberately loose enforcement for v1 — on Vercel's edge-isolated
 * runtime each invocation can land on a different instance, so a
 * determined attacker can multiply the cap by the active-instance
 * count. We accept this trade-off in exchange for zero infrastructure
 * (no Upstash Redis, no Postgres advisory locks). The intended
 * threat-model is preventing accidental abuse from a single user, not
 * defeating a coordinated denial-of-service.
 *
 * **Upgrade path** (per plan.md Risk Assessment): swap this module's
 * body for a Vercel KV / Upstash Redis token-bucket if we ever observe
 * ≥5 abusive senders/month. The public API of this module
 * (`checkRateLimit(senderId): Promise<void> | throws RateLimitError`)
 * stays unchanged.
 */

/** 30 Kudos per hour per `sender_id` — plan.md §Open Questions OQ-P9 (a). */
export const RATE_LIMIT_PER_HOUR = 30;
/** 1-hour rolling window in milliseconds. */
export const WINDOW_MS = 60 * 60 * 1000;

interface Bucket {
  /** Number of submissions accepted within the current window. */
  count: number;
  /** Unix-ms when the current window started; window expires at start + WINDOW_MS. */
  windowStart: number;
}

const buckets = new Map<string, Bucket>();

/**
 * Throws `RateLimitError` when the sender has exceeded
 * `RATE_LIMIT_PER_HOUR` submissions in the rolling window; otherwise
 * records this submission and returns. The throw carries the seconds
 * remaining until the window resets so the route handler can surface
 * `Retry-After` and the client can drive the cooldown ticker.
 *
 * **Important — call exactly once per submission attempt**: the
 * counter increments synchronously inside this function, so calling
 * it twice for the same submission would double-charge the sender.
 * The route handler is the canonical single caller (Phase 1 step 6
 * → plan.md `sendKudos`).
 */
export async function checkRateLimit(senderId: string): Promise<void> {
  const now = Date.now();
  const bucket = buckets.get(senderId);

  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    // First submission or the previous window has already expired —
    // start a fresh window with this submission as count=1.
    buckets.set(senderId, { count: 1, windowStart: now });
    return;
  }

  if (bucket.count >= RATE_LIMIT_PER_HOUR) {
    const retryAfterMs = bucket.windowStart + WINDOW_MS - now;
    // Math.ceil because Retry-After is in seconds and we never want to
    // tell the client the window has reset before it actually has.
    const retryAfter = Math.max(1, Math.ceil(retryAfterMs / 1000));
    throw new RateLimitError(retryAfter);
  }

  bucket.count++;
}

/**
 * Test-only: clear all buckets. Production code MUST NOT call this —
 * it exists so vitest tests with `vi.useFakeTimers()` start each test
 * from a clean state.
 */
export function _resetRateLimitForTests(): void {
  buckets.clear();
}
