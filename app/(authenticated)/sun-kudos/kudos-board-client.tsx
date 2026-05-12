'use client';

import { AllKudosFeed } from '@/components/kudos/all-kudos-feed';
import { FilterBar } from '@/components/kudos/filter-bar';
import { HighlightCarousel } from '@/components/kudos/highlight-carousel';
import { KudosSidebar } from '@/components/kudos/sidebar';
import { KudosSpotlightBoard } from '@/components/kudos/spotlight-board';
import { useTranslations } from 'next-intl';
import type {
  ActivityRow,
  Department,
  Hashtag,
  KudosCard,
  LeaderboardEntry,
  MyStats,
  PaginatedKudos,
  SpotlightBoard,
} from '@/types/kudos';

interface KudosBoardClientProps {
  feed: PaginatedKudos;
  highlight: readonly KudosCard[];
  hashtags: readonly Hashtag[];
  departments: readonly Department[];
  stats: MyStats | null;
  giftLeaderboard: readonly LeaderboardEntry[];
  spotlight: SpotlightBoard;
  activity: readonly ActivityRow[];
}

/**
 * Client wrapper for the Sun* Kudos board's interactive regions:
 * filter bar + Highlight carousel (US2 / US3) + All Kudos feed (US9) +
 * right-rail sidebar (US10 / US11). Lays out as a single column at
 * narrow viewports and a 2-column grid at `lg+` (feed left, sidebar
 * right) per spec §Behavioural Requirements.
 */
export function KudosBoardClient({
  feed,
  highlight,
  hashtags,
  departments,
  stats,
  giftLeaderboard,
  spotlight,
  activity,
}: KudosBoardClientProps) {
  const t = useTranslations('kudosBoard');

  return (
    <div className="grid w-full grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10">
      <div className="flex w-full max-w-3xl flex-col gap-10">
        <FilterBar hashtags={hashtags} departments={departments} />
        <HighlightCarousel items={highlight} />
        <KudosSpotlightBoard board={spotlight} activity={activity} />
        <section
          aria-labelledby="all-kudos-section-heading"
          className="flex flex-col gap-6"
        >
          <header className="flex flex-col items-center gap-1 text-center">
            <span className="text-xs uppercase tracking-wide text-[var(--color-text-on-dark)]/70">
              {t('sections.allKudosCaption')}
            </span>
            <h2
              id="all-kudos-section-heading"
              className="text-2xl font-bold text-[var(--color-primary)]"
            >
              {t('sections.allKudosTitle')}
            </h2>
          </header>
          <AllKudosFeed initial={feed} />
        </section>
      </div>
      <KudosSidebar stats={stats} giftLeaderboard={giftLeaderboard} />
    </div>
  );
}
