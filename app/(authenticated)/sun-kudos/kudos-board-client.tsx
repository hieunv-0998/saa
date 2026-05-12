'use client';

import { AllKudosFeed } from '@/components/kudos/all-kudos-feed';
import type { PaginatedKudos } from '@/types/kudos';

interface KudosBoardClientProps {
  feed: PaginatedKudos;
}

/**
 * Client wrapper for the Sun* Kudos board's interactive sections.
 *
 * In this MVP slice it just composes the All Kudos feed (US9). As
 * subsequent stories ship (Highlight carousel, Spotlight, sidebar,
 * leaderboards) they will be slotted into this wrapper alongside
 * the feed.
 */
export function KudosBoardClient({ feed }: KudosBoardClientProps) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-12">
      <AllKudosFeed initial={feed} />
    </div>
  );
}
