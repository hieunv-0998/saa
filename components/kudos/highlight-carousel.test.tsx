import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { HighlightCarousel } from './highlight-carousel';
import { ToastProvider } from '@/components/ui/toast';
import { createKudosCard } from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

function renderCarousel(count: number) {
  const items = Array.from({ length: count }, (_, i) =>
    createKudosCard({ id: `hc-${i}`, message: `Highlight ${i + 1}` }),
  );
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <HighlightCarousel items={items} />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
  return items;
}

describe('HighlightCarousel', () => {
  // Page-based navigation: pageCount = ceil(N / 3).
  // 5 items → 2 pages; 3 items → 1 page; 2 items → 1 page; 7 items → 3 pages.

  it('renders the first page and the indicator at 1/pageCount', () => {
    // 5 items → ceil(5/3) = 2 pages; indicator should read "1 of 2"
    renderCarousel(5);
    expect(screen.getByTestId('highlight-indicator')).toHaveTextContent('1 of 2');
    expect(screen.getByText('Highlight 1')).toBeInTheDocument();
  });

  it('disables Prev on first page and Next on last page', async () => {
    const user = userEvent.setup();
    // 7 items → 3 pages
    renderCarousel(7);
    expect(screen.getByTestId('highlight-prev')).toBeDisabled();
    await user.click(screen.getByTestId('highlight-next'));
    await user.click(screen.getByTestId('highlight-next'));
    expect(screen.getByTestId('highlight-next')).toBeDisabled();
    expect(screen.getByTestId('highlight-indicator')).toHaveTextContent('3 of 3');
  });

  it('renders the empty state copy when items is empty', () => {
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <ToastProvider>
          <HighlightCarousel items={[]} />
        </ToastProvider>
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('No featured Kudos yet.')).toBeInTheDocument();
  });

  it('advances on Next click and announces the live region', async () => {
    const user = userEvent.setup();
    // 4 items → ceil(4/3) = 2 pages
    renderCarousel(4);
    await user.click(screen.getByTestId('highlight-next'));
    expect(screen.getByTestId('highlight-indicator')).toHaveTextContent('2 of 2');
  });

  it('prev and next are disabled when there is only one page', () => {
    // 3 items → 1 page → no navigation needed
    renderCarousel(3);
    expect(screen.getByTestId('highlight-prev')).toBeDisabled();
    expect(screen.getByTestId('highlight-next')).toBeDisabled();
    expect(screen.getByTestId('highlight-indicator')).toHaveTextContent('1 of 1');
  });
});
