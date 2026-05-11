import { useTranslations } from 'next-intl';

// AwardsHero (Figma node 313:8453 "A_Title hệ thống giải thưởng")
// - 1152×129 container, flex col, gap 16
// - Top caption: "Sun* Annual Awards 2025" 24/32 weight 700 white, centered
// - Divider rectangle 1152×1px var(--color-divider)
// - Main title: "Hệ thống giải thưởng SAA 2025" 57/64 weight 700, gold,
//   letter-spacing -0.25, centered

export function AwardsHero() {
  const t = useTranslations('awardsInformation');
  return (
    <section
      aria-labelledby="awards-info-heading"
      className="flex w-full max-w-[1152px] flex-col items-stretch gap-4"
    >
      <p className="text-center text-2xl/8 font-bold text-[var(--color-text-on-dark)]">
        {t('captionTop')}
      </p>
      <div
        aria-hidden="true"
        className="h-px w-full bg-[var(--color-divider)]"
      />
      <div className="flex w-full items-center justify-center px-4">
        <h1
          id="awards-info-heading"
          className="
            text-center font-bold tracking-[-0.25px]
            text-[var(--color-primary)]
            text-[40px] leading-[48px]
            sm:text-[48px] sm:leading-[56px]
            lg:text-[57px] lg:leading-[64px]
          "
        >
          {t('titleMain')}
        </h1>
      </div>
    </section>
  );
}
