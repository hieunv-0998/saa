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

// Figma B.7_Spotlight: ticker rows fade out toward the top. Indexed by
// distance from the bottom row — bottom two rows are fully opaque, then
// 0.7 / 0.5 / 0.3 / 0.1 as we walk upward. Sources: 2940:14230 (1.0),
// 3004:15995 (1.0), 3004:15996 (0.7), 3004:15997 (0.5), 3004:15998
// (0.3), 3004:15999 (0.1).
const FADE_FROM_BOTTOM = [1, 1, 0.7, 0.5, 0.3, 0.1];

function rowOpacity(rowIndex: number, total: number): number {
  const fromBottom = total - 1 - rowIndex;
  return FADE_FROM_BOTTOM[fromBottom] ?? 0.1;
}

/**
 * `B.7` activity ticker — `HH:MMPM <Sunner> đã nhận được một Kudos mới`
 * rendered in an `aria-live="polite"` region. Only the most recent
 * `visibleCap` rows are rendered so the strip height stays constant.
 * Announcements are throttled by the underlying live region (browser
 * + AT batch within ~5 s) — no per-row debouncing needed at the DOM.
 * Newest row sits at the bottom (Figma layout); older rows fade out
 * as they age upward.
 */
export function ActivityTicker({
  rows,
  visibleCap = DEFAULT_VISIBLE_CAP,
}: ActivityTickerProps) {
  const t = useTranslations('kudosBoard.spotlight');
  // `rows` is newest-first; reverse so the newest renders at the BOTTOM
  // and the oldest visible row sits at the TOP (matches Figma fade).
  const visible = rows.slice(0, visibleCap).reverse();

  return (
    <div
      role="region"
      aria-label={t('tickerAria')}
      // Per Figma B.7_Spotlight (rows 3004:15999, 3004:15998, 3004:15997,
      // 3004:15996, 3004:15995, 2940:14230): the ticker is a stack of 6
      // flat TEXT nodes directly on the spotlight canvas — no background,
      // no padding, no blur, no rounded container.
      className="flex flex-col gap-0"
      data-testid="activity-ticker"
    >
      <ul aria-live="polite" className="flex flex-col gap-0">
        {visible.map((row, i) => (
          <li
            key={row.id}
            // Figma 2940:14230: Montserrat 14px / 20 Bold, color #FFF,
            // letter-spacing 0.1px. Timestamp + sentence rendered inline.
            className="flex items-center gap-2 font-[Montserrat] text-[14px] font-bold leading-[20px] tracking-[0.1px] text-white"
            style={{ opacity: rowOpacity(i, visible.length) }}
          >
            <time
              dateTime={row.occurredAt}
              className="tabular-nums"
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
