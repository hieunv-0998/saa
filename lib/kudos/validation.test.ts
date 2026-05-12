import { describe, expect, it } from 'vitest';
import {
  KUDOS_IMAGES_MAX_PER_KUDOS,
  KUDOS_MESSAGE_MAX_LENGTH,
  KUDOS_PAGE_SIZE_DEFAULT,
  kudosCreateSchema,
  paginationParamsSchema,
  likeToggleParamsSchema,
} from './validation';

const VALID_UUID = '11111111-1111-4111-9111-111111111111';
const OTHER_UUID = '22222222-2222-4222-9222-222222222222';

describe('kudosCreateSchema', () => {
  it('accepts a minimal valid payload', () => {
    const result = kudosCreateSchema.safeParse({
      recipientId: VALID_UUID,
      message: 'Thanks!',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.hashtagIds).toEqual([]);
      expect(result.data.imagePaths).toEqual([]);
    }
  });

  it('rejects empty messages and overlong messages', () => {
    expect(
      kudosCreateSchema.safeParse({ recipientId: VALID_UUID, message: '' })
        .success,
    ).toBe(false);
    expect(
      kudosCreateSchema.safeParse({
        recipientId: VALID_UUID,
        message: 'x'.repeat(KUDOS_MESSAGE_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it('rejects more than the image-cap many image paths', () => {
    const tooMany = Array.from(
      { length: KUDOS_IMAGES_MAX_PER_KUDOS + 1 },
      (_, i) => `kudos/${i}.png`,
    );
    expect(
      kudosCreateSchema.safeParse({
        recipientId: VALID_UUID,
        message: 'hi',
        imagePaths: tooMany,
      }).success,
    ).toBe(false);
  });

  it('rejects non-UUID hashtag ids', () => {
    expect(
      kudosCreateSchema.safeParse({
        recipientId: VALID_UUID,
        message: 'hi',
        hashtagIds: ['not-a-uuid'],
      }).success,
    ).toBe(false);
  });
});

describe('paginationParamsSchema', () => {
  it('coerces string query params and defaults', () => {
    const result = paginationParamsSchema.safeParse({ page: '3' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
      expect(result.data.limit).toBe(KUDOS_PAGE_SIZE_DEFAULT);
    }
  });

  it('rejects page < 1', () => {
    expect(paginationParamsSchema.safeParse({ page: 0 }).success).toBe(false);
  });
});

describe('likeToggleParamsSchema', () => {
  it('requires a UUID :id', () => {
    expect(likeToggleParamsSchema.safeParse({ id: OTHER_UUID }).success).toBe(
      true,
    );
    expect(likeToggleParamsSchema.safeParse({ id: 'nope' }).success).toBe(
      false,
    );
  });
});
