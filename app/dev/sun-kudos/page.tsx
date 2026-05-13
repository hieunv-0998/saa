import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter, HOMEPAGE_FOOTER_NAV } from '@/components/layout/site-footer';
import { FloatingWidget } from '@/components/layout/floating-widget';
import { KudosHero } from '@/components/kudos/kudos-hero';
import {
  mockGetActivityTicker,
  mockGetAllKudosPage,
  mockGetDepartments,
  mockGetGiftLeaderboard,
  mockGetHashtags,
  mockGetHighlight,
  mockGetMyStats,
  mockGetSpotlight,
} from '@/lib/kudos/mock-data';
import { KUDOS_PAGE_SIZE_DEFAULT } from '@/lib/kudos/validation';
import { KudosBoardClient } from '@/app/(authenticated)/sun-kudos/kudos-board-client';

/**
 * TEMP dev-only preview of the Sun* Kudos Live board for visual-diff
 * iteration via /momorph-implement-design. Uses lib/kudos/mock-data
 * fixtures so no Supabase session is required. Delete or gate behind a
 * NODE_ENV check before merging anything that depends on this route.
 */
export default function SunKudosDevPreview() {
  const viewerId = 'dev-viewer';
  const feed = mockGetAllKudosPage({
    cursor: null,
    limit: KUDOS_PAGE_SIZE_DEFAULT,
    viewerId,
  });
  const highlight = mockGetHighlight({ viewerId, limit: 5 });
  const hashtags = mockGetHashtags();
  const departments = mockGetDepartments();
  const stats = mockGetMyStats({ viewerId });
  const giftLeaderboard = mockGetGiftLeaderboard({ limit: 10 });
  const spotlight = mockGetSpotlight({ limit: 500 });
  const activity = mockGetActivityTicker({ limit: 20 });

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <SiteHeader isAuthenticated role="regular" unreadCount={3} />

      <main
        id="main"
        className="
          relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center
          gap-16 px-6 py-16 sm:gap-24 sm:px-12 sm:py-24
          lg:gap-30 lg:px-36
        "
      >
        <KudosHero />
        <KudosBoardClient
          feed={feed}
          highlight={highlight}
          hashtags={hashtags}
          departments={departments}
          stats={stats}
          giftLeaderboard={giftLeaderboard}
          spotlight={spotlight}
          activity={activity}
        />
      </main>

      <SiteFooter nav={HOMEPAGE_FOOTER_NAV} />
      <FloatingWidget />
    </div>
  );
}
