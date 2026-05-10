import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { NavLink } from './nav-link';
import { ROUTES } from '@/lib/routes';

// Site header (Figma node 2167:9091 mms_A1_Header)
// - 1512×80, padding 12 144, bg --color-header-bg, justify-between
// - Left cluster Frame 488 (606×56, gap 64): Logo 52×48 + Frame 476 (gap 24, 3 nav)
// - Right cluster Frame 482 (220×56, gap 16): Bell + Lang + Account
//
// MVP: render only logo + 3 NavLinks + LanguageSwitcher (no auth-only items).
// Bell + AccountMenu land in US4/US5.
//
// IMPORTANT: header MUST be `relative z-30` so the language switcher's
// listbox dropdown stays clickable above <main>/<footer> at z-10.
export function SiteHeader() {
  const t = useTranslations('header');

  return (
    <header
      className="
        relative z-30 flex h-20 w-full items-center justify-between
        bg-[var(--color-header-bg)] px-6 py-3 sm:px-12 lg:px-36
      "
    >
      {/* Left cluster: logo + primary nav */}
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

      {/* Right cluster: language switcher (auth-only items deferred to US4/US5) */}
      <div className="flex items-center gap-4">
        <LanguageSwitcher />
      </div>
    </header>
  );
}
