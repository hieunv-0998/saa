'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { FilterBar } from './filter-bar';
import { HighlightCard } from './highlight-card';
import type { Department, Hashtag, KudosCard as KudosCardData } from '@/types/kudos';

const CARDS_PER_PAGE = 3;

interface HighlightCarouselProps {
  items: readonly KudosCardData[];
  /** Hashtag list for the inline filter pills (renders in the header
   *  right slot per Figma node 2940:13456). Optional — if omitted, the
   *  right slot stays an empty 302×56 placeholder. */
  hashtags?: readonly Hashtag[];
  /** Department list for the inline filter pills. */
  departments?: readonly Department[];
}

/**
 * `B_Highlight` — Figma node 2940:13451
 *
 * Desktop (lg+): 3-up peek layout matching Figma's B.2_HIGHLIGHT KUDOS.
 *   - Header row: caption (24px bold white) + 1px divider + title row (57px gold)
 *   - Cards area: 3 cards × 528px, gap-6, left/right gradient overlays with
 *     80×80 prev/next arrow buttons centred on each gradient.
 *   - Pagination row: 48×48 prev + "n/N" 28px bold #999 + 48×48 next, centred, gap-32.
 *
 * Mobile (below lg): single-card view — existing UX retained.
 *
 * Navigation is PAGE-based: each page shows 3 items. The middle card (index 1
 * within the page) is the "active" / highlighted one; the other two are
 * dimmed with opacity-70.
 */
