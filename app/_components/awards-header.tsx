import { useTranslations } from 'next-intl';

// C1 Awards section header (Figma node 2167:9069 mms_C1_Header Giải thưởng)
// - 1224×129, flex col gap 16
// - Caption row: "Sun* annual awards 2025" 24/32 700 white left
// - Divider: 1224×1 #2E3940 (--color-divider)
// - Title row Frame 488 (1224×64, gap 32, row align-center):
//     • Title: "Hệ thống giải thưởng" 57/64 700 ls -0.25 gold (--color-primary)
// - Optional description (per design-style.md C1 note): 16/24 weight 400 ls 0.5 white
export function AwardsHeader() {
  const t = useTranslations('homepage.awardsHeader');

  return (
    <header className="flex w-full max-w-[1224px] flex-col items-start gap-4">
      <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">
        {t('caption')}
      </p>

      <hr
        aria-hidden="true"
        className="m-0 h-px w-full border-0 bg-[var(--color-divider)]"
      />

      <div className="flex w-full flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
        <h2
          className="
            text-[40px] leading-[48px] tracking-[-0.25px] font-bold
            text-[var(--color-primary)]
            sm:text-[48px] sm:leading-[56px]
            lg:text-[57px] lg:leading-[64px]
          "
        >
          {t('title')}
        </h2>

        <p
          className="
            text-base/6 font-normal tracking-[0.5px]
            text-[var(--color-text-on-dark)]
            lg:max-w-[491px]
          "
        >
          {t('description')}
        </p>
      </div>
    </header>
  );
}
