'use client';

import { useMemo } from 'react';
import { Button } from './button';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
  /** Window size (visible page links each side of current). Default 1. */
  siblingCount?: number;
  /** Localised labels. */
  labels?: {
    prev: string;
    next: string;
    page: (n: number) => string;
    summary: (page: number, total: number) => string;
  };
  className?: string;
}

const DOT = '…' as const;

/**
 * Builds a compact pagination range with ellipses: e.g.
 * `[1, '…', 4, 5, 6, '…', 20]`. Always includes first + last pages.
 */
function buildRange(
  page: number,
  totalPages: number,
  siblingCount: number,
): Array<number | typeof DOT> {
  if (totalPages <= 1) return [1];
  const range: Array<number | typeof DOT> = [];
  const left = Math.max(2, page - siblingCount);
  const right = Math.min(totalPages - 1, page + siblingCount);
  range.push(1);
  if (left > 2) range.push(DOT);
  for (let i = left; i <= right; i++) range.push(i);
  if (right < totalPages - 1) range.push(DOT);
  if (totalPages > 1) range.push(totalPages);
  return range;
}

const DEFAULT_LABELS: NonNullable<PaginationProps['labels']> = {
  prev: 'Previous page',
  next: 'Next page',
  page: (n) => `Page ${n}`,
  summary: (p, t) => `Page ${p} of ${t}`,
};

export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  labels = DEFAULT_LABELS,
  className,
}: PaginationProps) {
  const items = useMemo(
    () => buildRange(page, totalPages, siblingCount),
    [page, totalPages, siblingCount],
  );

  if (totalPages <= 1) return null;

  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <nav
      role="navigation"
      aria-label={labels.summary(page, totalPages)}
      className={['flex items-center justify-center gap-2', className]
        .filter(Boolean)
        .join(' ')}
    >
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={() => !prevDisabled && onPageChange(page - 1)}
        disabled={prevDisabled}
        aria-disabled={prevDisabled || undefined}
        aria-label={labels.prev}
      >
        ‹
      </Button>
      <ul className="flex items-center gap-1">
        {items.map((item, index) =>
          item === DOT ? (
            <li
              key={`dot-${index}`}
              aria-hidden="true"
              className="px-2 text-sm text-[var(--color-text-on-dark)]/50"
            >
              {DOT}
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                aria-current={item === page ? 'page' : undefined}
                aria-label={labels.page(item)}
                onClick={() => onPageChange(item)}
                className={[
                  'inline-flex h-9 min-w-9 items-center justify-center rounded px-2 text-sm font-bold',
                  item === page
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                    : 'text-[var(--color-text-on-dark)] hover:bg-[var(--color-button-secondary-bg)]',
                ].join(' ')}
              >
                {item}
              </button>
            </li>
          ),
        )}
      </ul>
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={() => !nextDisabled && onPageChange(page + 1)}
        disabled={nextDisabled}
        aria-disabled={nextDisabled || undefined}
        aria-label={labels.next}
      >
        ›
      </Button>
    </nav>
  );
}
