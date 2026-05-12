import { render, screen } from '@testing-library/react';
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

const pushMock = vi.fn();
const searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => searchParams,
}));

function renderFeed(data: ReturnType<typeof createPaginatedKudos>) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <AllKudosFeed data={data} />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  resetFactoryCounter();
  pushMock.mockClear();
  // Reset URL search params between tests
  for (const key of Array.from(searchParams.keys())) {
    searchParams.delete(key);
  }
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('AllKudosFeed', () => {
  it('renders one KudosCard per item', () => {
    const data = createPaginatedKudos({
      items: [createKudosCard(), createKudosCard()],
      total: 2,
      limit: 20,
    });
    renderFeed(data);
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('renders the empty state when items is empty', () => {
    const data = createPaginatedKudos({
      items: [],
      total: 0,
      totalPages: 0,
    });
    renderFeed(data);
    expect(screen.getByTestId('all-kudos-empty')).toBeInTheDocument();
    expect(screen.getByText('No Kudos yet.')).toBeInTheDocument();
  });

  it('pushes /sun-kudos?page=N when a numbered page is clicked', async () => {
    const user = userEvent.setup();
    // page=3, siblingCount=1 (Pagination default) renders [1,2,3,4,5] so Page 4 is visible.
    const data = createPaginatedKudos({
      items: [createKudosCard()],
      page: 3,
      total: 100,
      limit: 20,
      totalPages: 5,
    });
    renderFeed(data);
    await user.click(screen.getByRole('button', { name: 'Page 4' }));
    expect(pushMock).toHaveBeenCalledWith('/sun-kudos?page=4', { scroll: true });
  });

  it('omits page=1 from the URL on page-1 navigation (default)', async () => {
    const user = userEvent.setup();
    const data = createPaginatedKudos({
      items: [createKudosCard()],
      page: 3,
      total: 100,
      limit: 20,
      totalPages: 5,
    });
    renderFeed(data);
    await user.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(pushMock).toHaveBeenCalledWith('/sun-kudos', { scroll: true });
  });
});
