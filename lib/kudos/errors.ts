/**
 * Tagged error classes for `POST /api/kudos` (Viết Kudo modal submit).
 *
 * Each class corresponds 1:1 to an error envelope in `spec.md`
 * §POST /api/kudos — Error envelopes, and `toErrorResponse` maps the
 * class instance back to the `[code, message, status]` tuple the route
 * handler hands to `respond.error()`. Mapping table lives in
 * `plan.md` §Error envelope → tagged error class mapping.
 *
 * Pattern: every throw site picks the most specific class; the route
 * handler's `catch` does a single `switch (err.constructor)` (or the
 * `toErrorResponse` mapper) and returns the matching envelope. Any
 * exception not in this hierarchy bubbles to a 500
 * `kudos_create_failed` so internals never leak (constitution §IV).
 *
 * Vietnamese localisation lives in `lib/i18n/messages/{vi,en}.json`
 * under `kudosBoard.writeDialog.errors.*` (T023). The strings below
 * are the English fallbacks the route handler returns when no
 * Accept-Language negotiation is in effect — the modal's `useCreateKudos`
 * mutation does its own `error.code` → localised toast mapping client-side.
 */

export class KudosErrorBase extends Error {
  constructor(message: string) {
    super(message);
    // Keep the literal class name on the instance — needed because
    // TypeScript's transpilation can mangle `constructor.name` when
    // classes are minified in production builds.
    Object.defineProperty(this, 'name', {
      value: new.target.name,
      configurable: true,
    });
  }
}

export class InvalidPayloadError extends KudosErrorBase {
  constructor(message = 'Invalid request payload.') {
    super(message);
  }
}

export class KudosSelfSendError extends KudosErrorBase {
  constructor(message = 'Cannot send a Kudos to yourself.') {
    super(message);
  }
}

export class RecipientUnknownError extends KudosErrorBase {
  constructor(message = 'Recipient is no longer available.') {
    super(message);
  }
}

export class HashtagUnknownError extends KudosErrorBase {
  constructor(message = 'One or more hashtags are unknown.') {
    super(message);
  }
}

export class ImageUnknownError extends KudosErrorBase {
  constructor(message = 'One or more uploaded images cannot be attached.') {
    super(message);
  }
}

export class MentionUnknownError extends KudosErrorBase {
  constructor(message = 'One or more mentioned users are no longer active.') {
    super(message);
  }
}

export class EventClosedError extends KudosErrorBase {
  constructor(message = 'Sun* Awards event is closed.') {
    super(message);
  }
}

export class RateLimitError extends KudosErrorBase {
  /**
   * Seconds the client should wait before retrying. The route handler
   * surfaces this as the `Retry-After` HTTP header so the client can
   * keep the cooldown timer in sync with the server's bucket reset.
   */
  readonly retryAfter: number;
  constructor(retryAfter: number, message?: string) {
    super(
      message ??
        `Too many Kudos submitted. Try again in ${retryAfter} seconds.`,
    );
    this.retryAfter = retryAfter;
  }
}

export class KudosCreateError extends KudosErrorBase {
  /** Original cause for server-side logging only; never surfaced to the client. */
  readonly cause: unknown;
  constructor(cause: unknown, message = 'Failed to create Kudos.') {
    super(message);
    this.cause = cause;
  }
}

/**
 * Translate a thrown error into the tuple the route handler hands to
 * `respond.error(code, message, status)`. Matches the table in plan.md
 * §Error envelope → tagged error class mapping (spec §POST /api/kudos
 * — Error envelopes). Unknown exceptions map to `kudos_create_failed`
 * (500) so no internal detail leaks.
 *
 * For `RateLimitError` callers must additionally surface the
 * `Retry-After` header (handled in the route handler, not here, since
 * this mapper only returns the JSON envelope shape).
 */
export interface ErrorResponseTuple {
  code: string;
  message: string;
  status: number;
}

export function toErrorResponse(err: unknown): ErrorResponseTuple {
  if (err instanceof InvalidPayloadError) {
    return { code: 'invalid_payload', message: err.message, status: 400 };
  }
  if (err instanceof KudosSelfSendError) {
    return { code: 'kudos_self_send', message: err.message, status: 400 };
  }
  if (err instanceof RecipientUnknownError) {
    return { code: 'recipient_unknown', message: err.message, status: 400 };
  }
  if (err instanceof HashtagUnknownError) {
    return { code: 'hashtag_unknown', message: err.message, status: 400 };
  }
  if (err instanceof ImageUnknownError) {
    return { code: 'image_unknown', message: err.message, status: 400 };
  }
  if (err instanceof MentionUnknownError) {
    return { code: 'mention_unknown', message: err.message, status: 400 };
  }
  if (err instanceof EventClosedError) {
    return { code: 'event_closed', message: err.message, status: 403 };
  }
  if (err instanceof RateLimitError) {
    return { code: 'rate_limited', message: err.message, status: 429 };
  }
  if (err instanceof KudosCreateError) {
    return { code: 'kudos_create_failed', message: err.message, status: 500 };
  }
  // Catch-all — preserves the constitution §IV "no stack-trace leakage"
  // invariant by returning a generic 500 envelope.
  return {
    code: 'kudos_create_failed',
    message: 'Failed to create Kudos.',
    status: 500,
  };
}
