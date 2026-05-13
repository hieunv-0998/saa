import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getProfileRole } from '@/lib/auth/profile';
import { getUnreadCount } from '@/lib/notifications/repository';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter, HOMEPAGE_FOOTER_NAV } from '@/components/layout/site-footer';
import { FloatingWidget } from '@/components/layout/floating-widget';
import {
  getActivityTicker,
  getAllKudosPage,
  getDepartments,
  getGiftLeaderboard,
  getHashtags,
  getHighlight,
  getMyStats,
  getSpotlight,
} from '@/lib/kudos/queries';
import { KUDOS_PAGE_SIZE_DEFAULT } from '@/lib/kudos/validation';
import { filterCacheKey } from '@/lib/kudos-board/url-state';
import { ComposeCta } from '@/components/kudos/compose-cta';
import { SearchSunnerCta } from '@/components/kudos/search-sunner-cta';
import { KudosBoardClient } from './kudos-board-client';
import type { MyStats } from '@/types/kudos';

// Sun* Kudos Live board (/sun-kudos) — Figma frame MaZUn5xHXZ.
// Server Component. Auth gate is enforced by middleware; we still resolve
// auth state here to drive the shared header (notification badge, account
// menu) and to pass viewerId to data hydration.
//
// Per resolved Q7 (revamped 2026-05-12), the All Kudos feed uses a manual
// `Load more` accumulator — this Server Component fetches only the FIRST
// batch (page=1); subsequent batches load client-side via GET /api/kudos.
// Filters (?hashtag, ?department) are deep-linkable; pagination is not.

interface SunKudosPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function paramAsString(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.length > 0) return value;
  return null;
}

export default async function SunKudosPage({ searchParams }: SunKudosPageProps) {
  const raw = await searchParams;
  const hashtagId = paramAsString(raw.hashtag);
  const departmentId = paramAsString(raw.department);

  // Resolve auth state — middleware ensures we're authenticated here, but
  // tolerate Supabase being unreachable in dev (matches awards page pattern).
  let isAuthenticated = false;
  let role: 'regular' | 'admin' = 'regular';
  let unreadCount = 0;
  let viewerId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      isAuthenticated = true;
      viewerId = data.user.id;
      const [resolvedRole, resolvedUnread] = await Promise.all([
        getProfileRole(data.user.id),
        getUnreadCount(data.user.id),
      ]);
      role = resolvedRole;
      unreadCount = resolvedUnread;
    }
  } catch {
    // Supabase unreachable — render with safe defaults.
  }

  // Server-prefetch every initial-render dataset in parallel. The All Kudos
  // FIRST batch goes here; subsequent batches go through GET /api/kudos when
  // the user clicks Load more in AllKudosFeed.
  const [
    feed,
    highlight,
    hashtags,
    departments,
    giftLeaderboard,
    statsResult,
    spotlight,
    activity,
  ] = await Promise.all([
    getAllKudosPage({
      cursor: null,
      limit: KUDOS_PAGE_SIZE_DEFAULT,
      hashtagId,
      departmentId,
      viewerId,
    }),
    getHighlight({
      hashtagId,
      departmentId,
      viewerId,
      limit: 5,
    }),
    getHashtags(),
    getDepartments(),
    getGiftLeaderboard({ limit: 10 }),
    viewerId
      ? getMyStats({ viewerId }).catch(() => null)
      : Promise.resolve(null),
    getSpotlight({ hashtagId, departmentId, limit: 500 }),
    getActivityTicker({ limit: 20 }),
  ]);
  const stats: MyStats | null = statsResult;
  const feedKey = filterCacheKey({ hashtag: hashtagId, department: departmentId });

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* Background keyvisual (shared with awards/homepage chrome) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1392px] overflow-hidden"
      >
        <Image
          src="/assets/sun-kudos/images/kv-background.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        <div
          className="absolute inset-x-0 top-0 h-[1480px]"
          style={{ background: 'var(--gradient-cover-homepage)' }}
        />
      </div>

      <SiteHeader
        isAuthenticated={isAuthenticated}
        role={role}
        unreadCount={unreadCount}
      />

      <main
        id="main"
        className="
          relative z-10 flex flex-1 flex-col items-center
          gap-16 px-6 py-16 sm:gap-24 sm:px-12 sm:py-24
          lg:gap-30 lg:px-36
        "
      >
        <KudosHero />
        {/*
          `key={feedKey}` re-mounts the board (and resets the load-more
          accumulator + filter combobox local state) whenever a filter
          changes, per the new Q7 contract.
        */}
        <KudosBoardClient
          key={feedKey}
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

// ---- Page-local components --------------------------------------------------

function KudosHero() {
  const t = useTranslations('kudosBoard');
  return (
    <header className="flex w-full max-w-3xl flex-col items-center gap-6 text-center">
      <h1 className="text-2xl font-bold sm:text-3xl">
        {t('heroTitle')}
      </h1>
      <Image
        src="/assets/sun-kudos/logos/kudos-wordmark.svg"
        alt={t('heroLogoAlt')}
        width={593}
        height={104}
        priority
        className="h-auto w-full max-w-[593px]"
      />
      {/*
        Dual CTA row — `Button chuc nang` (2940:13448). Write Kudos pill on
        the left (A.1), Search profile Sunner pill on the right (A.2).
      */}
      <div className="flex w-full max-w-2xl flex-col gap-3 sm:flex-row sm:gap-4">
        <div className="flex-1">
          <ComposeCta />
        </div>
        <div className="flex-1 sm:max-w-[280px]">
          <SearchSunnerCta />
        </div>
      </div>
    </header>
  );
}

// Override metadata so Search / share titles read "Sun* Kudos" instead of
// the global default.
export async function generateMetadata() {
  const t = await getTranslations('kudosBoard');
  return {
    title: `${t('sections.highlightCaption')} · Sun* Kudos`,
  };
}
