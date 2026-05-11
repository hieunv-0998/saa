import Image from 'next/image';
import { createClient } from '@/lib/supabase/server';
import { getProfileRole } from '@/lib/auth/profile';
import { getUnreadCount } from '@/lib/notifications/repository';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter, HOMEPAGE_FOOTER_NAV } from '@/components/layout/site-footer';
import { FloatingWidget } from '@/components/layout/floating-widget';
import { Hero } from './_components/hero';
import { RootFurtherIntro } from './_components/root-further-intro';
import { AwardsHeader } from './_components/awards-header';
import { AwardsGrid } from './_components/awards-grid';
import { KudosPromo } from '@/components/promotions/kudos-promo';

// Homepage SAA (Figma frame 2167:9026)
// Server Component — calls getUser() once and passes auth-derived props
// down to <SiteHeader>. Tolerant of Supabase being unreachable in dev:
// catches and falls back to the unauthenticated render.
export default async function HomePage() {
  let isAuthenticated = false;
  let role: 'regular' | 'admin' = 'regular';
  let unreadCount = 0;

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      isAuthenticated = true;
      const [resolvedRole, resolvedUnread] = await Promise.all([
        getProfileRole(data.user.id),
        getUnreadCount(data.user.id),
      ]);
      role = resolvedRole;
      unreadCount = resolvedUnread;
    }
  } catch {
    // Supabase unreachable — render the public Homepage.
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* Background layer — keyvisual + gradient cover, behind everything */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1392px] overflow-hidden"
      >
        <Image
          src="/assets/homepage/images/keyvisual-homepage.png"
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

      {/* Bìa — main content wrapper. 96px vertical padding, 144px gutter at desktop. */}
      <main
        className="
          relative z-10 flex flex-1 flex-col items-center
          gap-16 px-6 py-16 sm:gap-24 sm:px-12 sm:py-24
          lg:gap-30 lg:px-36
        "
      >
        <Hero />
        <RootFurtherIntro />
        <section className="flex w-full max-w-[1224px] flex-col gap-12 lg:gap-20">
          <AwardsHeader />
          <AwardsGrid />
        </section>
        <KudosPromo />
      </main>

      <SiteFooter nav={HOMEPAGE_FOOTER_NAV} />
      <FloatingWidget />
    </div>
  );
}
