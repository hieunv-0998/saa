import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RateLimitError } from './errors';
import {
  RATE_LIMIT_PER_HOUR,
  WINDOW_MS,
  _resetRateLimitForTests,
  checkRateLimit,
} from './rate-limit';

const VIEWER_A = '11111111-1111-4111-9111-111111111111';
const VIEWER_B = '22222222-2222-4222-9222-222222222222';

describe('checkRateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-12T00:00:00Z'));
    _resetRateLimitForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it(`accepts the first ${RATE_LIMIT_PER_HOUR} submissions in a window`, async () => {
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await expect(checkRateLimit(VIEWER_A)).resolves.toBeUndefined();
    }
  });

  it('throws RateLimitError on the (N+1)th submission', async () => {
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await checkRateLimit(VIEWER_A);
    }
    await expect(checkRateLimit(VIEWER_A)).rejects.toBeInstanceOf(
      RateLimitError,
    );
  });

  it('the thrown error carries retryAfter in seconds ≈ WINDOW_MS', async () => {
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await checkRateLimit(VIEWER_A);
    }
    try {
      await checkRateLimit(VIEWER_A);
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(RateLimitError);
      const rateLimitErr = err as RateLimitError;
      // We submitted N requests at t=0 then immediately try the
      // (N+1)th, so retryAfter should be approximately the full
      // WINDOW_MS (3600s) with no time elapsed.
      expect(rateLimitErr.retryAfter).toBeGreaterThanOrEqual(3599);
      expect(rateLimitErr.retryAfter).toBeLessThanOrEqual(3600);
    }
  });

  it('resets the window once WINDOW_MS has elapsed', async () => {
    // Fill the bucket.
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await checkRateLimit(VIEWER_A);
    }
    await expect(checkRateLimit(VIEWER_A)).rejects.toBeInstanceOf(
      RateLimitError,
    );

    // Advance just past the window — the next call should start a
    // fresh window and succeed.
    vi.advanceTimersByTime(WINDOW_MS + 1);
    await expect(checkRateLimit(VIEWER_A)).resolves.toBeUndefined();
  });

  it('does NOT reset the window 1ms BEFORE WINDOW_MS elapses', async () => {
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await checkRateLimit(VIEWER_A);
    }
    // 1ms before the window ends — still rate-limited.
    vi.advanceTimersByTime(WINDOW_MS - 1);
    await expect(checkRateLimit(VIEWER_A)).rejects.toBeInstanceOf(
      RateLimitError,
    );
  });

  it('isolates buckets per sender id (one user cannot trip another)', async () => {
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await checkRateLimit(VIEWER_A);
    }
    // VIEWER_A is rate-limited; VIEWER_B starts fresh.
    await expect(checkRateLimit(VIEWER_A)).rejects.toBeInstanceOf(
      RateLimitError,
    );
    await expect(checkRateLimit(VIEWER_B)).resolves.toBeUndefined();
  });

  it('retryAfter is at least 1s even at the very end of the window', async () => {
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      await checkRateLimit(VIEWER_A);
    }
    // Advance to exactly 1ms before the window expires; retryAfter
    // should round up to 1s (never 0) so the client never thinks the
    // cooldown is already over.
    vi.advanceTimersByTime(WINDOW_MS - 1);
    try {
      await checkRateLimit(VIEWER_A);
      throw new Error('expected throw');
    } catch (err) {
      const rateLimitErr = err as RateLimitError;
      expect(rateLimitErr.retryAfter).toBeGreaterThanOrEqual(1);
    }
  });

  it('a fresh sender never trips even when other senders are saturated', async () => {
    // Saturate 10 different senders.
    for (let s = 0; s < 10; s++) {
      const sender = `0000000${s}-1111-4111-9111-111111111111`;
      for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
        await checkRateLimit(sender);
      }
    }
    // A new sender on the same Node instance should still be accepted.
    await expect(
      checkRateLimit('aaaaaaaa-1111-4111-9111-111111111111'),
    ).resolves.toBeUndefined();
  });
});
