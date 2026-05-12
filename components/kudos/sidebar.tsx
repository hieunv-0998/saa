import { useTranslations } from 'next-intl';
import { StatsBlock } from './stats-block';
import { SecretBoxButton } from './secret-box-button';
import { Leaderboard } from './leaderboard';
import type { LeaderboardEntry, MyStats } from '@/types/kudos';

interface KudosSidebarProps {
  stats: MyStats | null;
  giftLeaderboard: readonly LeaderboardEntry[];
  rankUpLeaderboard?: readonly LeaderboardEntry[];
}

/**
 * `D_Thống menu phải` — right rail. Stats block (`D.1`) + Mở quà button
 * (`D.1.8`) + gift leaderboard (`D.3`). The optional rank-up leaderboard
 * (`D.2`, gated on Q13) is only rendered when an entries array is
 * passed; the default is to skip it.
 *
 * Independent scroll (`Sidebar có scroll độc lập`) is handled in the
 * page layout — the container clamps `max-h` and uses `overflow-y:auto`
 * at the `lg+` two-column breakpoint.
 */
export function KudosSidebar({
  stats,
  giftLeaderboard,
  rankUpLeaderboard,
}: KudosSidebarProps) {
  const t = useTranslations('kudosBoard.leaderboards');

  return (
    <aside
      aria-label="Sun* Kudos sidebar"
      className="flex w-full flex-col gap-8 rounded-[var(--radius-kudos-card,16px)] bg-[var(--color-kudos-bg)] p-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto"
    >
      {stats ? (
        <div className="flex flex-col gap-4">
          <StatsBlock stats={stats} />
          <SecretBoxButton />
        </div>
      ) : null}

      {rankUpLeaderboard ? (
        <Leaderboard title={t('rankUpsTitle')} entries={rankUpLeaderboard} />
      ) : null}

      <Leaderboard title={t('giftsTitle')} entries={giftLeaderboard} />
    </aside>
  );
}
