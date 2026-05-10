import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

// NavLink uses next/navigation's usePathname.
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

// LanguageSwitcher posts to a Server Action — stub it to a noop so tests
// don't hit real network or the cookie store.
vi.mock('@/lib/i18n/actions', () => ({
  setLocaleAction: vi.fn().mockResolvedValue(undefined),
}));

const ENV_KEY = 'NEXT_PUBLIC_EVENT_STARTS_AT';

async function renderPage() {
  vi.resetModules();
  const Mod = await import('./page');
  const HomePage = (Mod as unknown as { default: () => ReactElement }).default;
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <HomePage />
    </NextIntlClientProvider>,
  );
}

describe('app/page.tsx — Homepage', () => {
  const original = process.env[ENV_KEY];

  beforeEach(() => {
    process.env[ENV_KEY] = '2026-12-26T18:30:00+07:00';
  });

  afterEach(() => {
    if (original === undefined) delete process.env[ENV_KEY];
    else process.env[ENV_KEY] = original;
  });

  it('renders the SiteHeader, all main sections, and SiteFooter', async () => {
    await renderPage();

    // SiteHeader exposes a "Primary" nav landmark — uniquely identifies the
    // header without colliding with LanguageSwitcher's listbox structure.
    expect(
      screen.getByRole('navigation', { name: 'Primary' }),
    ).toBeInTheDocument();

    // Hero — countdown subtitle is the easiest unique anchor.
    expect(screen.getByText(en.homepage.hero.comingSoon)).toBeInTheDocument();

    // Awards section (C1 title is a unique localised string).
    expect(
      screen.getByRole('heading', { level: 2, name: en.homepage.awardsHeader.title }),
    ).toBeInTheDocument();

    // Awards grid produces 6 cards (one heading per award).
    const awardHeadings = screen.getAllByRole('heading', { level: 3 });
    expect(awardHeadings).toHaveLength(6);

    // Kudos promo (Sun* Kudos title).
    expect(
      screen.getByRole('heading', { level: 2, name: en.kudos.title }),
    ).toBeInTheDocument();

    // Footer landmark with the localised copyright.
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText(/Copyright .* Sun\* 2025/)).toBeInTheDocument();
  });

  it('mounts the FloatingWidget pill', async () => {
    await renderPage();
    expect(
      screen.getByRole('button', { name: en.floatingWidget.label }),
    ).toBeInTheDocument();
  });

  it('renders the keyvisual + gradient cover layers behind the content', async () => {
    const { container } = await renderPage();
    const bgWrapper = container.querySelector('div[aria-hidden="true"]');
    expect(bgWrapper).not.toBeNull();
    expect(bgWrapper?.className).toMatch(/-z-10/);
    const keyvisual = bgWrapper?.querySelector('img');
    expect(keyvisual).not.toBeNull();
  });
});
