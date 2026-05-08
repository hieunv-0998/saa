import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { NavLink } from './nav-link';
import { ROUTES } from '@/lib/routes';

// Site footer (Figma node 5001:14800 mms_7_Footer)
// - 1512 wide, padding 40 90, border-top 1px --color-divider, justify-between
// - Left cluster Frame 488 (971×64, gap 80, row): Logo 69×64 + Frame 476 (4 nav, gap 48)
// - Right: copyright text Montserrat Alt 16/24 700 white
//
// Two-mode: Login passes `nav={undefined}` → centred copyright variant;
// Homepage passes nav items → space-between variant.

export interface FooterNavItem {
  href: string;
  labelKey: 'aboutSaa' | 'awardsInformation' | 'sunKudos' | 'standards';
}

interface SiteFooterProps {
  nav?: FooterNavItem[];
}

export const HOMEPAGE_FOOTER_NAV: FooterNavItem[] = [
  { href: ROUTES.home, labelKey: 'aboutSaa' },
  { href: ROUTES.awardsInformation, labelKey: 'awardsInformation' },
  { href: ROUTES.sunKudos, labelKey: 'sunKudos' },
  { href: '#tieu-chuan-chung', labelKey: 'standards' },
];

export function SiteFooter({ nav }: SiteFooterProps) {
  const tFooter = useTranslations('footer');
  const tHeader = useTranslations('header');
  const year = '2025';

  if (!nav) {
    return (
      <footer
        className="
          relative z-10 mt-auto w-full
          border-t border-[var(--color-divider)]
          flex items-center justify-center
          py-6 px-6 sm:py-10 sm:px-[90px]
        "
      >
        <p className="font-montserrat-alt text-base/6 font-bold text-center text-[var(--color-text-on-dark)]">
          {tFooter('copyright', { year })}
        </p>
      </footer>
    );
  }

  return (
    <footer
      className="
        relative z-10 mt-auto w-full
        border-t border-[var(--color-divider)]
        flex flex-col items-center justify-between gap-6
        py-6 px-6 sm:py-10 sm:px-[90px]
        lg:flex-row
      "
    >
      <div className="flex flex-col items-center gap-6 lg:flex-row lg:gap-20">
        <Link
          href={ROUTES.home}
          aria-label={tHeader('logoAlt')}
          className="flex h-16 w-[69px] items-center"
        >
          <Image
            src="/assets/homepage/logos/saa-logo-footer.png"
            alt={tHeader('logoAlt')}
            width={69}
            height={64}
          />
        </Link>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-2 lg:gap-12"
        >
          {nav.map(({ href, labelKey }) => (
            <NavLink key={`${href}-${labelKey}`} href={href} variant="footer">
              {tFooter(`nav.${labelKey}`)}
            </NavLink>
          ))}
        </nav>
      </div>

      <p className="font-montserrat-alt text-base/6 font-bold text-center text-[var(--color-text-on-dark)]">
        {tFooter('copyright', { year })}
      </p>
    </footer>
  );
}
