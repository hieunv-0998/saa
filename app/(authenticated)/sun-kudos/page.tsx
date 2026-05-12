import Image from 'next/image';
import { redirect } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getProfileRole } from '@/lib/auth/profile';
import { getUnreadCount } from '@/lib/notifications/repository';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter, HOMEPAGE_FOOTER_NAV } from '@/components/layout/site-footer';
import { FloatingWidget } from '@/components/layout/floating-widget';
import { getAllKudosPage } from '@/lib/kudos/queries';
import {
  KUDOS_PAGE_SIZE_DEFAULT,
  paginationParamsSchema,
} from '@/lib/kudos/validation';
import { KudosBoardClient } from './kudos-board-client';

// Sun* Kudos Live board (/sun-kudos) — Figma frame MaZUn5xHXZ.
// Server Component. Auth gate is enforced by middleware; we still resolve
// auth state here to drive the shared header (notification badge, account
// menu) and to pass viewerId to data hydration.
//
// In this MVP slice the page renders the All Kudos feed (US9). Subsequent
// stories (Highlight carousel, Spotlight, sidebar, leaderboards) will be
// slotted into KudosBoardClient alongside the feed.

interface SunKudosPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SunKudosPage({ searchParams }: SunKudosPageProps) {
  const raw = await searchParams;
  const parsed = paginationParamsSchema.safeParse({
    page: raw.page,
    limit: raw.limit,
  });
  const requestedPage = parsed.success ? parsed.data.page : 1;
  const limit = parsed.success ? parsed.data.limit : KUDOS_PAGE_SIZE_DEFAULT;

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

  // Fetch the requested page; if the user asked for an out-of-range page
  // (e.g. via a stale bookmark), redirect to the clamped page so the URL
  // matches what we render.
  const feed = await getAllKudosPage({
    page: requestedPage,
    limit,
    viewerId,
  });
  if (feed.totalPages > 0 && feed.page !== requestedPage) {
    const safe = new URLSearchParams();
    if (feed.page > 1) safe.set('page', String(feed.page));
    const qs = safe.toString();
    redirect(qs ? `/sun-kudos?${qs}` : '/sun-kudos');
  }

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
        <KudosBoardClient feed={feed} />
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
