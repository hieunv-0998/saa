import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

// NavLink uses next/navigation's usePathname — stub for this test.
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

import { SiteFooter, HOMEPAGE_FOOTER_NAV } from './site-footer';

function renderFooter(props: { nav?: typeof HOMEPAGE_FOOTER_NAV } = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SiteFooter {...props} />
    </NextIntlClientProvider>,
  );
}

describe('SiteFooter — centred copyright variant (Login)', () => {
  it('renders without nav links when no `nav` prop is passed', () => {
    renderFooter();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('renders the copyright with the hardcoded `2025` year', () => {
    renderFooter();
    const text = screen.getByText(/Copyright .* Sun\* 2025/);
    expect(text).toBeInTheDocument();
    // Fixed year per plan Q16 — must NOT be the current year.
    const year = new Date().getFullYear();
    if (year !== 2025) {
      expect(text.textContent).not.toContain(String(year));
    }
  });

  it('uses the Montserrat Alternates font utility for the copyright', () => {
    renderFooter();
    const text = screen.getByText(/Copyright .* Sun\* 2025/);
    expect(text.className).toMatch(/font-montserrat-alt/);
  });
});

describe('SiteFooter — Homepage variant (with nav)', () => {
  it('renders the SAA logo + 4 nav links + copyright', () => {
    renderFooter({ nav: HOMEPAGE_FOOTER_NAV });

    expect(
      screen.getByRole('link', { name: en.header.logoAlt }),
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Footer' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(4);
    expect(links[0]).toHaveTextContent(en.footer.nav.aboutSaa);
    expect(links[1]).toHaveTextContent(en.footer.nav.awardsInformation);
    expect(links[2]).toHaveTextContent(en.footer.nav.sunKudos);
    expect(links[3]).toHaveTextContent(en.footer.nav.standards);

    expect(
      screen.getByText(/Copyright .* Sun\* 2025/),
    ).toBeInTheDocument();
  });

  it('exposes the logo as a link to "/" with the localised aria-label', () => {
    renderFooter({ nav: HOMEPAGE_FOOTER_NAV });
    const logoLink = screen.getByRole('link', {
      name: en.header.logoAlt,
    });
    expect(logoLink).toHaveAttribute('href', '/');
  });
});
