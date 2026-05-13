import { describe, expect, it } from 'vitest';
import {
  ANON_DISPLAY_NAME_MAX_LENGTH,
  KUDOS_HASHTAGS_MAX_PER_KUDOS,
  KUDOS_HASHTAGS_MIN_PER_KUDOS,
  KUDOS_IMAGES_MAX_PER_KUDOS,
  KUDOS_MESSAGE_MAX_LENGTH,
  KUDOS_PAGE_SIZE_DEFAULT,
  kudosCreateSchema,
  paginationParamsSchema,
  likeToggleParamsSchema,
} from './validation';

const VALID_UUID = '11111111-1111-4111-9111-111111111111';
const OTHER_UUID = '22222222-2222-4222-9222-222222222222';
const TAG_UUID = '33333333-3333-4333-9333-333333333333';

/** Minimum payload that satisfies the new tightened schema (FR-002). */
const validBase = {
  recipientId: VALID_UUID,
  message: 'Thanks!',
  hashtagIds: [TAG_UUID],
};

describe('kudosCreateSchema', () => {
  it('accepts a minimal valid payload (1 hashtag, no images, not anonymous)', () => {
    const result = kudosCreateSchema.safeParse(validBase);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.imagePaths).toEqual([]);
      expect(result.data.anonymous).toBe(false);
      expect(result.data.anonymousDisplayName).toBe(null);
    }
  });

  it('rejects empty messages and overlong messages', () => {
    expect(
      kudosCreateSchema.safeParse({ ...validBase, message: '' }).success,
    ).toBe(false);
    expect(
      kudosCreateSchema.safeParse({
        ...validBase,
        message: 'x'.repeat(KUDOS_MESSAGE_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  describe('hashtagIds — tightened from .max(20).default([]) to .min(1).max(5)', () => {
    it(`accepts ${KUDOS_HASHTAGS_MIN_PER_KUDOS} hashtag`, () => {
      expect(
        kudosCreateSchema.safeParse({ ...validBase, hashtagIds: [TAG_UUID] })
          .success,
      ).toBe(true);
    });

    it(`accepts exactly ${KUDOS_HASHTAGS_MAX_PER_KUDOS} hashtags`, () => {
      const tags = Array.from(
        { length: KUDOS_HASHTAGS_MAX_PER_KUDOS },
        (_, i) => `${String(i).padStart(8, '0')}-1111-4111-9111-111111111111`,
      );
      expect(
        kudosCreateSchema.safeParse({ ...validBase, hashtagIds: tags }).success,
      ).toBe(true);
    });

    it('rejects 0 hashtags', () => {
      expect(
        kudosCreateSchema.safeParse({ ...validBase, hashtagIds: [] }).success,
      ).toBe(false);
    });

    it(`rejects ${KUDOS_HASHTAGS_MAX_PER_KUDOS + 1} hashtags`, () => {
      const tooMany = Array.from(
        { length: KUDOS_HASHTAGS_MAX_PER_KUDOS + 1 },
        (_, i) => `${String(i).padStart(8, '0')}-1111-4111-9111-111111111111`,
      );
      expect(
        kudosCreateSchema.safeParse({ ...validBase, hashtagIds: tooMany })
          .success,
      ).toBe(false);
    });

    it('rejects non-UUID hashtag ids', () => {
      expect(
        kudosCreateSchema.safeParse({
          ...validBase,
          hashtagIds: ['not-a-uuid'],
        }).success,
      ).toBe(false);
    });
  });

  describe('imagePaths', () => {
    it(`accepts exactly ${KUDOS_IMAGES_MAX_PER_KUDOS} image paths`, () => {
      const imgs = Array.from(
        { length: KUDOS_IMAGES_MAX_PER_KUDOS },
        (_, i) => `kudos/${i}.png`,
      );
      expect(
        kudosCreateSchema.safeParse({ ...validBase, imagePaths: imgs })
          .success,
      ).toBe(true);
    });

    it(`rejects ${KUDOS_IMAGES_MAX_PER_KUDOS + 1} image paths`, () => {
      const tooMany = Array.from(
        { length: KUDOS_IMAGES_MAX_PER_KUDOS + 1 },
        (_, i) => `kudos/${i}.png`,
      );
      expect(
        kudosCreateSchema.safeParse({ ...validBase, imagePaths: tooMany })
          .success,
      ).toBe(false);
    });
  });

  describe('anonymous cross-field refine (FR-010)', () => {
    it('accepts anonymous=true with a non-empty display name', () => {
      expect(
        kudosCreateSchema.safeParse({
          ...validBase,
          anonymous: true,
          anonymousDisplayName: 'Người ẩn danh',
        }).success,
      ).toBe(true);
    });

    it('rejects anonymous=true with null display name', () => {
      expect(
        kudosCreateSchema.safeParse({
          ...validBase,
          anonymous: true,
          anonymousDisplayName: null,
        }).success,
      ).toBe(false);
    });

    it('rejects anonymous=true with an empty-string display name', () => {
      expect(
        kudosCreateSchema.safeParse({
          ...validBase,
          anonymous: true,
          anonymousDisplayName: '',
        }).success,
      ).toBe(false);
    });

    it('accepts anonymous=false with null display name (the default)', () => {
      const result = kudosCreateSchema.safeParse({
        ...validBase,
        anonymous: false,
        anonymousDisplayName: null,
      });
      expect(result.success).toBe(true);
    });

    it(`rejects display name longer than ${ANON_DISPLAY_NAME_MAX_LENGTH} chars`, () => {
      expect(
        kudosCreateSchema.safeParse({
          ...validBase,
          anonymous: true,
          anonymousDisplayName: 'x'.repeat(ANON_DISPLAY_NAME_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
    });
  });
});

describe('paginationParamsSchema', () => {
  it('parses an opaque cursor and applies the default limit', () => {
    const result = paginationParamsSchema.safeParse({ cursor: 'abc123' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cursor).toBe('abc123');
      expect(result.data.limit).toBe(KUDOS_PAGE_SIZE_DEFAULT);
    }
  });

  it('treats missing cursor as null (first batch)', () => {
    const result = paginationParamsSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cursor).toBeNull();
      expect(result.data.limit).toBe(KUDOS_PAGE_SIZE_DEFAULT);
    }
  });

  it('coerces and validates the limit', () => {
    const result = paginationParamsSchema.safeParse({ limit: '10' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.limit).toBe(10);
    expect(paginationParamsSchema.safeParse({ limit: 0 }).success).toBe(false);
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
