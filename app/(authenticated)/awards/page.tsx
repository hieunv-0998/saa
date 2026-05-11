import Image from 'next/image';
import { createClient } from '@/lib/supabase/server';
import { getProfileRole } from '@/lib/auth/profile';
import { getUnreadCount } from '@/lib/notifications/repository';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter, HOMEPAGE_FOOTER_NAV } from '@/components/layout/site-footer';
import { FloatingWidget } from '@/components/layout/floating-widget';
import { KudosPromo } from '@/components/promotions/kudos-promo';
import { AwardsHero } from './_components/awards-hero';
import { AwardsCatalogue } from './_components/awards-catalogue';

// Awards Information page (/awards) — Figma frame zFYDgyj_pD (node 313:8436)
// Server Component shell. Auth is enforced by middleware; we still resolve
// auth state here to drive the header (notification badge, account menu).
// Tolerates Supabase being unreachable in dev — falls back to safe defaults.
export default async function AwardsInformationPage() {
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
    // Supabase unreachable — middleware would normally have redirected
    // unauthenticated users, so we render anyway with safe defaults.
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* Background keyvisual + gradient cover, behind everything */}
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

      <main
        id="main"
        className="
          relative z-10 flex flex-1 flex-col items-center
          gap-16 px-6 py-16 sm:gap-24 sm:px-12 sm:py-24
          lg:gap-30 lg:px-36
        "
      >
        <AwardsHero />
        <AwardsCatalogue />
        <KudosPromo />
      </main>

      <SiteFooter nav={HOMEPAGE_FOOTER_NAV} />
      <FloatingWidget />
    </div>
  );
}
