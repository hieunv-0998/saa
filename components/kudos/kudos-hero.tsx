import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ComposeCta } from './compose-cta';
import { SearchSunnerCta } from './search-sunner-cta';

/**
 * `A_KV Kudos` + `Button chuc nang` — the Sun* Kudos board hero.
 *
 * Layout (per Figma frame MaZUn5xHXZ, nodes 2940:13436 + 2940:13448):
 *
 *   - Top group "A_KV Kudos" (1152×160, left-aligned, gap 10px)
 *       * h1 "Hệ thống ghi nhận và cảm ơn" — 36px Montserrat bold,
 *         line-height 44px, color #FFEA9E (gold), left-aligned
 *       * KUDOS wordmark (593×104)
 *   - 64px vertical gap to CTA row
 *   - CTA row "Button chuc nang" (left-aligned, gap 32px)
 *       * A.1 Write Kudos pill — flex ratio 738
 *       * Tìm kiếm Sunner pill — flex ratio 381
 *     Ratios from Figma widths (738px : 381px ≈ 2 : 1).
 *
 * The keyvisual background uses the centered-100vw trick to paint
 * edge-to-edge regardless of parent padding (see the absolute div
 * below). Negative top values extend the keyvisual behind the
 * SiteHeader.
 */
export function KudosHero() {
  const t = useTranslations('kudosBoard');
  return (
    <header className="relative flex w-full flex-col items-start gap-12 text-left sm:gap-16">
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -z-10 overflow-hidden
          -top-36 bottom-0 left-1/2 w-screen -translate-x-1/2
          sm:-top-44
        "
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
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: 'var(--gradient-cover-homepage)' }}
        />
      </div>

      {/* A_KV Kudos — caption + KUDOS wordmark, left-aligned, gap 10px */}
      <div className="flex w-full flex-col items-start gap-2.5">
        <h1
          className="
            font-bold text-[var(--color-primary)]
            text-3xl leading-tight
            lg:text-[36px] lg:leading-[44px]
          "
        >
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
      </div>

      {/* Button chuc nang — 738 : 381 ratio at sm+, stacked on mobile */}
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:gap-8">
        <div className="w-full sm:basis-0 sm:grow-[738]">
          <ComposeCta />
        </div>
        <div className="w-full sm:basis-0 sm:grow-[381]">
          <SearchSunnerCta />
        </div>
      </div>
    </header>
  );
}
