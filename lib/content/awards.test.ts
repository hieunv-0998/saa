import { describe, it, expect } from 'vitest';
import { AWARDS } from './awards';

describe('lib/content/awards.ts', () => {
  it('exposes exactly 6 award categories', () => {
    expect(AWARDS).toHaveLength(6);
  });

  it('matches the plan Q6 default slugs in DOM order', () => {
    expect(AWARDS.map((a) => a.slug)).toEqual([
      'top-talent',
      'top-project',
      'top-project-leader',
      'best-manager',
      'signature-creator-2025',
      'mvp',
    ]);
  });

  it('uses unique ids', () => {
    const ids = AWARDS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('points thumbnails + name overlays under public/assets/homepage/awards/', () => {
    for (const award of AWARDS) {
      expect(award.thumbnailSrc).toMatch(
        /^\/assets\/homepage\/awards\/.+-thumb\.png$/,
      );
      expect(award.nameOverlaySrc).toMatch(
        /^\/assets\/homepage\/awards\/.+-name\.png$/,
      );
    }
  });

  it('asset paths embed the slug', () => {
    for (const award of AWARDS) {
      expect(award.thumbnailSrc).toContain(`/${award.slug}-thumb.png`);
      expect(award.nameOverlaySrc).toContain(`/${award.slug}-name.png`);
    }
  });

  it('declares positive intrinsic dimensions for every overlay', () => {
    for (const award of AWARDS) {
      expect(award.nameOverlayWidth).toBeGreaterThan(0);
      expect(award.nameOverlayHeight).toBeGreaterThan(0);
    }
  });

  it('every id matches the expected awards.<id> i18n namespace shape', () => {
    const expectedIds: ReadonlySet<typeof AWARDS[number]['id']> = new Set([
      'topTalent',
      'topProject',
      'topProjectLeader',
      'bestManager',
      'signatureCreator',
      'mvp',
    ]);
    for (const award of AWARDS) {
      expect(expectedIds.has(award.id)).toBe(true);
    }
  });
});
