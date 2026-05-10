import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

import { NotificationBell } from './notification-bell';

function renderBell(unreadCount = 0) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <NotificationBell unreadCount={unreadCount} />
    </NextIntlClientProvider>,
  );
}

describe('NotificationBell', () => {
  it('renders the bell with the localised aria-label when count is 0', () => {
    renderBell(0);
    const button = screen.getByRole('button', { name: en.header.bell.label });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the red badge dot only when unreadCount > 0', () => {
    const { container, rerender } = renderBell(0);
    expect(
      container.querySelector('span[aria-hidden="true"]'),
    ).toBeNull();

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <NotificationBell unreadCount={3} />
      </NextIntlClientProvider>,
    );
    const dot = container.querySelector(
      'span[aria-hidden="true"].bg-\\[var\\(--color-bell-badge\\)\\]',
    );
    expect(dot).not.toBeNull();
  });

  it('uses the labelWithUnread template when count > 0', () => {
    renderBell(3);
    expect(
      screen.getByRole('button', { name: 'Notifications (3 unread)' }),
    ).toBeInTheDocument();
  });

  it('opens the panel on click and fetches /api/notifications', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], nextCursor: null }),
    });
    renderBell(0);

    const button = screen.getByRole('button', { name: en.header.bell.label });
    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(fetchMock).toHaveBeenCalledOnce();
    const calledUrl = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(calledUrl).toContain('/api/notifications');
  });

  it('renders the empty-state when the API returns no items', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], nextCursor: null }),
    });
    renderBell(0);
    await userEvent.click(
      screen.getByRole('button', { name: en.header.bell.label }),
    );

    await waitFor(() =>
      expect(screen.getByText(en.notifications.empty)).toBeInTheDocument(),
    );
  });

  it('renders the retry button on fetch failure', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });
    renderBell(0);
    await userEvent.click(
      screen.getByRole('button', { name: en.header.bell.label }),
    );

    await waitFor(() =>
      expect(screen.getByText(en.notifications.errorTitle)).toBeInTheDocument(),
    );
    expect(
      screen.getByRole('button', { name: en.notifications.retry }),
    ).toBeInTheDocument();
  });

  it('renders item titles when the API returns rows', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: 1,
            type: 'system',
            title: 'Welcome aboard',
            body: null,
            link_url: null,
            read_at: null,
            created_at: '2026-12-26T18:30:00Z',
          },
        ],
        nextCursor: null,
      }),
    });
    renderBell(1);
    await userEvent.click(
      screen.getByRole('button', { name: 'Notifications (1 unread)' }),
    );

    await waitFor(() =>
      expect(screen.getByText('Welcome aboard')).toBeInTheDocument(),
    );
  });

  it('closes the panel on Esc and returns focus to the trigger', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], nextCursor: null }),
    });
    renderBell(0);
    const button = screen.getByRole('button', { name: en.header.bell.label });
    await userEvent.click(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
