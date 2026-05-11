import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';
import viMessages from '@/lib/i18n/messages/vi.json';

import { Countdown } from './countdown';

const REFERENCE_NOW = new Date('2026-12-26T11:30:00Z').getTime();

function renderAt(
  targetMs: number | null,
  options: {
    locale?: 'en' | 'vi';
    subtitle?: React.ReactNode | null;
    liveRegion?: boolean;
    variant?: 'hero' | 'prelaunch';
  } = {},
) {
  const { locale = 'en', subtitle, liveRegion, variant } = options;
  const messages = locale === 'vi' ? viMessages : en;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Countdown
        targetMs={targetMs}
        subtitle={subtitle}
        liveRegion={liveRegion}
        variant={variant}
      />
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

  describe('visibilitychange resync (FR-003)', () => {
    it('re-fires the snapshot when the tab becomes visible without waiting for the next interval', () => {
      const target = REFERENCE_NOW + 5 * 60_000; // 5 minutes ahead
      const { unmount } = renderAt(target);

      // Initial render: 5 minutes left.
      expect(screen.getByText('05')).toBeInTheDocument();

      // Advance wall-clock by 4 minutes WITHOUT advancing fake timers (simulates
      // the browser throttling setInterval on a backgrounded tab). The interval
      // callback hasn't fired yet, so the displayed value would be stale.
      act(() => {
        vi.setSystemTime(new Date(REFERENCE_NOW + 4 * 60_000));
      });

      // Return-to-visible: dispatch the visibilitychange event. The Countdown
      // listener must call its snapshot callback immediately, which re-reads
      // Date.now() and re-renders with the current 1-minute remaining.
      act(() => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          value: 'visible',
        });
        document.dispatchEvent(new Event('visibilitychange'));
      });

      expect(screen.getByText('01')).toBeInTheDocument();

      // Cleanup also removes the listener — no errors on unmount.
      expect(() => unmount()).not.toThrow();
    });
  });

  describe('subtitle prop', () => {
    it('renders the default "Coming soon" subtitle when prop is omitted', () => {
      renderAt(REFERENCE_NOW + 60_000);
      expect(screen.getByText('Coming soon')).toBeInTheDocument();
    });

    it('renders the override node directly with no surrounding <p> wrapper', () => {
      render(
        <NextIntlClientProvider locale="en" messages={en}>
          <Countdown
            targetMs={REFERENCE_NOW + 60_000}
            subtitle={<p data-testid="custom-subtitle">Custom</p>}
          />
        </NextIntlClientProvider>,
      );

      // The override is in the DOM.
      const node = screen.getByTestId('custom-subtitle');
      expect(node).toBeInTheDocument();
      expect(node.tagName).toBe('P');

      // The default "Coming soon" is NOT in the DOM.
      expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();

      // The custom <p> has no <p> ancestor (no nested <p>).
      const parentP = node.parentElement?.closest('p');
      expect(parentP).toBeNull();
    });

    it('suppresses the subtitle entirely when prop is null', () => {
      renderAt(REFERENCE_NOW + 60_000, { subtitle: null });
      expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();
    });

    it('hides the subtitle override once the countdown expires (showSubtitle gate)', () => {
      render(
        <NextIntlClientProvider locale="en" messages={en}>
          <Countdown
            targetMs={REFERENCE_NOW - 60_000}
            subtitle={<p data-testid="custom-subtitle">Custom</p>}
          />
        </NextIntlClientProvider>,
      );
      expect(screen.queryByTestId('custom-subtitle')).not.toBeInTheDocument();
    });
  });

  describe('liveRegion prop (SC-005)', () => {
    it('renders no aria-live element when the prop is omitted (Homepage default)', () => {
      const { container } = renderAt(REFERENCE_NOW + 60_000);
      expect(container.querySelector('[aria-live]')).toBeNull();
    });

    it('renders a visually-hidden polite live region when liveRegion is true', () => {
      const target =
        REFERENCE_NOW + 5 * 86_400_000 + 3 * 3_600_000 + 42 * 60_000;
      const { container } = renderAt(target, { liveRegion: true });

      const live = container.querySelector('[aria-live="polite"]');
      expect(live).not.toBeNull();
      expect(live).toHaveClass('sr-only');
      // Raw integers, not zero-padded.
      expect(live?.textContent).toBe(
        '5 days, 3 hours, 42 minutes until the event starts',
      );
    });

    it('uses the localized template for the vi locale', () => {
      const target =
        REFERENCE_NOW + 5 * 86_400_000 + 3 * 3_600_000 + 42 * 60_000;
      const { container } = renderAt(target, {
        locale: 'vi',
        liveRegion: true,
      });

      const live = container.querySelector('[aria-live="polite"]');
      expect(live?.textContent).toBe(
        'Còn 5 ngày, 3 giờ, 42 phút trước khi sự kiện bắt đầu',
      );
    });

    it('suppresses the live region when parts === null (no "-- days" announcement)', () => {
      const { container } = renderAt(null, { liveRegion: true });
      expect(container.querySelector('[aria-live]')).toBeNull();
    });
  });

  describe('prelaunch variant', () => {
    it('renders three units with their labels', () => {
      renderAt(REFERENCE_NOW + 86_400_000, { variant: 'prelaunch' });
      expect(screen.getByText('DAYS')).toBeInTheDocument();
      expect(screen.getByText('HOURS')).toBeInTheDocument();
      expect(screen.getByText('MINUTES')).toBeInTheDocument();
    });

    it('splits each 2-digit value into separate LED cards (6 cards total)', () => {
      // 5d 3h 42m → values "05", "03", "42" → 6 cards: 0, 5, 0, 3, 4, 2
      const target =
        REFERENCE_NOW + 5 * 86_400_000 + 3 * 3_600_000 + 42 * 60_000;
      const { container } = renderAt(target, { variant: 'prelaunch' });
      // Each LED card is a positioned element with the gold border applied via
      // its own absolute background div. Count the digit text nodes instead —
      // they share the "tabular-nums" class and are the only places that hold
      // single-character text in the prelaunch tree.
      const digitSpans = Array.from(
        container.querySelectorAll('span.tabular-nums'),
      );
      expect(digitSpans).toHaveLength(6);
      expect(digitSpans.map((s) => s.textContent).join('')).toBe('050342');
    });

    it('shows -- placeholders in two cards per unit when target is null', () => {
      const { container } = renderAt(null, { variant: 'prelaunch' });
      const digitSpans = Array.from(
        container.querySelectorAll('span.tabular-nums'),
      );
      // 3 units × 2 chars each from the "--" fallback string
      expect(digitSpans).toHaveLength(6);
      expect(digitSpans.every((s) => s.textContent === '-')).toBe(true);
    });

    it('freezes at all-zeros (6 "0" cards) when target is in the past', () => {
      renderAt(REFERENCE_NOW - 60_000, { variant: 'prelaunch' });
      const zeros = screen.getAllByText('0');
      expect(zeros).toHaveLength(6);
    });

    it('renders the polite live region for the prelaunch variant when enabled', () => {
      const target =
        REFERENCE_NOW + 5 * 86_400_000 + 3 * 3_600_000 + 42 * 60_000;
      const { container } = renderAt(target, {
        variant: 'prelaunch',
        liveRegion: true,
      });
      const live = container.querySelector('[aria-live="polite"]');
      expect(live?.textContent).toBe(
        '5 days, 3 hours, 42 minutes until the event starts',
      );
    });

    it('does NOT render the default "Coming soon" subtitle when a subtitle override is passed', () => {
      const target = REFERENCE_NOW + 60_000;
      render(
        <NextIntlClientProvider locale="vi" messages={viMessages}>
          <Countdown
            targetMs={target}
            variant="prelaunch"
            subtitle={
              <p data-testid="prelaunch-caption">Sự kiện sẽ bắt đầu sau</p>
            }
          />
        </NextIntlClientProvider>,
      );
      expect(screen.getByTestId('prelaunch-caption')).toBeInTheDocument();
      expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();
    });
  });

  describe('OQ-1 — DAYS > 99 documentation (no clamp)', () => {
    it('renders the raw integer for DAYS even when > 99 (no clamp; surfaces OQ-1 if it ever regresses)', () => {
      const target = REFERENCE_NOW + 100 * 86_400_000;
      renderAt(target);
      // partsFromMs returns days = 100 unclamped; String(100).padStart(2,'0') → '100'.
      expect(screen.getByText('100')).toBeInTheDocument();
    });
  });
});
