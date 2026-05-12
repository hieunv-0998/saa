import { describe, expect, it } from 'vitest';
import { extractMentionUserIds } from './mention-tokens';

const U1 = '11111111-1111-4111-9111-111111111111';
const U2 = '22222222-2222-4222-9222-222222222222';
const U3 = '33333333-3333-4333-9333-333333333333';

describe('extractMentionUserIds', () => {
  it('returns an empty array for plain-text messages without mentions', () => {
    expect(extractMentionUserIds('Cảm ơn bạn vì đã giúp đỡ!')).toEqual([]);
  });

  it('returns an empty array for the empty string', () => {
    expect(extractMentionUserIds('')).toEqual([]);
  });

  it('extracts a single mention from a one-mention message', () => {
    const msg = `Cảm ơn @[Đỗ Hoàng Hiệp](user:${U1})!`;
    expect(extractMentionUserIds(msg)).toEqual([U1]);
  });

  it('extracts multiple distinct mentions and preserves first-occurrence order', () => {
    const msg = `@[A](user:${U2}) và @[B](user:${U1}) đều giúp.`;
    expect(extractMentionUserIds(msg)).toEqual([U2, U1]);
  });

  it('dedupes repeated mentions of the same user (downstream bulk-lookup minimisation)', () => {
    const msg = `@[A](user:${U1}) và lại @[A](user:${U1})!`;
    expect(extractMentionUserIds(msg)).toEqual([U1]);
  });

  it('handles three users on a multi-line message', () => {
    const msg = `Line 1 @[A](user:${U1}).
Line 2 @[B](user:${U2}).
Line 3 @[C](user:${U3}) and @[A](user:${U1}) again.`;
    expect(extractMentionUserIds(msg)).toEqual([U1, U2, U3]);
  });

  it('ignores tokens with a malformed UUID', () => {
    // The regex requires the canonical 8-4-4-4-12 hex shape so a
    // legacy `mock-user-7` literal would NOT be picked up. This guards
    // against forged mentions slipping past the bulk-lookup guard
    // because the lookup would then return zero matches for a value
    // that never had a UUID shape to begin with.
    expect(extractMentionUserIds('@[A](user:not-a-uuid)')).toEqual([]);
    expect(extractMentionUserIds('@[A](user:mock-roster-user-7)')).toEqual([]);
  });

  it('ignores partially-formed tokens', () => {
    expect(extractMentionUserIds('@[A]')).toEqual([]);
    expect(extractMentionUserIds(`@[A](user:`)).toEqual([]);
    expect(extractMentionUserIds(`@(user:${U1})`)).toEqual([]);
    expect(extractMentionUserIds(`[A](user:${U1})`)).toEqual([]); // no leading @
  });

  it('does not eat into the URI when the display name contains parens or @', () => {
    // The display segment is bounded by `]`, so parens / @ inside the
    // name are safe. Verify nothing weird happens with realistic names
    // containing diacritics.
    const msg = `@[Đặng (Đại) An](user:${U1}) thank you!`;
    expect(extractMentionUserIds(msg)).toEqual([U1]);
  });

  it('is case-insensitive on the UUID hex portion', () => {
    // RFC 4122 allows uppercase. Our outputs use lowercase, so
    // normalise on extraction so downstream Set comparisons work.
    const upperU1 = U1.toUpperCase();
    const msg = `@[A](user:${upperU1})`;
    expect(extractMentionUserIds(msg)).toEqual([U1.toLowerCase()]);
  });

  it('is independent across calls (no RegExp `lastIndex` leakage)', () => {
    // Sanity-check the `new RegExp(...)` clone — if the module-scope
    // `g`-flagged regex was reused directly, lastIndex would persist
    // across calls and yield wrong results on the second invocation.
    const msg = `@[A](user:${U1})`;
    expect(extractMentionUserIds(msg)).toEqual([U1]);
    expect(extractMentionUserIds(msg)).toEqual([U1]);
    expect(extractMentionUserIds(msg)).toEqual([U1]);
  });
});
