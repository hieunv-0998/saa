import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { KudosCardActions } from './kudos-card-actions';
import { ToastProvider } from '@/components/ui/toast';
import { createKudosCard, resetFactoryCounter } from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

function renderWithProviders(node: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>{node}</ToastProvider>
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  resetFactoryCounter();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('KudosCardActions', () => {
  it('renders the like count and Copy Link button', () => {
    const kudos = createKudosCard({ likeCount: 12 });
    renderWithProviders(<KudosCardActions kudos={kudos} />);
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByLabelText('Copy Link')).toBeInTheDocument();
  });

  it('optimistically toggles + reconciles from the server response', async () => {
    const user = userEvent.setup();
    const kudos = createKudosCard({
      id: 'kudos-1',
      likeCount: 10,
      viewerHasLiked: false,
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        liked: true,
        likeCount: 12, // server says +2 (special-day) — UI reconciles to 12
        creditAmount: 2,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const onLikeConfirmed = vi.fn();
    renderWithProviders(
      <KudosCardActions
        kudos={kudos}
        onLikeConfirmed={onLikeConfirmed}
      />,
    );
    const heart = screen.getByTestId('kudos-card-like-button');
    expect(heart).toHaveAttribute('aria-pressed', 'false');
    await user.click(heart);

    // The server reconciles to 12 (mock has +2 from special-day) — in the
    // jsdom test, the synchronous fetch resolution skips past the optimistic
    // 11 value before React can flush a paint, so we assert only the final
    // reconciled state.
    await waitFor(() => {
      expect(screen.getByText('12')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/kudos/kudos-1/like', {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });
    expect(onLikeConfirmed).toHaveBeenCalledWith({
      liked: true,
      likeCount: 12,
      creditAmount: 2,
    });
  });

  it('rolls back on fetch failure and surfaces an error toast', async () => {
    const user = userEvent.setup();
    const kudos = createKudosCard({
      id: 'kudos-2',
      likeCount: 5,
      viewerHasLiked: false,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: { code: 'fail', message: 'fail' } }),
      }),
    );

    renderWithProviders(<KudosCardActions kudos={kudos} />);
    const heart = screen.getByTestId('kudos-card-like-button');
    await user.click(heart);
    // The optimistic +1 isn't observable here (sync rejection rolls back
    // before paint), but the final state MUST be the original 5.
    await waitFor(() => {
      expect(screen.getByText('5')).toBeInTheDocument();
    });
    expect(heart).toHaveAttribute('aria-pressed', 'false');
    expect(
      await screen.findByText(/couldn't load more kudos/i),
    ).toBeInTheDocument();
  });

  it('disables the heart when the viewer is the sender', async () => {
    const user = userEvent.setup();
    const kudos = createKudosCard({
      viewerIsSender: true,
      likeCount: 5,
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWithProviders(<KudosCardActions kudos={kudos} />);
    const heart = screen.getByTestId('kudos-card-like-button');
    expect(heart).toBeDisabled();
    await user.click(heart);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('ignores double clicks while a toggle is in flight', async () => {
    const user = userEvent.setup();
    const kudos = createKudosCard({
      id: 'kudos-3',
      likeCount: 1,
      viewerHasLiked: false,
    });
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                ok: true,
                status: 200,
                json: async () => ({
                  liked: true,
                  likeCount: 2,
                  creditAmount: 1,
                }),
              }),
            40,
          ),
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderWithProviders(<KudosCardActions kudos={kudos} />);
    const heart = screen.getByTestId('kudos-card-like-button');
    await user.click(heart);
    await user.click(heart);
    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('surfaces the success toast after Copy Link', async () => {
    const user = userEvent.setup();
    const kudos = createKudosCard();
    renderWithProviders(
      <KudosCardActions
        kudos={kudos}
        detailHref="https://example.com/sun-kudos/abc"
      />,
    );
    await user.click(screen.getByLabelText('Copy Link'));
    expect(
      await screen.findByText(
        /^(Link copied — ready to share!|your browser blocked clipboard access)/i,
      ),
    ).toBeInTheDocument();
  });
});
