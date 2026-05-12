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
});
