import { z } from 'zod';

/** /api/users/search bounds — `B.7.3` test case 9e689933 + plan FR-010. */
export const USER_SEARCH_Q_MIN_LENGTH = 1;
export const USER_SEARCH_Q_MAX_LENGTH = 100;

export const userSearchQuerySchema = z.object({
  q: z.string().trim().min(USER_SEARCH_Q_MIN_LENGTH).max(USER_SEARCH_Q_MAX_LENGTH),
});

export type UserSearchQuery = z.infer<typeof userSearchQuerySchema>;
