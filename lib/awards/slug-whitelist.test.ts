import { describe, it, expect } from 'vitest';
import { AWARDS } from '@/lib/content/awards';
import { KNOWN_AWARD_SLUGS, isKnownSlug } from './slug-whitelist';

describe('KNOWN_AWARD_SLUGS', () => {
  it('exposes one entry per Award in displayOrder', () => {
    expect(KNOWN_AWARD_SLUGS).toHaveLength(AWARDS.length);
    expect(KNOWN_AWARD_SLUGS).toEqual(
      [...AWARDS]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((a) => a.slug),
    );
  });
});

describe('isKnownSlug', () => {
  it.each(['top-talent', 'top-project', 'top-project-leader', 'best-manager', 'signature-creator-2025', 'mvp'])(
    'returns true for the known slug %s',
    (slug) => {
      expect(isKnownSlug(slug)).toBe(true);
    },
  );

  it('returns false for an unknown slug', () => {
    expect(isKnownSlug('nonexistent-slug')).toBe(false);
  });

  it('returns false for an empty string', () => {
    expect(isKnownSlug('')).toBe(false);
  });

  it('returns false on case mismatch', () => {
    expect(isKnownSlug('Top-Talent')).toBe(false);
    expect(isKnownSlug('MVP')).toBe(false);
  });

  it('returns false for null/undefined-cast input', () => {
    expect(isKnownSlug(null as unknown as string)).toBe(false);
    expect(isKnownSlug(undefined as unknown as string)).toBe(false);
  });
});
