import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

// Supabase server client — stub `auth.getUser()` so the Server Component's
// auth-aware fetch path is testable. Default = unauthenticated; per-test
// override below for the authenticated render scenario.
const getUserMock = vi.fn();
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: getUserMock },
    from: vi.fn(),
  })),
}));

// Profile + notifications repositories — return safe defaults; real
// behaviour is covered by their own tests.
vi.mock('@/lib/auth/profile', () => ({
  getProfileRole: vi.fn(async () => 'regular'),
}));
vi.mock('@/lib/notifications/repository', () => ({
  getUnreadCount: vi.fn(async () => 0),
}));

const ENV_KEY = 'NEXT_PUBLIC_EVENT_STARTS_AT';

async function renderPage() {
  vi.resetModules();
  const Mod = await import('./page');
  const HomePage = (Mod as unknown as { default: () => Promise<ReactElement> })
    .default;
  // The page is an async Server Component — invoke + await to get the JSX
  // tree, then hand it to RTL's render().
  const tree = await HomePage();
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      {tree}
    </NextIntlClientProvider>,
  );
}

describe('app/page.tsx — Homepage', () => {
  const original = process.env[ENV_KEY];

  beforeEach(() => {
    process.env[ENV_KEY] = '2026-12-26T18:30:00+07:00';
    getUserMock.mockReset();
    getUserMock.mockResolvedValue({ data: { user: null } });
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

  it('hides bell + account icon for unauthenticated visitors (FR-010)', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    await renderPage();

    expect(
      screen.queryByRole('button', { name: en.header.bell.label }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: en.header.account.label }),
    ).toBeNull();
  });

  it('renders bell + account icon for authenticated visitors', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } });
    await renderPage();

    expect(
      screen.getByRole('button', { name: en.header.bell.label }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: en.header.account.label }),
    ).toBeInTheDocument();
  });

  it('renders Admin Dashboard menu entry only for admin role', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'admin-1' } } });
    const { getProfileRole } = await import('@/lib/auth/profile');
    (getProfileRole as ReturnType<typeof vi.fn>).mockResolvedValueOnce('admin');

    await renderPage();
    // Admin Dashboard appears inside the AccountMenu popover; need to
    // open it first.
    await userEvent.click(
      screen.getByRole('button', { name: en.header.account.label }),
    );
    expect(
      screen.getByRole('menuitem', { name: en.header.account.adminDashboard }),
    ).toBeInTheDocument();
  });
});
