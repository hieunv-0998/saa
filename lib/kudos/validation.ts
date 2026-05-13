import { z } from 'zod';

/**
 * Zod schemas for /api/kudos and /api/kudos/:id/like request bodies +
 * query params. Mirror these on the client when validating before
 * submit so the user sees the error locally before a 400 round-trip.
 */

const uuid = z.string().uuid();

/** kudos.message: 1–2000 chars at the DB layer (CHECK constraint). */
export const KUDOS_MESSAGE_MIN_LENGTH = 1;
export const KUDOS_MESSAGE_MAX_LENGTH = 2000;
export const KUDOS_IMAGES_MAX_PER_KUDOS = 5;
/** kudos_hashtags: app-layer cap 1..5 per spec FR-002 / US8. The DB layer
 *  enforces uniqueness within a kudos but no count CHECK. */
export const KUDOS_HASHTAGS_MIN_PER_KUDOS = 1;
export const KUDOS_HASHTAGS_MAX_PER_KUDOS = 5;
/** Anonymous display-name length, mirrored from the
 *  `kudos.anonymous_display_name VARCHAR(50)` column + CHECK constraint
 *  added in migration `20260512172017_kudos_anonymity.sql`. */
export const ANON_DISPLAY_NAME_MIN_LENGTH = 1;
export const ANON_DISPLAY_NAME_MAX_LENGTH = 50;

export const kudosCreateSchema = z
  .object({
    recipientId: uuid,
    message: z
      .string()
      .min(KUDOS_MESSAGE_MIN_LENGTH)
      .max(KUDOS_MESSAGE_MAX_LENGTH),
    // Tightened from max(20).default([]) to min(1).max(5) per spec FR-002.
    hashtagIds: z
      .array(uuid)
      .min(KUDOS_HASHTAGS_MIN_PER_KUDOS)
      .max(KUDOS_HASHTAGS_MAX_PER_KUDOS),
    imagePaths: z
      .array(z.string().min(1).max(1024))
      .max(KUDOS_IMAGES_MAX_PER_KUDOS)
      .default([]),
    // Anonymity columns (added by migration 20260512172017_kudos_anonymity.sql).
    // `anonymous` defaults to false; `anonymousDisplayName` is required iff
    // `anonymous` is true (cross-field refine below; matches FR-010).
    anonymous: z.boolean().default(false),
    anonymousDisplayName: z
      .string()
      .min(ANON_DISPLAY_NAME_MIN_LENGTH)
      .max(ANON_DISPLAY_NAME_MAX_LENGTH)
      .nullable()
      .default(null),
  })
  .strict()
  .refine(
    (v) =>
      !v.anonymous ||
      (v.anonymousDisplayName !== null && v.anonymousDisplayName.length >= 1),
    {
      path: ['anonymousDisplayName'],
      message: 'anonymousDisplayName is required when anonymous is true',
    },
  );

export type KudosCreateInput = z.infer<typeof kudosCreateSchema>;

export const likeToggleParamsSchema = z.object({ id: uuid });

export const KUDOS_PAGE_SIZE_DEFAULT = 20;
export const KUDOS_PAGE_SIZE_MAX = 50;

/**
 * Cursor pagination params for GET /api/kudos.
 *
 * `cursor` is the opaque token from the previous batch's `nextCursor`.
 * Omitted / empty means "first batch". The server validates the token
 * shape — clients must NOT parse or construct cursors locally.
 */
export const paginationParamsSchema = z.object({
  cursor: z
    .string()
    .trim()
    .min(1)
    .max(256)
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(KUDOS_PAGE_SIZE_MAX)
    .default(KUDOS_PAGE_SIZE_DEFAULT),
});

export type PaginationParams = z.infer<typeof paginationParamsSchema>;

export const filterParamsSchema = z.object({
  hashtag: z.string().uuid().optional(),
  department: z.string().uuid().optional(),
});

export type FilterParams = z.infer<typeof filterParamsSchema>;
