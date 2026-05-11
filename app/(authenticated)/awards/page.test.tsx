import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

// Mirrors app/page.test.tsx setup — Server Component render under jsdom
// requires mocking Supabase, navigation, profile, and notifications.
vi.mock('next/navigation', () => ({
  usePathname: () => '/awards',
}));

vi.mock('@/lib/i18n/actions', () => ({
  setLocaleAction: vi.fn().mockResolvedValue(undefined),
}));

const getUserMock = vi.fn();
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: getUserMock },
    from: vi.fn(),
  })),
}));

vi.mock('@/lib/auth/profile', () => ({
  getProfileRole: vi.fn(async () => 'regular'),
}));

vi.mock('@/lib/notifications/repository', () => ({
  getUnreadCount: vi.fn(async () => 0),
}));

// IntersectionObserver isn't in jsdom; stub it so AwardsCatalogue mounts.
class StubIO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}

beforeEach(() => {
  (window as unknown as { IntersectionObserver: typeof IntersectionObserver }).IntersectionObserver =
    StubIO as unknown as typeof IntersectionObserver;
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: false, media: q, onchange: null,
    addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function renderPage() {
  vi.resetModules();
  const Mod = await import('./page');
  const Page = (Mod as unknown as { default: () => Promise<ReactElement> }).default;
  const tree = await Page();
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      {tree}
    </NextIntlClientProvider>,
  );
}

describe('AwardsInformationPage (/awards)', () => {
  it('renders the hero title from the awardsInformation namespace', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    await renderPage();
    expect(
      screen.getByRole('heading', { level: 1, name: en.awardsInformation.titleMain }),
    ).toBeInTheDocument();
  });

  it('renders all six award headings in displayOrder', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    await renderPage();
    // Filter to award headings only; the Kudos promo also has an h2 (kudos-heading)
    const KNOWN_SLUGS = new Set([
      'top-talent',
      'top-project',
      'top-project-leader',
      'best-manager',
      'signature-creator-2025',
      'mvp',
    ]);
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.id)
      .filter((id) => KNOWN_SLUGS.has(id));
    expect(headings).toEqual([
      'top-talent',
      'top-project',
      'top-project-leader',
      'best-manager',
      'signature-creator-2025',
      'mvp',
    ]);
  });

  it('mounts the Sun* Kudos promo with a link to /sun-kudos', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    await renderPage();
    const kudosLink = screen.getByRole('link', { name: /Details/i });
    expect(kudosLink).toHaveAttribute('href', '/sun-kudos');
  });

  it('renders authenticated header affordances when a session is present', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'u1', email: 'someone@sun-asterisk.com' } },
    });
    await renderPage();
    expect(screen.getByRole('button', { name: en.header.account.label })).toBeInTheDocument();
  });

  it('renders the public-only header (no account menu) when unauthenticated', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    await renderPage();
    expect(
      screen.queryByRole('button', { name: en.header.account.label }),
    ).toBeNull();
  });

  it('renders synchronously — no skeleton path (loading state is N/A)', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    const { container } = await renderPage();
    // No skeleton placeholder marker; the catalogue is in the DOM immediately
    // (6 award h2s + the Kudos promo h2 = 7 total).
    expect(container.querySelector('[data-testid="awards-skeleton"]')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(7);
  });
});
