'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { KudosCard } from './kudos-card';
import { parseBoardUrlState, serializeBoardUrlState } from '@/lib/kudos-board/url-state';
import type { KudosCard as KudosCardData, PaginatedKudos } from '@/types/kudos';

interface AllKudosFeedProps {
  /** First batch fetched server-side. */
  initial: PaginatedKudos;
}

type LoadMoreResponse = PaginatedKudos;

async function fetchNextBatch({
  cursor,
  limit,
  hashtag,
  department,
  signal,
}: {
  cursor: string;
  limit: number;
  hashtag: string | null;
  department: string | null;
  signal?: AbortSignal;
}): Promise<LoadMoreResponse> {
  const params = serializeBoardUrlState({ hashtag, department });
  params.set('cursor', cursor);
  params.set('limit', String(limit));
  const response = await fetch(`/api/kudos?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Kudos feed request failed (${response.status})`);
  }
  return (await response.json()) as LoadMoreResponse;
}

/**
 * `C_All kudos` feed — renders the list of `KudosCard`s plus a manual
 * `Load more` button at the bottom. The button hides when the server
 * reports the feed is exhausted (`nextCursor === null`). Per the
 * revamped Q7 (spec, 2026-05-12), the accumulator state lives in this
 * component and is NOT serialised to the URL.
 *
 * Pagination is cursor-based — each batch carries an opaque
 * `nextCursor` that the client passes back on the next request. The
 * client never parses the cursor.
 *
 * Filter changes are signalled by the parent re-mounting this component
 * via React `key={filterCacheKey(...)}` — that resets the accumulator
 * cleanly without an effect.
 */
export function AllKudosFeed({ initial }: AllKudosFeedProps) {
  const t = useTranslations('kudosBoard');
  const tFeed = useTranslations('kudosBoard.feed');
  const params = useSearchParams();
  const { show } = useToast();

  const [items, setItems] = useState<KudosCardData[]>(initial.items);
  const [nextCursor, setNextCursor] = useState<string | null>(initial.nextCursor);
  const [isLoading, setIsLoading] = useState(false);

  const limit = initial.limit;
  const hasMore = nextCursor !== null;

  const loadMore = useCallback(async () => {
    if (isLoading || nextCursor === null) return;
    setIsLoading(true);
    const filter = parseBoardUrlState(params);
    try {
      const next = await fetchNextBatch({
        cursor: nextCursor,
        limit,
        hashtag: filter.hashtag,
        department: filter.department,
      });
      setItems((prev) => {
        // De-duplicate by id in case the server returned an overlapping batch
        // (e.g. a Kudos pushed up by a recent like during the user's session).
        const seen = new Set(prev.map((k) => k.id));
        return [...prev, ...next.items.filter((k) => !seen.has(k.id))];
      });
      setNextCursor(next.nextCursor);
    } catch (error) {
      console.error('[AllKudosFeed] load more failed', error);
      show(tFeed('loadFailed'), { tone: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, limit, nextCursor, params, show, tFeed]);

  if (items.length === 0) {
    return (
      <div
        className="rounded-[var(--radius-kudos-card,16px)] border border-dashed border-[var(--color-divider)] bg-[var(--color-kudos-bg)] p-12 text-center text-[var(--color-text-on-dark)]/80"
        data-testid="all-kudos-empty"
      >
        <p className="text-base">{t('empty.allKudos')}</p>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="all-kudos-heading"
      className="flex flex-col gap-6"
    >
      <h2 id="all-kudos-heading" className="sr-only">
        {t('sections.allKudosTitle')}
      </h2>
      <ul className="flex flex-col gap-6">
        {items.map((kudos) => (
          <li key={kudos.id}>
            <KudosCard kudos={kudos} />
          </li>
        ))}
      </ul>
      {hasMore ? (
        <div className="flex justify-center pt-4">
          <Button
            variant="secondary"
            size="md"
            type="button"
            onClick={loadMore}
            disabled={isLoading}
            aria-busy={isLoading}
            aria-controls="all-kudos-heading"
            data-testid="all-kudos-load-more"
          >
            {isLoading ? tFeed('loading') : tFeed('loadMore')}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
