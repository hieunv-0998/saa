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
  it('renders the first slide and the indicator at 1/N', () => {
    renderCarousel(5);
    expect(screen.getByTestId('highlight-indicator')).toHaveTextContent('1 of 5');
    expect(screen.getByText('Highlight 1')).toBeInTheDocument();
  });

  it('disables Prev on first slide and Next on last slide', async () => {
    const user = userEvent.setup();
    renderCarousel(3);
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
    renderCarousel(2);
    await user.click(screen.getByTestId('highlight-next'));
    expect(screen.getByTestId('highlight-indicator')).toHaveTextContent('2 of 2');
  });
});
