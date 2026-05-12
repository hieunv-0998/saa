import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  assertHashtagsExist,
  assertImagesOwnedByViewer,
  assertMentionsActive,
  assertRecipientActive,
} from './mutations';
import {
  HashtagUnknownError,
  ImageUnknownError,
  MentionUnknownError,
  RecipientUnknownError,
} from './errors';

const VIEWER_ID = '11111111-1111-4111-9111-111111111111';
const RECIPIENT_ID = '22222222-2222-4222-9222-222222222222';
const TAG_A = '33333333-3333-4333-9333-333333333333';
const TAG_B = '44444444-4444-4444-9444-444444444444';

/**
 * Minimal `supabase-js`-compatible mock for the chained query API.
 * The guards only call `.from(t).select(c).eq(c, v).maybeSingle()` and
 * `.from(t).select(c).in(c, vals)`, so the mock supports just those
 * call shapes.
 */
function mockSupabase(opts: {
  profilesResult?: { data: unknown; error: unknown } | null;
  profilesInResult?: { data: unknown; error: unknown } | null;
  hashtagsResult?: { data: unknown; error: unknown } | null;
}): import('@supabase/supabase-js').SupabaseClient {
  const chain = (table: string) => {
    if (table === 'profiles') {
      return {
        select: () => ({
          // assertRecipientActive shape: .select('id').eq('id', x).maybeSingle()
          eq: () => ({
            maybeSingle: async () =>
              opts.profilesResult ?? { data: null, error: null },
          }),
          // assertMentionsActive shape: .select('id').in('id', [...])
          in: async () =>
            opts.profilesInResult ?? { data: [], error: null },
        }),
      };
    }
    if (table === 'hashtags') {
      return {
        select: () => ({
          in: async () =>
            opts.hashtagsResult ?? { data: [], error: null },
        }),
      };
    }
    throw new Error(`mockSupabase: unexpected table "${table}"`);
  };
  return { from: chain } as unknown as import('@supabase/supabase-js').SupabaseClient;
}

describe('assertRecipientActive', () => {
  it('resolves when the recipient row exists in public.profiles', async () => {
    const supabase = mockSupabase({
      profilesResult: { data: { id: RECIPIENT_ID }, error: null },
    });
    await expect(
      assertRecipientActive(supabase, RECIPIENT_ID),
    ).resolves.toBeUndefined();
  });

  it('throws RecipientUnknownError when the row is missing (race)', async () => {
    const supabase = mockSupabase({
      profilesResult: { data: null, error: null },
    });
    await expect(
      assertRecipientActive(supabase, RECIPIENT_ID),
    ).rejects.toBeInstanceOf(RecipientUnknownError);
  });

  it('lets a genuine DB error bubble (route handler maps to 500)', async () => {
    const dbError = new Error('connection refused');
    const supabase = mockSupabase({
      profilesResult: { data: null, error: dbError },
    });
    await expect(
      assertRecipientActive(supabase, RECIPIENT_ID),
    ).rejects.toBe(dbError);
  });
});

describe('assertHashtagsExist', () => {
  it('resolves when every payload id is present in the result', async () => {
    const supabase = mockSupabase({
      hashtagsResult: {
        data: [{ id: TAG_A }, { id: TAG_B }],
        error: null,
      },
    });
    await expect(
      assertHashtagsExist(supabase, [TAG_A, TAG_B]),
    ).resolves.toBeUndefined();
  });

  it('resolves on the empty payload (no-op fast path)', async () => {
    const supabase = mockSupabase({});
    await expect(assertHashtagsExist(supabase, [])).resolves.toBeUndefined();
  });

  it('throws HashtagUnknownError when any id is missing from the result', async () => {
    const supabase = mockSupabase({
      hashtagsResult: { data: [{ id: TAG_A }], error: null },
    });
    await expect(
      assertHashtagsExist(supabase, [TAG_A, TAG_B]),
    ).rejects.toBeInstanceOf(HashtagUnknownError);
  });
});

describe('assertImagesOwnedByViewer (pure — no DB)', () => {
  it('accepts paths that start with `<viewerId>/`', () => {
    expect(() =>
      assertImagesOwnedByViewer(VIEWER_ID, [
        `${VIEWER_ID}/abc.jpg`,
        `${VIEWER_ID}/xyz.png`,
      ]),
    ).not.toThrow();
  });

  it('accepts the empty list', () => {
    expect(() => assertImagesOwnedByViewer(VIEWER_ID, [])).not.toThrow();
  });

  it('throws ImageUnknownError when a path is missing the prefix', () => {
    expect(() =>
      assertImagesOwnedByViewer(VIEWER_ID, [
        `${VIEWER_ID}/abc.jpg`,
        `other-user/xyz.png`,
      ]),
    ).toThrow(ImageUnknownError);
  });

  it('rejects an empty-string path', () => {
    expect(() => assertImagesOwnedByViewer(VIEWER_ID, [''])).toThrow(
      ImageUnknownError,
    );
  });

  it('does NOT trip on a viewer-id substring (must be full prefix)', () => {
    // If we used .includes() instead of .startsWith(), a malicious path
    // like `attacker/<VIEWER_ID>/foo.jpg` could fool the check. Confirm
    // .startsWith() rejects this.
    expect(() =>
      assertImagesOwnedByViewer(VIEWER_ID, [
        `attacker/${VIEWER_ID}/foo.jpg`,
      ]),
    ).toThrow(ImageUnknownError);
  });
});

describe('assertMentionsActive', () => {
  const M1 = '55555555-5555-4555-9555-555555555555';
  const M2 = '66666666-6666-4666-9666-666666666666';

  it('resolves immediately when the message contains no mentions (zero round-trip)', async () => {
    const supabase = mockSupabase({});
    await expect(
      assertMentionsActive(supabase, 'Cảm ơn bạn vì đã giúp!'),
    ).resolves.toBeUndefined();
  });

  it('resolves when every mention resolves in the bulk lookup', async () => {
    const supabase = mockSupabase({
      profilesInResult: {
        data: [{ id: M1 }, { id: M2 }],
        error: null,
      },
    });
    const msg = `Thanks @[A](user:${M1}) and @[B](user:${M2})!`;
    await expect(assertMentionsActive(supabase, msg)).resolves.toBeUndefined();
  });

  it('throws MentionUnknownError listing the missing ids', async () => {
    const supabase = mockSupabase({
      profilesInResult: { data: [{ id: M1 }], error: null },
    });
    const msg = `@[A](user:${M1}) and @[ghost](user:${M2})`;
    try {
      await assertMentionsActive(supabase, msg);
      throw new Error('expected throw');
    } catch (err) {
      expect(err).toBeInstanceOf(MentionUnknownError);
      // The error message should include the unknown id so server-side
      // logs make the race traceable; the client envelope is generic.
      expect((err as Error).message).toContain(M2);
      expect((err as Error).message).not.toContain(M1);
    }
  });

  it('dedupes repeated mentions (one DB row covers many tokens)', async () => {
    const supabase = mockSupabase({
      profilesInResult: { data: [{ id: M1 }], error: null },
    });
    const msg = `@[A](user:${M1}) and again @[A](user:${M1})!`;
    await expect(assertMentionsActive(supabase, msg)).resolves.toBeUndefined();
  });

  it('lets a genuine DB error bubble (route handler maps to 500)', async () => {
    const dbError = new Error('connection refused');
    const supabase = mockSupabase({
      profilesInResult: { data: null, error: dbError },
    });
    const msg = `@[A](user:${M1})`;
    await expect(assertMentionsActive(supabase, msg)).rejects.toBe(dbError);
  });
});
