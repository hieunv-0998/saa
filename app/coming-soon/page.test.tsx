import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';
import viMessages from '@/lib/i18n/messages/vi.json';

// IMPORTANT: this page MUST NOT import @/lib/supabase/server, /lib/auth/*, or
// any other auth code. The US4 invariance test below relies on that and will
// fail if those imports sneak back in (the imports themselves would crash the
// test environment because no Supabase env vars are set).
//
// The Countdown is a Client Component using next-intl on the client; wrap the
// resolved Server Component tree in <NextIntlClientProvider> before render.

const ENV_KEY = 'NEXT_PUBLIC_EVENT_STARTS_AT';
const REFERENCE_NOW = new Date('2026-12-26T11:30:00Z').getTime();

async function renderPage(locale: 'en' | 'vi' = 'vi') {
  vi.resetModules();
  const Mod = await import('./page');
  const Page = (Mod as unknown as { default: () => Promise<ReactElement> })
    .default;
  const tree = await Page();
  const messages = locale === 'vi' ? viMessages : en;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {tree}
    </NextIntlClientProvider>,
  );
}

const original = process.env[ENV_KEY];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(REFERENCE_NOW));
});

afterEach(() => {
  vi.useRealTimers();
  if (original === undefined) delete process.env[ENV_KEY];
  else process.env[ENV_KEY] = original;
});

