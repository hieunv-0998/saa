import { describe, expect, it } from 'vitest';
import {
  filterCacheKey,
  parseBoardUrlState,
  serializeBoardUrlState,
  updateBoardUrlState,
} from './url-state';

describe('parseBoardUrlState', () => {
  it('returns null filters for an empty params object', () => {
    expect(parseBoardUrlState(new URLSearchParams())).toEqual({
      hashtag: null,
      department: null,
    });
  });

  it('reads hashtag + department from search params', () => {
    const params = new URLSearchParams('hashtag=h1&department=d1');
    expect(parseBoardUrlState(params)).toEqual({
      hashtag: 'h1',
      department: 'd1',
    });
  });

  it('handles null params (no router context yet)', () => {
    expect(parseBoardUrlState(null)).toEqual({
      hashtag: null,
      department: null,
    });
  });
});

describe('serializeBoardUrlState', () => {
  it('omits empty filters', () => {
    const out = serializeBoardUrlState({ hashtag: null, department: null });
    expect(out.toString()).toBe('');
  });

  it('serialises only the populated fields', () => {
    const out = serializeBoardUrlState({ hashtag: 'h1', department: null });
    expect(out.get('hashtag')).toBe('h1');
    expect(out.get('department')).toBeNull();
  });
});

describe('updateBoardUrlState', () => {
  const base = { hashtag: 'h1', department: 'd1' };

  it('overlays the patched fields on the current state', () => {
    expect(updateBoardUrlState(base, { hashtag: 'h2' })).toEqual({
      hashtag: 'h2',
      department: 'd1',
    });
    expect(updateBoardUrlState(base, { department: null })).toEqual({
      hashtag: 'h1',
      department: null,
    });
  });

  it('returns a copy when patch is empty', () => {
    expect(updateBoardUrlState(base, {})).toEqual(base);
  });
});

describe('filterCacheKey', () => {
  it('produces a stable key from the filter state', () => {
    expect(filterCacheKey({ hashtag: null, department: null })).toBe('|');
    expect(filterCacheKey({ hashtag: 'h1', department: null })).toBe('h1|');
    expect(filterCacheKey({ hashtag: 'h1', department: 'd1' })).toBe('h1|d1');
  });

  it('differs when only one filter changes (for use as a React key)', () => {
    expect(filterCacheKey({ hashtag: 'h1', department: null })).not.toBe(
      filterCacheKey({ hashtag: 'h2', department: null }),
    );
  });
});
