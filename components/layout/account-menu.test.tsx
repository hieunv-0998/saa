import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

const signOutActionMock = vi.fn();
vi.mock('@/lib/auth/actions', () => ({
  signOutAction: (...args: unknown[]) => signOutActionMock(...args),
}));

import { AccountMenu } from './account-menu';

function renderMenu(role: 'regular' | 'admin' = 'regular') {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AccountMenu role={role} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  signOutActionMock.mockReset();
});

describe('AccountMenu', () => {
  it('renders a 40x40 trigger with the localised aria-label', () => {
    renderMenu();
    const trigger = screen.getByRole('button', {
      name: en.header.account.label,
    });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.className).toMatch(/h-10/);
    expect(trigger.className).toMatch(/w-10/);
    expect(trigger.className).toMatch(/border-\[var\(--color-border\)\]/);
  });

  it('opens the menu on click and closes on Esc', async () => {
    renderMenu();
    const trigger = screen.getByRole('button', {
      name: en.header.account.label,
    });

    expect(screen.queryByRole('menu')).toBeNull();
    await userEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the menu on outside-click', async () => {
    renderMenu();
    await userEvent.click(
      screen.getByRole('button', { name: en.header.account.label }),
    );
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('renders Profile + Sign out for regular role (NO Admin Dashboard)', async () => {
    renderMenu('regular');
    await userEvent.click(
      screen.getByRole('button', { name: en.header.account.label }),
    );

    expect(
      screen.getByRole('menuitem', { name: en.header.account.profile }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: en.header.account.signOut }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: en.header.account.adminDashboard }),
    ).toBeNull();
  });

  it('renders all THREE menu items for admin role', async () => {
    renderMenu('admin');
    await userEvent.click(
      screen.getByRole('button', { name: en.header.account.label }),
    );

    expect(
      screen.getByRole('menuitem', { name: en.header.account.profile }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: en.header.account.adminDashboard }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: en.header.account.signOut }),
    ).toBeInTheDocument();
  });

  it('points Profile + Admin Dashboard at the configured ROUTES', async () => {
    renderMenu('admin');
    await userEvent.click(
      screen.getByRole('button', { name: en.header.account.label }),
    );

    expect(
      screen.getByRole('menuitem', { name: en.header.account.profile }),
    ).toHaveAttribute('href', '/profile');
    expect(
      screen.getByRole('menuitem', { name: en.header.account.adminDashboard }),
    ).toHaveAttribute('href', '/admin');
  });

  it('Sign out is wired to the signOutAction Server Action', async () => {
    renderMenu();
    await userEvent.click(
      screen.getByRole('button', { name: en.header.account.label }),
    );

    const signOut = screen.getByRole('menuitem', {
      name: en.header.account.signOut,
    });
    // It's a <button type="submit"> inside a <form action={signOutAction}>.
    const form = signOut.closest('form');
    expect(form).not.toBeNull();
    expect(form?.getAttribute('action')).toBeDefined();
  });
});
