import { describe, expect, it } from 'vitest';
import { kudosKeys, usersKeys } from './query-keys';

describe('kudosKeys', () => {
  it('normalises missing filter fields to null', () => {
    expect(kudosKeys.list(undefined, 1, 20)).toEqual([
      'kudos',
      'list',
      { hashtagId: null, departmentId: null },
      1,
      20,
    ]);
    expect(kudosKeys.list({ hashtagId: 'abc' }, 2, 10)).toEqual([
      'kudos',
      'list',
      { hashtagId: 'abc', departmentId: null },
      2,
      10,
    ]);
  });

  it('keys for highlight + spotlight share normalisation', () => {
    expect(kudosKeys.highlight({ departmentId: 'eng' })).toEqual([
      'kudos',
      'highlight',
      { hashtagId: null, departmentId: 'eng' },
    ]);
    expect(kudosKeys.spotlight(undefined)).toEqual([
      'kudos',
      'spotlight',
      { hashtagId: null, departmentId: null },
    ]);
  });

  it('parent key matches every nested key (invalidation contract)', () => {
    expect(kudosKeys.all()).toEqual(['kudos']);
    expect(kudosKeys.activity()[0]).toBe('kudos');
    expect(kudosKeys.myStats()[0]).toBe('kudos');
  });
});

describe('usersKeys', () => {
  it('lowercases and trims search input for cache key stability', () => {
    expect(usersKeys.search('  Hieu  ')).toEqual(['users', 'search', 'hieu']);
  });

  it('builds per-user spotlight-detail keys', () => {
    expect(usersKeys.spotlightDetail('abc-123')).toEqual([
      'users',
      'abc-123',
      'spotlight-detail',
    ]);
  });
});
