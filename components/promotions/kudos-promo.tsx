import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ROUTES } from '@/lib/routes';

// D1 Sun* Kudos promo (Figma node 3390:10349 mms_D1_Sunkudos)
// - 1224×500 outer; inner SunKudos group 1120×500, rounded-2xl, bg #0F0F0F
//   + image overlay (kudos-bg.png)
// - D2 content (left, 457×408 col gap-8):
//     • Eyebrow "Phong trào ghi nhận" 24/32 700 white
//     • Title "Sun* Kudos" 57/64 700 ls -0.25 gold
//     • Description 16/24 700 ls 0.5 justified white (whitespace-pre-line)
//     • Chi tiết button 126×56 padding 16 gap 8 radius 4 bg gold + arrow icon
// - KUDOS wordmark group (top-right, 364×72): rendered as PNG image per
//   design-style.md Note 2 (default — avoid SVN-Gotham webfont licensing).

function ArrowUpRightIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

export function KudosPromo() {
  const t = useTranslations('kudos');

  return (
    <section
      aria-labelledby="kudos-heading"
      className="w-full max-w-[1224px]"
    >
      <div
        className="
          relative w-full max-w-[1120px] mx-auto overflow-hidden rounded-2xl
          bg-[var(--color-kudos-bg)]
          min-h-[500px]
        "
      >
        {/* Decorative background image (full opacity — the artwork carries
            the prominent KUDOS curve in the right half) */}
        <Image
          src="/assets/homepage/images/kudos-bg.png"
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 1120px"
          className="object-cover"
        />

        {/* KUDOS wordmark + glyph (right side, vertically centered) */}
        <div className="
          pointer-events-none absolute z-10 hidden
          right-6 top-1/2 w-[364px] -translate-y-1/2
          sm:flex sm:right-12 lg:right-16
          items-center justify-end
        ">
          <Image
            src="/assets/homepage/logos/kudos-logo-wordmark.png"
            alt={t('wordmarkAlt')}
            width={364}
            height={75}
            className="h-auto w-full max-w-[364px] object-contain"
            priority={false}
          />
        </div>

        {/* D2 Content (left column) */}
        <div className="
          relative z-10
          flex w-full max-w-[457px] flex-col gap-8
          px-6 py-12 sm:px-12 sm:py-12 lg:px-16 lg:py-12
        ">
          <div className="flex flex-col gap-4">
            <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">
              {t('label')}
            </p>

            <h2
              id="kudos-heading"
              className="
                text-[40px] leading-[48px] tracking-[-0.25px] font-bold
                text-[var(--color-primary)]
                sm:text-[48px] sm:leading-[56px]
                lg:text-[57px] lg:leading-[64px]
              "
            >
              {t('title')}
            </h2>

            <p className="
              whitespace-pre-line
              text-base/6 font-bold tracking-[0.5px] text-justify
              text-[var(--color-text-on-dark)]
            ">
              {t('description')}
            </p>
          </div>

          <Link
            href={ROUTES.sunKudos}
            className="
              inline-flex h-14 w-fit items-center gap-2 rounded
              bg-[var(--color-primary)] px-4 py-4
              text-base/6 font-bold tracking-[0.15px] text-[var(--color-primary-fg)]
              transition-colors duration-150
              hover:bg-[var(--color-primary-hover)]
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-[var(--color-primary)]
            "
          >
            {t('detailsCta')}
            <ArrowUpRightIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}
