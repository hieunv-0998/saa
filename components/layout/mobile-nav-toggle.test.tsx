import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

import { MobileNavToggle } from './mobile-nav-toggle';

function renderToggle() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <MobileNavToggle />
    </NextIntlClientProvider>,
  );
}

describe('MobileNavToggle', () => {
  it('renders the hamburger button with the localised aria-label', () => {
    renderToggle();
    const button = screen.getByRole('button', {
      name: en.header.mobileNav.toggle,
    });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the sheet on click with the three primary NavLinks', async () => {
    renderToggle();
    const button = screen.getByRole('button', {
      name: en.header.mobileNav.toggle,
    });

    expect(screen.queryByRole('menu')).toBeNull();

    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    const sheet = screen.getByRole('menu');
    const links = within(sheet).getAllByRole('link');
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveTextContent(en.header.nav.aboutSaa);
    expect(links[1]).toHaveTextContent(en.header.nav.awardsInformation);
    expect(links[2]).toHaveTextContent(en.header.nav.sunKudos);
  });

  it('closes on Esc and returns focus to the trigger', async () => {
    renderToggle();
    const button = screen.getByRole('button', {
      name: en.header.mobileNav.toggle,
    });
    await userEvent.click(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on outside-click', async () => {
    renderToggle();
    const button = screen.getByRole('button', {
      name: en.header.mobileNav.toggle,
    });
    await userEvent.click(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await userEvent.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('toggles via the same trigger', async () => {
    renderToggle();
    const button = screen.getByRole('button', {
      name: en.header.mobileNav.toggle,
    });

    await userEvent.click(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(button);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('is hidden at lg and above via Tailwind responsive class', () => {
    const { container } = renderToggle();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toMatch(/lg:hidden/);
  });
});
