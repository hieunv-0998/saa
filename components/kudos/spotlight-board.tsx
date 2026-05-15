'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ActivityTicker } from './activity-ticker';
import { SpotlightPanZoom } from './spotlight-pan-zoom';
import { SpotlightParticles } from './spotlight-particles';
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
      className="flex flex-col bg-[#00101A]"
    >
      {/* B.6_Header Giải thưởng — caption + divider + title row */}
      <header className="flex flex-col gap-0 px-0 pb-4">
        {/* Caption: Montserrat 24px/32 bold, white */}
        <span className="font-[Montserrat] text-[24px] font-bold leading-[32px] tracking-[0px] text-[var(--color-text-on-dark)]">
          {t('sections.spotlightCaption')}
        </span>

        {/* Divider */}
        <div className="my-2 h-px w-full bg-[#2E3940]" />

        {/* Title row: title left only — kudos count is now inside the board panel */}
        <h2
          id="spotlight-heading"
          className="font-[Montserrat] text-[57px] font-bold leading-[64px] tracking-[-0.25px] text-[var(--color-primary)]"
        >
          {t('sections.spotlightTitle')}
        </h2>
      </header>

      {/* B.7_Spotlight board panel — Figma node 2940:14174.
          Dimensions: 1157×548, border 1px solid #998C5F, radius 47.14px.
          Composition layers (bottom → top):
            1. Root Further logotype texture (node 2940:14173) covering the panel
            2. 70% black gradient overlay darkening the logotype
            3. Content: 388 KUDOS title, search, pan-zoom canvas, activity ticker */}
      <div className="relative mt-2 h-[548px] overflow-hidden rounded-[47.14px] border border-[#998C5F]">
        {/* Background: spotlight texture (kv-style swoosh, mirrored so
            the colorful waves anchor on the LEFT to match the Figma
            spotlight layer 2940:14181 "image 25" composition). */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url('/assets/sun-kudos/images/spotlight-bg.png')] bg-cover bg-left bg-no-repeat"
        />
        {/* 70% black gradient overlay per Figma 2940:14173 style */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/70"
        />

        {/* Animated particle layer (tsparticles, Lifespan options) —
            ambient twinkle + faint constellation links behind the names.
            Decorative; pointer-events disabled so it never intercepts
            the pan/zoom canvas. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
        >
          <SpotlightParticles />
        </div>

        {/* B.7.1_388 KUDOS — centered at panel top, overlaid on the canvas */}
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center"
          data-testid="spotlight-total"
        >
          <span className="font-[Montserrat] text-[36px] font-bold leading-[44px] tracking-[0px] text-white tabular-nums">
            {tSpotlight('totalLabel', { count: board.totalKudos })}
          </span>
        </div>

        {/* B.7.3_Tìm kiếm sunner — top-left inside the board */}
        <div className="absolute left-6 top-6 z-20 w-[219px]">
          <SpotlightSearch onQueryChange={setFilterQuery} />
        </div>

        {/* Pan/zoom canvas — fills the panel; transparent so background shows */}
        <div className="absolute inset-0 z-10">
          <SpotlightPanZoom nodes={board.nodes} filterQuery={filterQuery} />
        </div>

        {/* Activity ticker — Figma places the ticker rows INSIDE the panel
            at the bottom (TEXT nodes 3004:* are children of B.7_Spotlight).
            Bottom-left overlay; right edge stops before the zoom buttons
            (bottom-6 right-6, ~32px wide) so the ticker neither visually
            covers nor click-traps them. `pointer-events-none` is defensive:
            the ticker has no interactive elements, and screen-reader
            access is not affected by pointer-events. */}
        <div className="pointer-events-none absolute bottom-4 left-6 right-20 z-20">
          <ActivityTicker rows={activity} />
        </div>
      </div>
    </section>
  );
}