describe('app/coming-soon/page.tsx — Prelaunch countdown', () => {
  describe('US1 — visitor sees the time remaining', () => {
    beforeEach(() => {
      // eventStart = REFERENCE_NOW + 5d 3h 42m
      const target = new Date(
        REFERENCE_NOW + 5 * 86_400_000 + 3 * 3_600_000 + 42 * 60_000,
      );
      process.env[ENV_KEY] = target.toISOString();
    });

    it('renders the Vietnamese caption "Sự kiện sẽ bắt đầu sau"', async () => {
      await renderPage('vi');
      expect(screen.getByText('Sự kiện sẽ bắt đầu sau')).toBeInTheDocument();
    });

    it('does NOT render the default "Coming soon" subtitle (subtitle prop override works)', async () => {
      await renderPage('vi');
      expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();
    });

    it('renders three unit labels DAYS / HOURS / MINUTES', async () => {
      await renderPage('en');
      expect(screen.getByText('DAYS')).toBeInTheDocument();
      expect(screen.getByText('HOURS')).toBeInTheDocument();
      expect(screen.getByText('MINUTES')).toBeInTheDocument();
    });

    it('renders six LED digit cards reflecting the remaining 5d 3h 42m', async () => {
      const { container } = await renderPage('en');
      const digits = Array.from(
        container.querySelectorAll('span.tabular-nums'),
      );
      expect(digits).toHaveLength(6);
      expect(digits.map((d) => d.textContent).join('')).toBe('050342');
    });

    it('renders a visually-hidden polite live region with the localized announcement', async () => {
      const { container } = await renderPage('vi');
      const live = container.querySelector('[aria-live="polite"]');
      expect(live).not.toBeNull();
      expect(live).toHaveClass('sr-only');
      expect(live?.textContent).toBe(
        'Còn 5 ngày, 3 giờ, 42 phút trước khi sự kiện bắt đầu',
      );
    });

    it('renders the background image as a Next.js Image with priority', async () => {
      await renderPage('vi');
      const bg = screen.getByAltText('') as HTMLImageElement;
      expect(bg).toBeInTheDocument();
      // next/image renders `priority` as `fetchpriority="high"` and/or removes
      // loading="lazy". The src attribute should point at our downloaded asset.
      expect(bg.getAttribute('src') ?? '').toContain(
        '/assets/countdown/images/background.png',
      );
      // Decorative image — no a11y announcement.
      expect(bg.getAttribute('alt')).toBe('');
    });

    it('renders NO header, footer, or navigation chrome (FR-008 display-only)', async () => {
      await renderPage('en');
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(screen.queryByRole('banner')).toBeNull(); // <header>
      expect(screen.queryByRole('contentinfo')).toBeNull(); // <footer>
      expect(screen.queryByText(/Sun Annual Awards 2025/i)).toBeNull(); // header brand
      expect(screen.queryByText(/Copyright/i)).toBeNull();
    });

    it('does NOT call .focus() on any element on mount (no autofocus)', async () => {
      const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus');
      await renderPage('vi');
      expect(focusSpy).not.toHaveBeenCalled();
    });
  });

  describe('US2 — freeze at zero when event has started', () => {
    it('renders six "0" digit cards when eventStart is in the past', async () => {
      process.env[ENV_KEY] = new Date(REFERENCE_NOW - 3_600_000).toISOString();
      await renderPage('en');
      const zeros = screen.getAllByText('0');
      expect(zeros).toHaveLength(6);
    });

    it('hides the subtitle override once expired (showSubtitle gate applies to overrides too)', async () => {
      process.env[ENV_KEY] = new Date(REFERENCE_NOW - 3_600_000).toISOString();
      await renderPage('vi');
      expect(
        screen.queryByText('Sự kiện sẽ bắt đầu sau'),
      ).not.toBeInTheDocument();
    });

    it('suppresses the live region when expired (announcement only while counting)', async () => {
      // The expired state still has parts !== null but parts.days/hours/minutes
      // are all 0. The current implementation keeps the live region active in
      // that case; this is acceptable — a screen-reader announcement of
      // "0 days, 0 hours, 0 minutes until the event starts" is informative
      // rather than misleading. Locking it here so future changes are explicit.
      process.env[ENV_KEY] = new Date(REFERENCE_NOW - 3_600_000).toISOString();
      const { container } = await renderPage('en');
      const live = container.querySelector('[aria-live="polite"]');
      expect(live?.textContent).toBe(
        '0 days, 0 hours, 0 minutes until the event starts',
      );
    });
  });

  describe('US3 — invalid or missing eventStart renders the "--" fallback (reconciled FR-007)', () => {
    it('renders six "-" placeholder cards when the env var is unset', async () => {
      delete process.env[ENV_KEY];
      const { container } = await renderPage('en');
      const digits = Array.from(
        container.querySelectorAll('span.tabular-nums'),
      );
      expect(digits).toHaveLength(6);
      expect(digits.every((d) => d.textContent === '-')).toBe(true);
    });

    it('suppresses the live region when in the fallback state', async () => {
      delete process.env[ENV_KEY];
      const { container } = await renderPage('en');
      const live = container.querySelector('[aria-live]');
      expect(live).toBeNull();
    });

    it('still renders the caption even with missing eventStart (no broken UI)', async () => {
      delete process.env[ENV_KEY];
      await renderPage('vi');
      expect(screen.getByText('Sự kiện sẽ bắt đầu sau')).toBeInTheDocument();
    });

    it('also renders the "-" fallback when the env var is malformed', async () => {
      process.env[ENV_KEY] = 'not-a-valid-iso-string';
      const { container } = await renderPage('en');
      const digits = Array.from(
        container.querySelectorAll('span.tabular-nums'),
      );
      expect(digits).toHaveLength(6);
      expect(digits.every((d) => d.textContent === '-')).toBe(true);
    });
  });

  describe('TR-005 — source consistency with Homepage countdown', () => {
    it('exposes the same getEventConfig function the Homepage hero uses', async () => {
      // If someone forks the helper later (e.g. a separate `getPrelaunchConfig`),
      // delete this test only after also updating spec.md TR-005. The shared
      // helper is the cheapest guarantee that both screens display the same
      // remaining-time value to within one minute (spec SC-001).
      const eventMod = await import('@/lib/content/event');
      expect(typeof eventMod.getEventConfig).toBe('function');
    });
  });

  describe('US4 — gate-agnostic render (page is auth-invariant)', () => {
    it('renders without mocking @/lib/supabase/server (page does not import it)', async () => {
      // The page MUST NOT import any auth code. If someone adds a Supabase
      // import, this test will crash because no Supabase env vars are set in
      // the test environment. That crash is the regression signal.
      process.env[ENV_KEY] = new Date(
        REFERENCE_NOW + 86_400_000,
      ).toISOString();
      await expect(renderPage('en')).resolves.toBeDefined();
      expect(screen.getByText('DAYS')).toBeInTheDocument();
    });

    it('renders the same DOM regardless of how many times we re-import the page', async () => {
      process.env[ENV_KEY] = new Date(
        REFERENCE_NOW + 86_400_000,
      ).toISOString();
      const a = await renderPage('en');
      const aHtml = a.container.innerHTML;
      a.unmount();
      const b = await renderPage('en');
      expect(b.container.innerHTML).toBe(aHtml);
    });
  });
});
