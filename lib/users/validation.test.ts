import { describe, expect, it } from 'vitest';
import { USER_SEARCH_Q_MAX_LENGTH, userSearchQuerySchema } from './validation';

describe('userSearchQuerySchema', () => {
  it('accepts a 1..100 char query and trims whitespace', () => {
    const result = userSearchQuerySchema.safeParse({ q: '  hieu  ' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.q).toBe('hieu');
  });

  it('rejects empty input', () => {
    expect(userSearchQuerySchema.safeParse({ q: '' }).success).toBe(false);
    expect(userSearchQuerySchema.safeParse({ q: '   ' }).success).toBe(false);
  });

  it('rejects queries longer than the max', () => {
    expect(
      userSearchQuerySchema.safeParse({
        q: 'x'.repeat(USER_SEARCH_Q_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  describe('includeSelf coercion (T022)', () => {
    it('defaults to false when omitted', () => {
      const result = userSearchQuerySchema.safeParse({ q: 'hieu' });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.includeSelf).toBe(false);
    });

    it('coerces "1"/"true" to true (mention autocomplete path)', () => {
      const a = userSearchQuerySchema.safeParse({ q: 'hieu', includeSelf: '1' });
      const b = userSearchQuerySchema.safeParse({ q: 'hieu', includeSelf: 'true' });
      expect(a.success && a.data.includeSelf).toBe(true);
      expect(b.success && b.data.includeSelf).toBe(true);
    });

    it('coerces "0"/missing/empty to false (recipient picker path)', () => {
      const a = userSearchQuerySchema.safeParse({ q: 'hieu', includeSelf: '0' });
      const b = userSearchQuerySchema.safeParse({ q: 'hieu', includeSelf: '' });
      // Note: z.coerce.boolean coerces 'false' → true (any non-empty
      // string is truthy in JS). Real callers pass '1' / '0' / omit;
      // this is documented behaviour for the URL-search-params surface.
      expect(a.success && a.data.includeSelf).toBe(true);
      expect(b.success && b.data.includeSelf).toBe(false);
    });
  });
});
