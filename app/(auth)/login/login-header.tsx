import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_META, type Locale } from '@/lib/i18n/config';

// Header (Figma node 662:14391)
// - 1440 × 80, py-3 px-36, bg var(--color-header-bg), flex row space-between
// - Logo wrapper 52×56 (left), Language switcher 108×56 (right)
export function LoginHeader() {
  const t = useTranslations('login');
  const locale = useLocale() as Locale;
  const meta = LOCALE_META[locale];

  return (
    <header
      className="
        relative z-10 flex h-20 w-full items-center justify-between
        bg-[var(--color-header-bg)] px-6 py-3 sm:px-12 lg:px-36
      "
    >
      <div className="flex h-14 w-[52px] items-center">
        <Image
          src="/assets/login/logos/saa-logo.png"
          alt={t('logo_alt')}
          width={52}
          height={48}
          priority
        />
      </div>

      {/* mms_A.2_Language — display-only for v1; full ARIA listbox lands in US3 */}
      <div
        className="
          flex h-14 w-[108px] items-center justify-between gap-0.5
          rounded p-4 cursor-default
        "
        aria-label={t('language.current', { locale: meta.label })}
      >
        <div className="flex h-6 w-[53px] items-center gap-1">
          <Image
            src={meta.flagAsset}
            alt=""
            width={24}
            height={24}
            aria-hidden="true"
          />
          <span
            className="
              text-base leading-6 font-bold tracking-[0.15px]
              text-[var(--color-text-on-dark)]
            "
          >
            {meta.label}
          </span>
        </div>
        <Image
          src="/assets/login/icons/chevron-down.svg"
          alt=""
          width={24}
          height={24}
          aria-hidden="true"
        />
      </div>
    </header>
  );
}
