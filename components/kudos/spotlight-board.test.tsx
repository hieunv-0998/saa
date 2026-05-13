import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { KudosSpotlightBoard } from './spotlight-board';
import {
  createActivityRow,
  createSpotlightBoard,
  createSpotlightNode,
} from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

function renderBoard(
  props: React.ComponentProps<typeof KudosSpotlightBoard>,
) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <KudosSpotlightBoard {...props} />
    </NextIntlClientProvider>,
  );
}

describe('KudosSpotlightBoard', () => {
  it('renders the total Kudos label, nodes, search, and ticker', () => {
    const board = createSpotlightBoard({
      totalKudos: 388,
      nodes: [
        createSpotlightNode({ userId: 'u1', name: 'Đỗ Hoàng Hiệp' }),
        createSpotlightNode({ userId: 'u2', name: 'Nguyễn Bá Chức' }),
      ],
    });
    const activity = [
      createActivityRow({ id: 'a1', recipientName: 'Nguyễn Bá Chức' }),
    ];
    renderBoard({ board, activity });
    expect(screen.getByTestId('spotlight-total')).toHaveTextContent('388');
    expect(screen.getByTestId('spotlight-canvas')).toBeInTheDocument();
    expect(screen.getByTestId('spotlight-node-u1')).toHaveTextContent(
      'Đỗ Hoàng Hiệp',
    );
    expect(screen.getByTestId('spotlight-zoom-in')).toBeInTheDocument();
    expect(screen.getByTestId('spotlight-zoom-out')).toBeInTheDocument();
    expect(screen.getByTestId('activity-ticker')).toBeInTheDocument();
  });

  it('shows the empty state when the system has zero recipient nodes', () => {
    const board = createSpotlightBoard({ totalKudos: 0, nodes: [] });
    renderBoard({ board, activity: [] });
    // Title still rendered; canvas + ticker not rendered.
    expect(screen.queryByTestId('spotlight-canvas')).toBeNull();
    expect(screen.queryByTestId('activity-ticker')).toBeNull();
    expect(screen.getByText('No Kudos yet.')).toBeInTheDocument();
  });
});
