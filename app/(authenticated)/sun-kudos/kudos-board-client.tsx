'use client';

import { AllKudosFeed } from '@/components/kudos/all-kudos-feed';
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
    <div className="flex w-full flex-col gap-12 lg:gap-16">
      {/* Highlight + Spotlight span the full content width. Per design
          MaZUn5xHXZ — these sections are not constrained next to the
          sidebar; only the All Kudos feed shares its row with the
          right rail. */}
      <HighlightCarousel
        items={highlight}
        hashtags={hashtags}
        departments={departments}
      />
      <KudosSpotlightBoard board={spotlight} activity={activity} />

      {/* All Kudos section — per Figma C_All kudos (node 2940:13475):
          full-width header (C.1, 1152px wide) ABOVE the 680+422 cards
          + sidebar row (Frame 502). Splitting the header out fixes the
          horizontal alignment: title + divider span the same 1152px as
          the Highlight and Spotlight section headers. */}
      <section
        aria-labelledby="all-kudos-section-heading"
        className="flex w-full flex-col gap-10"
      >
        {/* C.1_Header Giải thưởng — caption 24/32 white bold + 1px divider + title 57/64 gold bold */}
        <header className="flex flex-col gap-0">
          <span className="font-['Montserrat'] text-2xl font-bold leading-8 text-white">
            {t('sections.allKudosCaption')}
          </span>
          <hr
            aria-hidden="true"
            className="my-0 border-0 border-t border-[#2E3940]"
          />
          <h2
            id="all-kudos-section-heading"
            className="font-['Montserrat'] text-[57px] font-bold leading-[64px] tracking-[-0.25px] text-[#FFEA9E]"
          >
            {t('sections.allKudosTitle')}
          </h2>
        </header>

        {/* Frame 502 — cards (680) + 50px gap + sidebar (422) = 1152 */}
        <div className="flex w-full flex-col gap-10 lg:flex-row lg:items-start lg:gap-[50px]">
          <div className="flex w-full flex-col gap-6 lg:w-[680px] lg:shrink-0">
            <AllKudosFeed initial={feed} />
          </div>
          <KudosSidebar stats={stats} giftLeaderboard={giftLeaderboard} />
        </div>
      </section>
    </div>
  );
}
