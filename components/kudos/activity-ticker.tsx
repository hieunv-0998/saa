'use client';

import { useTranslations } from 'next-intl';
import { formatTickerTimestamp } from '@/lib/kudos/format';
import type { ActivityRow } from '@/types/kudos';

interface ActivityTickerProps {
  rows: readonly ActivityRow[];
  /** Visible row cap (FIFO). Default 6 per the plan §FR-009a contract. */
  visibleCap?: number;
}

const DEFAULT_VISIBLE_CAP = 6;

/**
 * `B.7` activity ticker — `HH:MMPM <Sunner> đã nhận được một Kudos mới`
 * rendered in an `aria-live="polite"` region. Only the most recent
 * `visibleCap` rows are rendered so the strip height stays constant.
 * Announcements are throttled by the underlying live region (browser
 * + AT batch within ~5 s) — no per-row debouncing needed at the DOM.
 */
export function ActivityTicker({
  rows,
  visibleCap = DEFAULT_VISIBLE_CAP,
}: ActivityTickerProps) {
  const t = useTranslations('kudosBoard.spotlight');
  const visible = rows.slice(0, visibleCap);

  return (
    <div
      role="region"
      aria-label={t('tickerAria')}
      className="flex flex-col gap-1 rounded bg-[var(--color-kudos-overlay-bg)] p-3"
      data-testid="activity-ticker"
    >
      <ul aria-live="polite" className="flex flex-col gap-1">
        {visible.map((row) => (
          <li
            key={row.id}
            className="flex items-center gap-2 text-xs text-[var(--color-text-on-dark)]/90"
          >
            <time
              dateTime={row.occurredAt}
              className="font-bold text-[var(--color-primary)] tabular-nums"
            >
              {formatTickerTimestamp(row.occurredAt)}
            </time>
            <span className="truncate">
              {t('tickerRow', {
                time: '',
                name: row.recipientName,
              })
                .replace(/^\s+/, '')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
