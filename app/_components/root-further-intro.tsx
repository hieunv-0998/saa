import { useTranslations } from 'next-intl';

// B4 Root Further intro card (Figma node 3204:10152 Frame 486)
// - 1152×1219, padding 120 104, radius 8, gap 32, flex col items-center
// - Three text blocks (5001:14827 mms_B4_content):
//   1. Paragraph 1 — Montserrat 24/32 700 white justified
//   2. Italic quote (English line + Vietnamese line) — 20/32 700 center white
//   3. Paragraph 2 — 24/32 700 white justified
// - Renders the long-form Vietnamese intro that frames the SAA 2025 theme.
export function RootFurtherIntro() {
  const t = useTranslations('homepage.rootFurther');

  return (
    <section
      aria-labelledby="root-further-heading"
      className="
        flex w-full max-w-[1152px] flex-col items-center gap-8
        rounded-lg px-6 py-12 sm:px-12 sm:py-20 lg:px-26 lg:py-30
      "
    >
      <h2 id="root-further-heading" className="sr-only">
        Root Further
      </h2>

      <p className="
        whitespace-pre-line
        text-base/7 font-bold text-justify text-[var(--color-text-on-dark)]
        sm:text-xl/8 lg:text-2xl/8
      ">
        {t('paragraph1')}
      </p>

      <em className="
        block w-full text-center not-italic
        text-base/7 font-bold text-[var(--color-text-on-dark)]
        sm:text-lg/8 lg:text-xl/8
      ">
        <span className="block italic">{t('quoteEn')}</span>
        <span className="block italic">{t('quoteVi')}</span>
      </em>

      <p className="
        whitespace-pre-line
        text-base/7 font-bold text-justify text-[var(--color-text-on-dark)]
        sm:text-xl/8 lg:text-2xl/8
      ">
        {t('paragraph2')}
      </p>
    </section>
  );
}
