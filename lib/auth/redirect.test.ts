import { describe, it, expect } from 'vitest';
import { safeNextPath } from './redirect';

describe('safeNextPath', () => {
  describe('accepts safe internal paths', () => {
    it.each([
      ['/'],
      ['/dashboard'],
      ['/dashboard/foo'],
      ['/dashboard/foo?bar=1'],
      ['/dashboard/foo?bar=1&baz=2'],
      ['/path-with-dashes'],
      ['/path_with_underscores'],
      ['/some/deep/nested/path'],
    ])('returns %s unchanged', (input) => {
      expect(safeNextPath(input)).toBe(input);
    });
  });

  describe('rejects unsafe inputs and falls back to "/"', () => {
    it.each([
      ['https://evil.example'],
      ['https://evil.example/foo'],
      ['http://localhost:3000/foo'],
      ['//evil.example'],
      ['//evil.example/foo'],
      ['\\evil'],
      ['\\\\evil'],
      ['/\\evil'],
      ['javascript:alert(1)'],
      ['data:text/html,<script>alert(1)</script>'],
      ['vbscript:msgbox(1)'],
      [''],
      ['dashboard'],
      ['./relative'],
      ['../up'],
      [' /foo'],
      ['/foo '],
      ['\t/foo'],
      [null],
      [undefined],
      [123 as unknown as string],
      [{} as unknown as string],
      [['/foo'] as unknown as string],
    ])('falls back to "/" for %s', (input) => {
      expect(safeNextPath(input)).toBe('/');
    });
  });

  it('preserves a path with query string and hash', () => {
    expect(safeNextPath('/page?x=1#section')).toBe('/page?x=1#section');
  });
});
