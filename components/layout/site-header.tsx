import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { NavLink } from './nav-link';
import { AccountMenu } from './account-menu';
import { NotificationBell } from './notification-bell';
import { MobileNavToggle } from './mobile-nav-toggle';
import { ROUTES } from '@/lib/routes';
import type { ProfileRole } from '@/lib/auth/profile';

// Site header (Figma node 2167:9091 mms_A1_Header).
// - Left cluster:  logo + 3 NavLinks
// - Right cluster: bell + LanguageSwitcher + account menu
//
// Bell + account icon are auth-only (FR-010). The Server Component above
// (app/page.tsx) decides what to pass:
//   • user === null  → render only the language switcher
//   • user !== null  → render bell + lang + account menu
//
// IMPORTANT: header MUST be `relative z-30` so the language switcher's
// listbox + the bell/account popovers stay clickable above <main>/<footer>
// at z-10.

interface SiteHeaderProps {
  isAuthenticated?: boolean;
  role?: ProfileRole;
  unreadCount?: number;
}

export function SiteHeader({
  isAuthenticated = false,
  role = 'regular',
  unreadCount = 0,
}: SiteHeaderProps) {
  const t = useTranslations('header');

  return (
    <header
      className="relative z-30 w-full bg-[var(--color-header-bg)]"
    >
      {/* Inner row capped at 1440 + centered so the header content
          aligns with main's content at wide viewports. The outer
          <header> stays full-width so its bg paints edge-to-edge. */}
      <div
        className="
          mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between
          px-6 py-3 sm:px-12 lg:px-36
        "
      >
        {/* Left cluster: logo + desktop primary nav */}
        <div className="flex items-center gap-8 lg:gap-16">
          <Link
            href={ROUTES.home}
            className="flex h-12 w-[52px] items-center"
            aria-label={t('logoAlt')}
          >
            <Image
              src="/assets/homepage/logos/saa-logo-header.png"
              alt={t('logoAlt')}
              width={52}
              height={48}
              priority
            />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-2 lg:flex lg:gap-6"
          >
            <NavLink href={ROUTES.home}>{t('nav.aboutSaa')}</NavLink>
            <NavLink href={ROUTES.awardsInformation}>
              {t('nav.awardsInformation')}
            </NavLink>
            <NavLink href={ROUTES.sunKudos}>{t('nav.sunKudos')}</NavLink>
          </nav>
        </div>

        {/* Right cluster: bell (auth-only) + lang switcher + account (auth-only)
            + mobile-only hamburger. The hamburger is rendered last so the
            collapsed sheet's `top-full` anchors against the header's bottom. */}
        <div className="flex items-center gap-4">
          {isAuthenticated && <NotificationBell unreadCount={unreadCount} />}
          <LanguageSwitcher />
          {isAuthenticated && <AccountMenu role={role} />}
          <MobileNavToggle />
        </div>
      </div>
    </header>
  );
}
