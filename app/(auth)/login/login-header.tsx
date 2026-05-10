import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/layout/language-switcher';

// Header (Figma node 662:14391)
// - 1440 × 80, py-3 px-36, bg var(--color-header-bg), flex row space-between
// - Logo wrapper 52×56 (left), Language switcher 108×56 (right — interactive)
//
// IMPORTANT: header MUST sit above <main> in the stacking order so the
// LanguageSwitcher's listbox dropdown (which extends below the header)
// remains clickable. Both <main> and <footer> are `relative z-10`; the
// listbox is `absolute z-20` inside the header. If the header drops to
// the same z-tier (z-10), <main> intercepts pointer events on the
// dropdown overflow region and mouse selection breaks. Keep header at
// `z-30` (or any value strictly greater than the main/footer tier).
export function LoginHeader() {
  const t = useTranslations('login');

  return (
    <header
      className="
        relative z-30 flex h-20 w-full items-center justify-between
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
