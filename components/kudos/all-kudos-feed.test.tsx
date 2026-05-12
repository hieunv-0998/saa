import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { AllKudosFeed } from './all-kudos-feed';
import { ToastProvider } from '@/components/ui/toast';
import {
  createKudosCard,
  createPaginatedKudos,
  resetFactoryCounter,
} from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

const searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParams,
}));

function renderFeed(data: ReturnType<typeof createPaginatedKudos>) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <AllKudosFeed initial={data} />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  resetFactoryCounter();
  for (const key of Array.from(searchParams.keys())) {
    searchParams.delete(key);
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AllKudosFeed', () => {
  it('renders one KudosCard per item in the initial batch', () => {
    const data = createPaginatedKudos({
      items: [createKudosCard(), createKudosCard()],
      total: 2,
      limit: 20,
    });
    renderFeed(data);
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('renders the empty state when the initial batch is empty', () => {
    const data = createPaginatedKudos({
      items: [],
      total: 0,
      totalPages: 0,
    });
    renderFeed(data);
    expect(screen.getByTestId('all-kudos-empty')).toBeInTheDocument();
    expect(screen.getByText('No Kudos yet.')).toBeInTheDocument();
    expect(screen.queryByTestId('all-kudos-load-more')).toBeNull();
  });

  it('shows the Load more button when more batches remain', () => {
    const data = createPaginatedKudos({
      items: [createKudosCard()],
      page: 1,
      total: 50,
      limit: 20,
      totalPages: 3,
    });
    renderFeed(data);
    expect(screen.getByTestId('all-kudos-load-more')).toHaveTextContent(
      'Load more',
    );
  });

  it('hides the Load more button when the initial batch contains everything', () => {
    const data = createPaginatedKudos({
      items: [createKudosCard(), createKudosCard()],
      page: 1,
      total: 2,
      limit: 20,
      totalPages: 1,
    });
    renderFeed(data);
    expect(screen.queryByTestId('all-kudos-load-more')).toBeNull();
  });

  it('appends the next batch when Load more is clicked', async () => {
    const user = userEvent.setup();
    const initial = createPaginatedKudos({
      items: [createKudosCard(), createKudosCard()],
      page: 1,
      total: 4,
      limit: 2,
      totalPages: 2,
    });
    const nextBatch = createPaginatedKudos({
      items: [createKudosCard(), createKudosCard()],
      page: 2,
      total: 4,
      limit: 2,
      totalPages: 2,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => nextBatch,
      }),
    );

    renderFeed(initial);
    expect(screen.getAllByRole('article')).toHaveLength(2);

    await user.click(screen.getByTestId('all-kudos-load-more'));

    await waitFor(() => {
      expect(screen.getAllByRole('article')).toHaveLength(4);
    });
    // After the final batch lands, no more pages remain → button hides.
    expect(screen.queryByTestId('all-kudos-load-more')).toBeNull();
  });

  it('keeps the button visible and shows an error toast on fetch failure', async () => {
    const user = userEvent.setup();
    const initial = createPaginatedKudos({
      items: [createKudosCard()],
      page: 1,
      total: 5,
      limit: 1,
      totalPages: 5,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: { code: 'oops', message: 'oops' } }),
      }),
    );

    renderFeed(initial);
    await user.click(screen.getByTestId('all-kudos-load-more'));

    expect(
      await screen.findByText(/couldn't load more kudos/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId('all-kudos-load-more')).toBeInTheDocument();
    // Only the initial 1 card remains; failed batch did NOT append.
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('ignores clicks while a fetch is in flight (no double-load)', async () => {
    const user = userEvent.setup();
    const initial = createPaginatedKudos({
      items: [createKudosCard()],
      page: 1,
      total: 10,
      limit: 1,
      totalPages: 10,
    });
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                ok: true,
                status: 200,
                json: async () =>
                  createPaginatedKudos({
                    items: [createKudosCard()],
                    page: 2,
                    total: 10,
                    limit: 1,
                    totalPages: 10,
                  }),
              }),
            50,
          ),
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderFeed(initial);
    const button = screen.getByTestId('all-kudos-load-more');
    await user.click(button);
    // Second click while loading should be ignored (button is disabled).
    await user.click(button);
    await waitFor(() => {
      expect(screen.getAllByRole('article')).toHaveLength(2);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
