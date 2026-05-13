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
 * `D_Thống menu phải` — right rail. Two card boxes with dark bg + gold border:
 *   Box 1 (`D.1_Thống kê tổng quát`): Stats block + Mở quà CTA
 *   Box 2 (`D.3_10 SUNNER nhận quà`): Gift leaderboard
 * Width 422px, gap 24px, each card: bg #00070C, border 1px solid #998C5F,
 * border-radius 17px, padding 24px.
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
      className="flex w-full flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:w-[422px] lg:overflow-y-auto"
    >
      {/* D.1_Thống kê tổng quát — stats + Mở quà CTA */}
      {stats ? (
        <div className="flex flex-col gap-4 rounded-[17px] border border-[#998C5F] bg-[#00070C] p-6">
          <StatsBlock stats={stats} />
          <SecretBoxButton />
        </div>
      ) : null}

      {rankUpLeaderboard ? (
        <div className="rounded-[17px] border border-[#998C5F] bg-[#00070C] p-6">
          <Leaderboard title={t('rankUpsTitle')} entries={rankUpLeaderboard} />
        </div>
      ) : null}

      {/* D.3_10 SUNNER nhận quà */}
      <div className="rounded-[17px] border border-[#998C5F] bg-[#00070C] px-4 pb-6 pt-6">
        <Leaderboard title={t('giftsTitle')} entries={giftLeaderboard} />
      </div>
    </aside>
  );
}
