import { describe, expect, it } from 'vitest';
import { formatKudosTimestamp, formatTickerTimestamp } from './format';

describe('formatKudosTimestamp', () => {
  it('formats a Date to HH:mm - MM/DD/YYYY with zero-padding', () => {
    const date = new Date(2025, 9, 30, 10, 0); // Month is 0-indexed; 9 = October
    expect(formatKudosTimestamp(date)).toBe('10:00 - 10/30/2025');
  });

  it('accepts an ISO string', () => {
    expect(formatKudosTimestamp('2025-01-05T08:09:00')).toBe(
      '08:09 - 01/05/2025',
    );
  });

  it('returns empty string for invalid input', () => {
    expect(formatKudosTimestamp('not a date')).toBe('');
  });
});

describe('formatTickerTimestamp', () => {
  it('formats hours as 12-hour clock with AM/PM and zero-padded minutes', () => {
    expect(formatTickerTimestamp(new Date(2025, 0, 1, 20, 30))).toBe('08:30PM');
    expect(formatTickerTimestamp(new Date(2025, 0, 1, 8, 5))).toBe('08:05AM');
  });

  it('treats midnight as 12 AM and noon as 12 PM', () => {
    expect(formatTickerTimestamp(new Date(2025, 0, 1, 0, 0))).toBe('12:00AM');
    expect(formatTickerTimestamp(new Date(2025, 0, 1, 12, 0))).toBe('12:00PM');
  });

  it('returns empty string for invalid input', () => {
    expect(formatTickerTimestamp('nope')).toBe('');
  });
});
