'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useClipboard } from '@/hooks/use-clipboard';
import { useToast } from '@/components/ui/toast';
import type { KudosCard } from '@/types/kudos';

interface KudosCardActionsProps {
  kudos: KudosCard;
  /** Override the link target written to the clipboard (defaults to /sun-kudos/<id>). */
  detailHref?: string;
  className?: string;
  /**
   * Local-state heart toggle (US4 stubs — real mutation lands in Phase 6).
   * Returns the new state so the parent can sync optimistic UI; if absent,
   * the toggle is wired purely as a visual local-state toggle.
   */
  onToggleLike?: (next: boolean) => void;
}

/**
 * Heart count + heart toggle + Copy Link button — the `C.4_Button` action
 * bar that appears on every Kudos card. The heart is disabled when the
 * viewer is the sender (FR-014). The toggle is currently a visual
 * optimistic-state hold; the real `POST /api/kudos/:id/like` wiring lands
 * in US4 / Phase 6.
 */
export function KudosCardActions({
  kudos,
  detailHref,
  className,
  onToggleLike,
}: KudosCardActionsProps) {
  const t = useTranslations('kudosBoard');
  const tCard = useTranslations('kudosBoard.card');
  const tToast = useTranslations('kudosBoard.toast');
  const { copy, supported } = useClipboard();
  const { show } = useToast();
  const [liked, setLiked] = useState(kudos.viewerHasLiked);
  const [count, setCount] = useState(kudos.likeCount);

  const isSender = kudos.viewerIsSender;
  const handleHeartClick = () => {
    if (isSender) return;
    const nextLiked = !liked;
    setLiked(nextLiked);
    setCount((prev) => prev + (nextLiked ? 1 : -1));
    onToggleLike?.(nextLiked);
  };

  const handleCopyClick = async () => {
    const href =
      detailHref ??
      (typeof window !== 'undefined'
        ? `${window.location.origin}/sun-kudos/${kudos.id}`
        : `/sun-kudos/${kudos.id}`);
    if (!supported) {
      show(tToast('clipboardUnavailable'), { tone: 'error' });
      return;
    }
    const ok = await copy(href);
    if (ok) {
      show(tToast('linkCopied'), { tone: 'success' });
    } else {
      show(tToast('clipboardUnavailable'), { tone: 'error' });
    }
  };

  return (
    <div
      className={[
        'flex items-center justify-between gap-3 border-t border-[var(--color-kudos-card-muted)]/15 pt-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        onClick={handleHeartClick}
        disabled={isSender}
        aria-pressed={liked}
        aria-label={liked ? tCard('unlikeAria') : tCard('likeAria')}
        title={isSender ? tCard('ownKudosTooltip') : undefined}
        className={[
          'inline-flex items-center gap-2 rounded px-2 py-1 text-base font-bold transition-colors duration-150 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
          isSender
            ? 'cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[var(--color-button-secondary-bg)]',
          liked
            ? 'text-[var(--color-kudos-heart-active)]'
            : 'text-[var(--color-kudos-heart-inactive)]',
        ].join(' ')}
      >
        <Image
          src="/assets/sun-kudos/icons/heart.svg"
          alt=""
          width={24}
          height={24}
          className={liked ? '' : 'opacity-70'}
        />
        <span aria-hidden="true" className="tabular-nums">
          {count}
        </span>
        <span className="sr-only">{tCard('likeCountAria', { count })}</span>
      </button>
      <button
        type="button"
        onClick={handleCopyClick}
        aria-label={tCard('copyLink')}
        className="inline-flex items-center gap-2 rounded px-3 py-1.5 text-sm font-bold text-[var(--color-kudos-card-fg)] transition-colors duration-150 ease-in-out hover:bg-[var(--color-button-secondary-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        <Image
          src="/assets/sun-kudos/icons/copy-link.svg"
          alt=""
          width={20}
          height={20}
        />
        <span aria-hidden="true">{tCard('copyLink')}</span>
      </button>
      {/*
        `t` is imported to confirm i18n wiring; consumers may surface
        additional copies from the same namespace later (e.g., "View details"
        on Highlight cards).
      */}
      <span className="sr-only">{t('card.viewDetails')}</span>
    </div>
  );
}
