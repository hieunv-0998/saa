import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from './language-switcher';

// Header (Figma node 662:14391)
// - 1440 × 80, py-3 px-36, bg var(--color-header-bg), flex row space-between
// - Logo wrapper 52×56 (left), Language switcher 108×56 (right — interactive)
export function LoginHeader() {
  const t = useTranslations('login');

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

      <LanguageSwitcher />
    </header>
  );
}
