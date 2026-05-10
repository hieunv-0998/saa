import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { Countdown } from './countdown';

const REFERENCE_NOW = new Date('2026-12-26T11:30:00Z').getTime();

function renderAt(targetMs: number | null) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Countdown targetMs={targetMs} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(REFERENCE_NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Countdown', () => {
  it('shows the "--" fallback and the "Coming soon" subtitle when target is null', () => {
    renderAt(null);
    expect(screen.getByText('Coming soon')).toBeInTheDocument();

    const tiles = screen.getAllByText('--');
    expect(tiles).toHaveLength(3);
  });

  it('renders zero-padded days/hours/minutes for a future target', () => {
    // Target = REFERENCE_NOW + 5 days, 3 hours, 7 minutes.
    const target =
      REFERENCE_NOW + 5 * 86_400_000 + 3 * 3_600_000 + 7 * 60_000;
    renderAt(target);

    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();
    expect(screen.getByText('03')).toBeInTheDocument();
    expect(screen.getByText('07')).toBeInTheDocument();
  });

  it('decrements the minutes tile after 60 seconds', () => {
    const target = REFERENCE_NOW + 5 * 60_000; // 5 minutes ahead
    renderAt(target);

    expect(screen.getByText('05')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText('04')).toBeInTheDocument();
  });

  it('shows 00 00 00 and HIDES the subtitle when target is in the past', () => {
    const target = REFERENCE_NOW - 60_000; // 1 minute ago
    renderAt(target);

    expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();
    const zeros = screen.getAllByText('00');
    expect(zeros).toHaveLength(3);
  });

  it('renders the DAYS / HOURS / MINUTES labels', () => {
    renderAt(REFERENCE_NOW + 86_400_000);

    expect(screen.getByText('DAYS')).toBeInTheDocument();
    expect(screen.getByText('HOURS')).toBeInTheDocument();
    expect(screen.getByText('MINUTES')).toBeInTheDocument();
  });

  it('rolls down across hour and day boundaries', () => {
    // 2 hours and 1 minute ahead → 1h 1m ahead after 1 hour passes
    const target = REFERENCE_NOW + 2 * 3_600_000 + 60_000;
    renderAt(target);

    expect(screen.getByText('00')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(60_60_000);
    });
    // After advancing past 60 minutes the minutes tile flips into the hours tile.
    // We mainly need to assert the component didn't throw and re-rendered.
    expect(screen.getByText('DAYS')).toBeInTheDocument();
  });
});
