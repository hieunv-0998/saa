import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { UserSearchOverlay } from './user-search-overlay';
import { createUserSummary } from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

function renderOverlay(open: boolean, onClose = vi.fn()) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <UserSearchOverlay open={open} onClose={onClose} />
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  pushMock.mockClear();
  vi.restoreAllMocks();
});

describe('UserSearchOverlay', () => {
  it('renders nothing when closed', () => {
    const { container } = renderOverlay(false);
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens with a labelled combobox + close button', () => {
    renderOverlay(true);
    expect(
      screen.getByRole('combobox', { name: 'Search profile Sunner' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Close search')).toBeInTheDocument();
  });

  it('debounces and fetches /api/users/search on typing', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          createUserSummary({ id: 'u1', fullName: 'Đỗ Hoàng Hiệp' }),
          createUserSummary({ id: 'u2', fullName: 'Đỗ Quỳnh Anh' }),
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    renderOverlay(true);
    await user.type(
      screen.getByRole('combobox', { name: 'Search profile Sunner' }),
      'Đỗ',
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.getByText('Đỗ Hoàng Hiệp')).toBeInTheDocument();
      expect(screen.getByText('Đỗ Quỳnh Anh')).toBeInTheDocument();
    });
  });

  it('navigates to /users/<id> on row click and closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          items: [createUserSummary({ id: 'u1', fullName: 'Đỗ Hoàng Hiệp' })],
        }),
      }),
    );
    renderOverlay(true, onClose);
    await user.type(
      screen.getByRole('combobox', { name: 'Search profile Sunner' }),
      'Đỗ',
    );
    const row = await screen.findByText('Đỗ Hoàng Hiệp');
    await user.click(row);
    expect(pushMock).toHaveBeenCalledWith('/users/u1');
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the empty-results message when there are no matches', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ items: [] }),
      }),
    );
    renderOverlay(true);
    await user.type(
      screen.getByRole('combobox', { name: 'Search profile Sunner' }),
      'xyz',
    );
    await waitFor(() => {
      expect(
        screen.getByText('No matching Sunners found.'),
      ).toBeInTheDocument();
    });
  });
});