export function HighlightCarousel({
  items,
  hashtags,
  departments,
}: HighlightCarouselProps) {
  const t = useTranslations('kudosBoard');
  const tCarousel = useTranslations('kudosBoard.carousel');

  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / CARDS_PER_PAGE));
  const [page, setPage] = useState(0);

  // Infinite loop — pressing prev on the first page wraps to the last
  // page, and next on the last page wraps to the first. Buttons stay
  // enabled at the boundaries so the loop is always traversable.
  const handlePrev = useCallback(() => {
    setPage((p) => (p - 1 + pageCount) % pageCount);
  }, [pageCount]);
  const handleNext = useCallback(() => {
    setPage((p) => (p + 1) % pageCount);
  }, [pageCount]);

  // Derive the 3 card slots for the current page
  const startIdx = page * CARDS_PER_PAGE;
  const pageItems = items.slice(startIdx, startIdx + CARDS_PER_PAGE);

  if (total === 0) {
    return (
      <section
        aria-labelledby="highlight-heading"
        className="flex flex-col gap-4 rounded-2xl border border-dashed border-[var(--color-divider)] bg-[var(--color-kudos-bg)] p-10 text-center"
      >
        <h2
          id="highlight-heading"
          className="font-bold uppercase tracking-wide text-[var(--color-primary)]"
          style={{ fontFamily: 'Montserrat', fontSize: '57px', lineHeight: '64px' }}
        >
          {t('sections.highlightTitle')}
        </h2>
        <p className="text-base text-[var(--color-text-on-dark)]/80">
          {t('empty.highlight')}
        </p>
      </section>
    );
  }

  const showPagination = pageCount > 1;

  return (
    <section
      aria-labelledby="highlight-heading"
      // Figma node 2940:13451 (B_Highlight): vertical gap 40px between
      // header, cards group, and pagination row. Using `gap-10` (40px)
      // on the flex column instead of per-child padding so the spacing
      // is uniform and matches the design's auto-layout gap.
      className="flex flex-col gap-10"
    >
      {/* ── Header row (B.2 / node 2940:13453) ── */}
      {/* The parent <main> already provides `lg:px-36` (144px each side),
          so the header content lands at the same x-coordinate as the
          Spotlight + All Kudos section headers (no extra padding here). */}
      <header className="flex flex-col gap-4">
        {/* Caption: 24px/32 Montserrat bold white, left-aligned */}
        <span
          className="font-bold text-white"
          style={{ fontFamily: 'Montserrat', fontSize: '24px', lineHeight: '32px' }}
        >
          {t('sections.highlightCaption')}
        </span>

        {/* Divider 1px #2E3940 */}
        <div className="h-px w-full bg-[#2E3940]" />

        {/* Title row: HIGHLIGHT KUDOS left, filter slot right */}
        <div className="flex items-center justify-between gap-8">
          <h2
            id="highlight-heading"
            className="font-bold text-[var(--color-primary)]"
            style={{
              fontFamily: 'Montserrat',
              fontSize: '57px',
              lineHeight: '64px',
              letterSpacing: '-0.25px',
            }}
          >
            {t('sections.highlightTitle')}
          </h2>
          {/* Right slot — Hashtag + Phòng ban filter pills.
              Hidden when consumer doesn't pass filter data (e.g. tests). */}
          {hashtags && departments ? (
            <div className="shrink-0">
              <FilterBar hashtags={hashtags} departments={departments} />
            </div>
          ) : (
            <div className="h-14 w-[302px] shrink-0" aria-hidden="true" />
          )}
        </div>
      </header>

      {/* ── Cards area (B.2_HIGHLIGHT KUDOS, node 2940:13461) ── */}
      {/* Full-bleed: extend to viewport edges so the 528px×3 cards
          (1584px + 48px gaps = 1632px) can render at full Figma size.
          Side cards naturally overflow ±96px past the viewport, hidden
          by overflow-hidden + the 400px gradient overlays. */}
      <div className="relative left-1/2 h-[525px] w-screen -translate-x-1/2 overflow-hidden">
        {/* ── Desktop 3-up layout — justify-center so the middle card
            sits on the viewport's vertical axis ── */}
        <div className="hidden lg:flex h-full w-full items-center justify-center gap-6">
          {pageItems.map((item, idx) => {
            const isActive = idx === 1 || pageItems.length === 1;
            return (
              <div
                key={item.id}
                className="shrink-0"
                style={{ width: '528px' }}
              >
                <HighlightCard kudos={item} isActive={isActive} />
              </div>
            );
          })}
        </div>

        {/* ── Mobile single-card layout ── */}
        <div className="flex lg:hidden h-full w-full items-center justify-center px-4">
          {pageItems.length > 0 && (
            <div className="w-full max-w-xl">
              <HighlightCard kudos={pageItems[Math.floor(pageItems.length / 2)]} isActive />
            </div>
          )}
        </div>

        {/* ── Left gradient overlay + prev arrow (B.2.1) ── */}
        {showPagination && (
          <div
            className="absolute inset-y-0 left-0 hidden lg:flex items-center"
            style={{
              width: '400px',
              background:
                'linear-gradient(90deg, #00101A 50%, rgba(255,255,255,0.00) 100%)',
            }}
          >
            <button
              type="button"
              onClick={handlePrev}
              aria-label={tCarousel('prev')}
              data-testid="highlight-prev-overlay"
              className="ml-[80px] flex h-20 w-20 items-center justify-center rounded bg-transparent text-white transition-opacity"
            >
              <span aria-hidden="true" className="text-4xl leading-none">‹</span>
            </button>
          </div>
        )}

        {/* ── Right gradient overlay + next arrow (B.2.2) ──
            Per Figma node 2940:13467 (Frame 527) — the 80×80 arrow sits
            180px from the gradient's left edge (1040 + 180 = 1220 in the
            1440 frame). Right-margin 140px = 400 - 180 - 80 reaches the
            same position from the gradient's right edge. */}
        {showPagination && (
          <div
            className="absolute inset-y-0 right-0 hidden lg:flex items-center justify-end"
            style={{
              width: '400px',
              background:
                'linear-gradient(270deg, #00101A 50%, rgba(255,255,255,0.00) 100%)',
            }}
          >
            <button
              type="button"
              onClick={handleNext}
              aria-label={tCarousel('next')}
              data-testid="highlight-next-overlay"
              className="mr-[140px] flex h-20 w-20 items-center justify-center rounded bg-transparent text-white transition-opacity"
            >
              <span aria-hidden="true" className="text-4xl leading-none">›</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Pagination row (B.5_slide, node 2940:13471) ── */}
      {/* Full 1440 width, flex-row centred, gap-32 */}
      <div className="flex w-full items-center justify-center gap-8">
        {/* B.5.1 prev — 48×48, transparent */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label={tCarousel('prev')}
          data-testid="highlight-prev"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-transparent text-white transition-opacity"
        >
          <span aria-hidden="true" className="text-2xl leading-none">‹</span>
        </button>

        {/* B.5.2 — page indicator: 28px/36 Montserrat bold #999 */}
        <div
          aria-live="polite"
          data-testid="highlight-indicator"
          className="tabular-nums font-bold"
          style={{
            fontFamily: 'Montserrat',
            fontSize: '28px',
            lineHeight: '36px',
            color: '#999999',
          }}
        >
          {tCarousel('page', { current: page + 1, total: pageCount })}
        </div>
        <span className="sr-only" aria-live="polite">
          {tCarousel('pageLiveRegion', { current: page + 1, total: pageCount })}
        </span>

        {/* B.5.3 next — 48×48, transparent */}
        <button
          type="button"
          onClick={handleNext}
          aria-label={tCarousel('next')}
          data-testid="highlight-next"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-transparent text-white transition-opacity"
        >
          <span aria-hidden="true" className="text-2xl leading-none">›</span>
        </button>
      </div>
    </section>
  );
}
