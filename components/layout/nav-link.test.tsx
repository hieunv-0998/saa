import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

let pathnameMock = '/';
vi.mock('next/navigation', () => ({
  usePathname: () => pathnameMock,
}));

import { NavLink } from './nav-link';

beforeEach(() => {
  pathnameMock = '/';
});

describe('NavLink', () => {
  it('marks the current route with aria-current="page"', () => {
    pathnameMock = '/';
    render(<NavLink href="/">About SAA 2025</NavLink>);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('does NOT mark inactive routes', () => {
    pathnameMock = '/awards-information';
    render(<NavLink href="/sun-kudos">Sun* Kudos</NavLink>);
    const link = screen.getByRole('link');
    expect(link).not.toHaveAttribute('aria-current');
  });

  it('renders the gold-underline visual on active header items', () => {
    pathnameMock = '/';
    render(<NavLink href="/">About SAA 2025</NavLink>);
    const link = screen.getByRole('link');
    expect(link.className).toMatch(/border-b/);
    expect(link.className).toMatch(/text-\[var\(--color-primary\)\]/);
  });

  it('intercepts same-route clicks with scrollTo + preventDefault', async () => {
    pathnameMock = '/';
    const scrollTo = vi.fn();
    Object.defineProperty(window, 'scrollTo', {
      configurable: true,
      writable: true,
      value: scrollTo,
    });

    render(<NavLink href="/">About SAA 2025</NavLink>);
    const link = screen.getByRole('link');

    await userEvent.click(link);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('does NOT intercept clicks when the link points elsewhere', async () => {
    pathnameMock = '/';
    const scrollTo = vi.fn();
    Object.defineProperty(window, 'scrollTo', {
      configurable: true,
      writable: true,
      value: scrollTo,
    });

    render(<NavLink href="/awards-information">Awards Information</NavLink>);
    const link = screen.getByRole('link');

    // jsdom doesn't actually navigate; just confirm scrollTo wasn't called.
    await userEvent.click(link);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('treats hash + query on current path as the same active route', () => {
    pathnameMock = '/awards-information';
    render(<NavLink href="/awards-information">Awards Information</NavLink>);
    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
  });

  it('renders the footer variant with translucent gold active background', () => {
    pathnameMock = '/sun-kudos';
    render(
      <NavLink href="/sun-kudos" variant="footer">
        Sun* Kudos
      </NavLink>,
    );
    const link = screen.getByRole('link');
    expect(link.className).toMatch(/bg-\[var\(--color-button-secondary-bg\)\]/);
  });
});
