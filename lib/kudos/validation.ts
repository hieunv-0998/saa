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

export const kudosCreateSchema = z
  .object({
    recipientId: uuid,
    message: z
      .string()
      .min(KUDOS_MESSAGE_MIN_LENGTH)
      .max(KUDOS_MESSAGE_MAX_LENGTH),
    hashtagIds: z.array(uuid).max(20).default([]),
    imagePaths: z
      .array(z.string().min(1).max(1024))
      .max(KUDOS_IMAGES_MAX_PER_KUDOS)
      .default([]),
  })
  .strict();

export type KudosCreateInput = z.infer<typeof kudosCreateSchema>;

export const likeToggleParamsSchema = z.object({ id: uuid });

export const KUDOS_PAGE_SIZE_DEFAULT = 20;
export const KUDOS_PAGE_SIZE_MAX = 50;

export const paginationParamsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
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
