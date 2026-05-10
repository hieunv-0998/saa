import { describe, it, expect } from 'vitest';
import { isActive, stripPathOnly } from './active-link';

describe('lib/navigation/active-link.ts', () => {
  describe('stripPathOnly', () => {
    it.each([
      ['/', '/'],
      ['', '/'],
      ['/awards-information', '/awards-information'],
      ['/awards-information#top-talent', '/awards-information'],
      ['/awards-information?utm=1', '/awards-information'],
      ['/awards-information?utm=1#top-talent', '/awards-information'],
      ['/sun-kudos/details#anchor', '/sun-kudos/details'],
    ])('strips query/hash from %s → %s', (input, expected) => {
      expect(stripPathOnly(input)).toBe(expected);
    });
  });

  describe('isActive', () => {
    it('matches "/" only when current path is exactly "/"', () => {
      expect(isActive('/', '/')).toBe(true);
      expect(isActive('/awards-information', '/')).toBe(false);
      expect(isActive('/sun-kudos', '/')).toBe(false);
    });

    it('matches the exact navHref path', () => {
      expect(isActive('/awards-information', '/awards-information')).toBe(true);
      expect(isActive('/sun-kudos', '/sun-kudos')).toBe(true);
    });

    it('matches a child path under navHref (path-prefix rule)', () => {
      expect(isActive('/awards-information/details', '/awards-information')).toBe(true);
      expect(isActive('/sun-kudos/foo/bar', '/sun-kudos')).toBe(true);
    });

    it('does NOT match a sibling that merely starts with the same prefix', () => {
      // /awards is not a child of /awards-information.
      expect(isActive('/awards', '/awards-information')).toBe(false);
      // /sun-kudos-archive is not a child of /sun-kudos.
      expect(isActive('/sun-kudos-archive', '/sun-kudos')).toBe(false);
    });

    it('ignores query string and hash on the current path', () => {
      expect(
        isActive('/awards-information?utm=1', '/awards-information'),
      ).toBe(true);
      expect(
        isActive('/awards-information#top-talent', '/awards-information'),
      ).toBe(true);
      expect(
        isActive('/awards-information/details?x=1#y', '/awards-information'),
      ).toBe(true);
    });

    it('ignores query string and hash on the navHref', () => {
      expect(isActive('/awards-information', '/awards-information#anchor')).toBe(
        true,
      );
    });
  });
});
