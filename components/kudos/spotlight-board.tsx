'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ActivityTicker } from './activity-ticker';
import { SpotlightPanZoom } from './spotlight-pan-zoom';
import { SpotlightSearch } from './spotlight-search';
import type { ActivityRow, SpotlightBoard } from '@/types/kudos';

interface SpotlightBoardProps {
  board: SpotlightBoard;
  activity: readonly ActivityRow[];
}

/**
 * `B_Spotlight band` — composes the section header (`B.6` caption +
 * title), the `<N> KUDOS` count (`B.7.1`), the search input (`B.7.3`,
 * client-side filter), the pan/zoom canvas (`B.7` + `B.7.2`), and the
 * activity ticker.
 *
 * Renders the empty-state copy if the system has zero recipient nodes
 * (matches spec US8 scenario 3).
 */
export function KudosSpotlightBoard({ board, activity }: SpotlightBoardProps) {
  const t = useTranslations('kudosBoard');
  const tSpotlight = useTranslations('kudosBoard.spotlight');
  const [filterQuery, setFilterQuery] = useState('');

  if (board.nodes.length === 0) {
    return (
      <section
        aria-labelledby="spotlight-heading"
        className="flex flex-col gap-4 rounded-[var(--radius-kudos-card,16px)] border border-dashed border-[var(--color-divider)] bg-[var(--color-kudos-bg)] p-10 text-center"
      >
        <h2
          id="spotlight-heading"
          className="text-sm font-bold uppercase tracking-wide text-[var(--color-primary)]"
        >
          {t('sections.spotlightTitle')}
        </h2>
        <p className="text-base text-[var(--color-text-on-dark)]/80">
          {tSpotlight('emptyState')}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="spotlight-heading"
      className="flex flex-col gap-4 rounded-[var(--radius-kudos-card,16px)] bg-[var(--color-kudos-bg)] p-6"
    >
      <header className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs uppercase tracking-wide text-[var(--color-text-on-dark)]/70">
          {t('sections.spotlightCaption')}
        </span>
        <h2
          id="spotlight-heading"
          className="text-2xl font-bold text-[var(--color-primary)]"
        >
          {t('sections.spotlightTitle')}
        </h2>
      </header>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          aria-live="polite"
          className="text-3xl font-bold text-[var(--color-primary)] tabular-nums"
          data-testid="spotlight-total"
        >
          {tSpotlight('totalLabel', { count: board.totalKudos })}
        </div>
        <div className="w-full sm:max-w-xs">
          <SpotlightSearch onQueryChange={setFilterQuery} />
        </div>
      </div>

      <SpotlightPanZoom nodes={board.nodes} filterQuery={filterQuery} />

      <ActivityTicker rows={activity} />
    </section>
  );
}
