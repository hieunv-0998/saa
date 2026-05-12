import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { KudosSidebar } from './sidebar';
import { ToastProvider } from '@/components/ui/toast';
import {
  createLeaderboardEntry,
  createMyStats,
} from '@/tests/factories/kudos';
import en from '@/lib/i18n/messages/en.json';

function renderSidebar(props: React.ComponentProps<typeof KudosSidebar>) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <KudosSidebar {...props} />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
}

describe('KudosSidebar', () => {
  it('renders the 5 stat rows + Mở quà button when stats are provided', () => {
    renderSidebar({
      stats: createMyStats({
        kudosReceived: 25,
        kudosSent: 12,
        heartsReceived: 47,
      }),
      giftLeaderboard: [],
    });
    expect(screen.getByText('25')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('47')).toBeInTheDocument();
    expect(screen.getByTestId('secret-box-button')).toBeInTheDocument();
  });

  it('hides the stats block when stats is null (unauthenticated view)', () => {
    renderSidebar({ stats: null, giftLeaderboard: [] });
    expect(screen.queryByTestId('secret-box-button')).toBeNull();
  });

  it('shows the leaderboard empty state when no entries', () => {
    renderSidebar({ stats: null, giftLeaderboard: [] });
    expect(screen.getByTestId('leaderboard-empty')).toBeInTheDocument();
    expect(screen.getByText('No data yet')).toBeInTheDocument();
  });

  it('renders all gift-leaderboard entries with profile links', () => {
    const entries = Array.from({ length: 3 }, (_, i) =>
      createLeaderboardEntry({
        user: {
          id: `u${i}`,
          fullName: `User ${i}`,
          avatarUrl: null,
          department: null,
          kudosReceivedCount: 0,
          starLevel: 0,
        },
        description: `Just opened gift ${i}`,
      }),
    );
    renderSidebar({ stats: null, giftLeaderboard: entries });
    expect(screen.getByRole('link', { name: /User 0/ })).toHaveAttribute(
      'href',
      '/users/u0',
    );
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('shows the rank-up leaderboard when explicitly enabled', () => {
    const ranks = [createLeaderboardEntry()];
    renderSidebar({
      stats: null,
      giftLeaderboard: [],
      rankUpLeaderboard: ranks,
    });
    expect(
      screen.getByText('10 SUNNERS MOST RECENTLY PROMOTED'),
    ).toBeInTheDocument();
  });
});
