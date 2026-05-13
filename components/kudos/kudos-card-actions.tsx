'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useClipboard } from '@/hooks/use-clipboard';
import { useToast } from '@/components/ui/toast';
import type { KudosCard, ToggleLikeResult } from '@/types/kudos';

interface KudosCardActionsProps {
  kudos: KudosCard;
  /** Override the link target written to the clipboard (defaults to /sun-kudos/<id>). */
  detailHref?: string;
  className?: string;
  /**
   * Optional notification hook for the parent — fires after the server has
   * confirmed the toggle. Useful when the consumer wants to invalidate
   * adjacent caches (e.g. Highlight ranking).
   */
  onLikeConfirmed?: (next: ToggleLikeResult) => void;
}

/**
 * Heart count + heart toggle + Copy Link button — the `C.4_Button` action
 * bar that appears on every Kudos card.
 *
 * Heart toggle (US4 / FR-013):
 *   - Sender-disabled per FR-014.
 *   - Optimistic update on click; the count/heart state flips immediately.
 *   - POST /api/kudos/:id/like (or DELETE for unlike) is called; on a 4xx
 *     or network failure, the optimistic state is rolled back and an
 *     error toast surfaces.
 *   - On success the server-reported likeCount is reconciled (handles
 *     special-day +2 / refund-by-credit_amount drift).
 *   - Duplicate clicks while a request is in flight are ignored.
 */
export function KudosCardActions({
  kudos,
  detailHref,
  className,
  onLikeConfirmed,
}: KudosCardActionsProps) {
  const t = useTranslations('kudosBoard');
  const tCard = useTranslations('kudosBoard.card');
  const tToast = useTranslations('kudosBoard.toast');
  const tFeed = useTranslations('kudosBoard.feed');
  const { copy, supported } = useClipboard();
  const { show } = useToast();
  const [liked, setLiked] = useState(kudos.viewerHasLiked);
  const [count, setCount] = useState(kudos.likeCount);
  const [isToggling, setIsToggling] = useState(false);

  const isSender = kudos.viewerIsSender;

  const handleHeartClick = useCallback(async () => {
    if (isSender || isToggling) return;
    const previousLiked = liked;
    const previousCount = count;
    const nextLiked = !previousLiked;
    setLiked(nextLiked);
    setCount((prev) => prev + (nextLiked ? 1 : -1));
    setIsToggling(true);
    try {
      const response = await fetch(`/api/kudos/${kudos.id}/like`, {
        method: nextLiked ? 'POST' : 'DELETE',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`like toggle failed (${response.status})`);
      }
      const result = (await response.json()) as ToggleLikeResult;
      // Server may report a different count (special-day adjustment, race
      // with another viewer). Reconcile from server truth.
      setLiked(result.liked);
      setCount(result.likeCount);
      onLikeConfirmed?.(result);
    } catch (error) {
      console.error('[KudosCardActions] toggle like failed', error);
      setLiked(previousLiked);
      setCount(previousCount);
      show(tFeed('loadFailed'), { tone: 'error' });
    } finally {
      setIsToggling(false);
    }
  }, [
    count,
    isSender,
    isToggling,
    kudos.id,
    liked,
    onLikeConfirmed,
    show,
    tFeed,
  ]);

  const handleCopyClick = useCallback(async () => {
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
  }, [copy, detailHref, kudos.id, show, supported, tToast]);

  return (
    <div
      className={[
        'flex items-center justify-between gap-6',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* C.4.1_Hearts — heart icon 32×32 + count 24px bold */}
      <button
        type="button"
        onClick={handleHeartClick}
        disabled={isSender || isToggling}
        aria-pressed={liked}
        aria-busy={isToggling}
        aria-label={liked ? tCard('unlikeAria') : tCard('likeAria')}
        title={isSender ? tCard('ownKudosTooltip') : undefined}
        data-testid="kudos-card-like-button"
        className={[
          'inline-flex items-center gap-1 rounded transition-colors duration-150 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
          isSender || isToggling
            ? 'cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[var(--color-button-secondary-bg)]',
          liked
            ? 'text-[var(--color-kudos-heart-active)]'
            : 'text-[var(--color-kudos-heart-inactive)]',
        ].join(' ')}
      >
        <span aria-hidden="true" className="text-2xl font-bold leading-8 tabular-nums text-[var(--color-kudos-card-fg)]">
          {count}
        </span>
        <Image
          src="/assets/sun-kudos/icons/heart.svg"
          alt=""
          width={32}
          height={32}
          className={liked ? '' : 'opacity-70'}
        />
        <span className="sr-only">{tCard('likeCountAria', { count })}</span>
      </button>

      {/* C.4.2_Copy link button — 145×56 pill, link icon 24×24 */}
      <button
        type="button"
        onClick={handleCopyClick}
        aria-label={tCard('copyLink')}
        className="inline-flex h-14 w-[145px] flex-shrink-0 items-center gap-1 rounded px-4 text-base font-bold leading-6 tracking-[0.15px] text-[var(--color-kudos-card-fg)] transition-colors duration-150 ease-in-out hover:bg-[var(--color-button-secondary-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
      >
        <span aria-hidden="true">{tCard('copyLink')}</span>
        <Image
          src="/assets/sun-kudos/icons/copy-link.svg"
          alt=""
          width={24}
          height={24}
        />
      </button>
      {/*
        Surface "View details" copy for the screen reader on Highlight
        cards; consumers add an actual visible link there. Kept here so
        the live region announces the action when the user TABs through.
      */}
      <span className="sr-only">{t('card.viewDetails')}</span>
    </div>
  );
}
