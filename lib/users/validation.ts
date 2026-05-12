import { z } from 'zod';

/** /api/users/search bounds — `B.7.3` test case 9e689933 + plan FR-010. */
export const USER_SEARCH_Q_MIN_LENGTH = 1;
export const USER_SEARCH_Q_MAX_LENGTH = 100;

export const userSearchQuerySchema = z.object({
  q: z.string().trim().min(USER_SEARCH_Q_MIN_LENGTH).max(USER_SEARCH_Q_MAX_LENGTH),
  /**
   * When omitted or `0`/`false`, the search filters the current viewer
   * out of the result set — used by the Viết Kudo recipient picker
   * (FR-004) and the Live board's A.2 sunner-search overlay.
   *
   * When `1`/`true`, the viewer is included in results — used by the
   * `@mention` autocomplete (FR-020) where self-mentions are allowed
   * inside the message body.
   *
   * Accepts: missing, '0', 'false' → false; '1', 'true' → true.
   */
  includeSelf: z.coerce.boolean().optional().default(false),
});

export type UserSearchQuery = z.infer<typeof userSearchQuerySchema>;
