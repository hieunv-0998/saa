'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { HighlightCard } from './highlight-card';
import { Button } from '@/components/ui/button';
import type { KudosCard as KudosCardData } from '@/types/kudos';

interface HighlightCarouselProps {
  items: readonly KudosCardData[];
}

/**
 * `B.2_HIGHLIGHT KUDOS` carousel. Renders up to 5 cards with the active
 * card centred + emphasised and the flanking cards faded. Prev/Next arrows
 * (B.2.1 / B.2.2 + the duplicate B.5.1 / B.5.3 controls below the indicator)
 * are bound to the same `index` state — both control surfaces operate the
 * carousel together. The indicator (B.5.2) is rendered as a `n/N` text in
 * an `aria-live="polite"` region so screen readers announce slide changes.
 */
export function HighlightCarousel({ items }: HighlightCarouselProps) {
  const t = useTranslations('kudosBoard');
  const tCarousel = useTranslations('kudosBoard.carousel');
  const [index, setIndex] = useState(0);

  const total = items.length;
  const canPrev = index > 0;
  const canNext = index < total - 1;

  const handlePrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);
  const handleNext = useCallback(() => {
    setIndex((i) => Math.min(total - 1, i + 1));
  }, [total]);

  if (total === 0) {
    return (
      <section
        aria-labelledby="highlight-heading"
        className="flex flex-col gap-4 rounded-[var(--radius-kudos-card,16px)] border border-dashed border-[var(--color-divider)] bg-[var(--color-kudos-bg)] p-10 text-center"
      >
        <h2
          id="highlight-heading"
          className="text-sm font-bold uppercase tracking-wide text-[var(--color-primary)]"
        >
          {t('sections.highlightTitle')}
        </h2>
        <p className="text-base text-[var(--color-text-on-dark)]/80">
          {t('empty.highlight')}
        </p>
      </section>
    );
  }

  const active = items[index];

  return (
    <section
      aria-labelledby="highlight-heading"
      className="flex flex-col items-center gap-6"
    >
      <header className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs uppercase tracking-wide text-[var(--color-text-on-dark)]/70">
          {t('sections.highlightCaption')}
        </span>
        <h2
          id="highlight-heading"
          className="text-2xl font-bold text-[var(--color-primary)]"
        >
          {t('sections.highlightTitle')}
        </h2>
      </header>

      <div className="flex w-full items-center justify-center gap-4">
        <Button
          variant="ghost"
          size="md"
          type="button"
          onClick={handlePrev}
          disabled={!canPrev}
          aria-label={tCarousel('prev')}
          data-testid="highlight-prev"
        >
          <span aria-hidden="true">‹</span>
        </Button>
        <div className="flex w-full max-w-xl flex-1">
          <HighlightCard kudos={active} isActive />
        </div>
        <Button
          variant="ghost"
          size="md"
          type="button"
          onClick={handleNext}
          disabled={!canNext}
          aria-label={tCarousel('next')}
          data-testid="highlight-next"
        >
          <span aria-hidden="true">›</span>
        </Button>
      </div>

      <div
        aria-live="polite"
        className="text-sm font-bold text-[var(--color-text-on-dark)]/80 tabular-nums"
        data-testid="highlight-indicator"
      >
        {tCarousel('page', { current: index + 1, total })}
      </div>
      <span className="sr-only" aria-live="polite">
        {tCarousel('pageLiveRegion', { current: index + 1, total })}
      </span>
    </section>
  );
}
