import { describe, expect, it } from 'vitest';
import {
  EventClosedError,
  HashtagUnknownError,
  ImageUnknownError,
  InvalidPayloadError,
  KudosCreateError,
  KudosSelfSendError,
  MentionUnknownError,
  RateLimitError,
  RecipientUnknownError,
  toErrorResponse,
} from './errors';

describe('tagged error classes — instances + names', () => {
  it('every class preserves its name across instances', () => {
    // Important for production builds where minifiers can mangle
    // `constructor.name`; the explicit `name` defineProperty in
    // KudosErrorBase keeps the literal class name available so
    // toErrorResponse can branch on instanceof and the route handler's
    // logger can identify the class in error reports.
    expect(new InvalidPayloadError().name).toBe('InvalidPayloadError');
    expect(new KudosSelfSendError().name).toBe('KudosSelfSendError');
    expect(new RecipientUnknownError().name).toBe('RecipientUnknownError');
    expect(new HashtagUnknownError().name).toBe('HashtagUnknownError');
    expect(new ImageUnknownError().name).toBe('ImageUnknownError');
    expect(new MentionUnknownError().name).toBe('MentionUnknownError');
    expect(new EventClosedError().name).toBe('EventClosedError');
    expect(new RateLimitError(60).name).toBe('RateLimitError');
    expect(new KudosCreateError(new Error('db')).name).toBe('KudosCreateError');
  });

  it('RateLimitError carries retryAfter (seconds)', () => {
    const err = new RateLimitError(120);
    expect(err.retryAfter).toBe(120);
    expect(err.message).toContain('120');
  });

  it('KudosCreateError preserves the original cause for server-side logs', () => {
    const cause = new Error('postgres: deadlock detected');
    const err = new KudosCreateError(cause);
    expect(err.cause).toBe(cause);
    // The default message does NOT include the cause's message —
    // constitution §IV forbids stack-trace leakage to clients. The
    // route handler can log `err.cause` separately to its own log.
    expect(err.message).not.toContain('deadlock');
  });
});

describe('toErrorResponse — spec.md §POST /api/kudos envelope mapping', () => {
  // Mirrors the table in plan.md §Error envelope → tagged error class
  // mapping. If this table changes in the plan, the test (and the
  // mapper) must change together.
  const cases: Array<[() => unknown, string, number]> = [
    [() => new InvalidPayloadError('bad'), 'invalid_payload', 400],
    [() => new KudosSelfSendError(), 'kudos_self_send', 400],
    [() => new RecipientUnknownError(), 'recipient_unknown', 400],
    [() => new HashtagUnknownError(), 'hashtag_unknown', 400],
    [() => new ImageUnknownError(), 'image_unknown', 400],
    [() => new MentionUnknownError(), 'mention_unknown', 400],
    [() => new EventClosedError(), 'event_closed', 403],
    [() => new RateLimitError(60), 'rate_limited', 429],
    [() => new KudosCreateError(new Error('x')), 'kudos_create_failed', 500],
  ];

  for (const [make, code, status] of cases) {
    it(`maps ${code} → status ${status}`, () => {
      const tuple = toErrorResponse(make());
      expect(tuple.code).toBe(code);
      expect(tuple.status).toBe(status);
      expect(tuple.message.length).toBeGreaterThan(0);
    });
  }

  it('maps unknown exceptions to generic 500 kudos_create_failed (no stack leak)', () => {
    // Constitution §IV invariant — any exception we did not tag bubbles
    // to a 500 with a generic message. The original error must NOT make
    // it into the envelope's message field.
    const tuple = toErrorResponse(new Error('db internal: secret-leak'));
    expect(tuple.code).toBe('kudos_create_failed');
    expect(tuple.status).toBe(500);
    expect(tuple.message).not.toContain('secret-leak');
  });

  it('maps non-Error throwables to the generic 500 envelope', () => {
    // Sometimes things throw strings (e.g. RPC error objects from
    // supabase-js). Make sure the catch-all still produces a clean
    // envelope.
    const tuple = toErrorResponse('something bad');
    expect(tuple.code).toBe('kudos_create_failed');
    expect(tuple.status).toBe(500);
  });
});
