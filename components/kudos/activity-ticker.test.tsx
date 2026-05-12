import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { ActivityTicker } from './activity-ticker';
import { createActivityRow } from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

function renderTicker(props: React.ComponentProps<typeof ActivityTicker>) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ActivityTicker {...props} />
    </NextIntlClientProvider>,
  );
}

describe('ActivityTicker', () => {
  it('renders the recipient name + formatted time per row', () => {
    renderTicker({
      rows: [
        createActivityRow({
          id: 'a1',
          recipientName: 'Nguyễn Bá Chức',
          occurredAt: '2026-05-12T20:30:00.000Z',
        }),
      ],
    });
    expect(screen.getByText(/Nguyễn Bá Chức/)).toBeInTheDocument();
    // formatTickerTimestamp → 'HH:MMPM' in 12-hour form
    expect(screen.getByText(/\d{2}:\d{2}(AM|PM)/)).toBeInTheDocument();
  });

  it('caps visible rows to the FIFO limit (default 6)', () => {
    const rows = Array.from({ length: 12 }, (_, i) =>
      createActivityRow({ id: `a${i}`, recipientName: `Sunner ${i}` }),
    );
    renderTicker({ rows });
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('respects an explicit visibleCap override', () => {
    const rows = Array.from({ length: 4 }, (_, i) =>
      createActivityRow({ id: `a${i}`, recipientName: `Sunner ${i}` }),
    );
    renderTicker({ rows, visibleCap: 2 });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('declares aria-live="polite" on the row list', () => {
    renderTicker({
      rows: [createActivityRow({ id: 'a1', recipientName: 'X' })],
    });
    const region = screen.getByRole('region', { name: /recent kudos activity/i });
    expect(region.querySelector('ul')).toHaveAttribute('aria-live', 'polite');
  });
});
