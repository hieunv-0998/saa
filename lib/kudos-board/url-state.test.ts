import { describe, expect, it } from 'vitest';
import {
  clampPage,
  parseBoardUrlState,
  serializeBoardUrlState,
  updateBoardUrlState,
} from './url-state';

describe('parseBoardUrlState', () => {
  it('returns defaults for an empty params object', () => {
    expect(parseBoardUrlState(new URLSearchParams())).toEqual({
      hashtag: null,
      department: null,
      page: 1,
    });
  });

  it('reads hashtag, department and page from search params', () => {
    const params = new URLSearchParams('hashtag=h1&department=d1&page=4');
    expect(parseBoardUrlState(params)).toEqual({
      hashtag: 'h1',
      department: 'd1',
      page: 4,
    });
  });

  it('falls back to page=1 for invalid page values', () => {
    expect(parseBoardUrlState(new URLSearchParams('page=0')).page).toBe(1);
    expect(parseBoardUrlState(new URLSearchParams('page=abc')).page).toBe(1);
  });

  it('handles null params (no router context yet)', () => {
    expect(parseBoardUrlState(null)).toEqual({
      hashtag: null,
      department: null,
      page: 1,
    });
  });
});

describe('serializeBoardUrlState', () => {
  it('omits empty filters and page=1', () => {
    const out = serializeBoardUrlState({
      hashtag: null,
      department: null,
      page: 1,
    });
    expect(out.toString()).toBe('');
  });

  it('serialises only the populated fields', () => {
    const out = serializeBoardUrlState({
      hashtag: 'h1',
      department: null,
      page: 3,
    });
    expect(out.get('hashtag')).toBe('h1');
    expect(out.get('department')).toBeNull();
    expect(out.get('page')).toBe('3');
  });
});

describe('updateBoardUrlState', () => {
  const base = { hashtag: 'h1', department: 'd1', page: 4 };

  it('resets page to 1 when the hashtag filter changes', () => {
    expect(updateBoardUrlState(base, { hashtag: 'h2' })).toEqual({
      hashtag: 'h2',
      department: 'd1',
      page: 1,
    });
  });

  it('resets page to 1 when the department filter changes', () => {
    expect(updateBoardUrlState(base, { department: null })).toEqual({
      hashtag: 'h1',
      department: null,
      page: 1,
    });
  });

  it('preserves page when only the page itself changes', () => {
    expect(updateBoardUrlState(base, { page: 7 })).toEqual({
      ...base,
      page: 7,
    });
  });

  it('preserves the other filter when one changes', () => {
    const result = updateBoardUrlState(base, { hashtag: 'h2' });
    expect(result.department).toBe('d1');
  });

  it('respects explicit resetPage:true even without filter change', () => {
    expect(updateBoardUrlState(base, {}, { resetPage: true })).toEqual({
      ...base,
      page: 1,
    });
  });
});

describe('clampPage', () => {
  it('clamps requests above totalPages to totalPages', () => {
    expect(clampPage(99, 3)).toBe(3);
  });
  it('clamps requests below 1 to 1', () => {
    expect(clampPage(0, 3)).toBe(1);
    expect(clampPage(-5, 3)).toBe(1);
  });
  it('returns 1 when totalPages is 0', () => {
    expect(clampPage(2, 0)).toBe(1);
  });
});
