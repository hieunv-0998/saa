import { useTranslations } from 'next-intl';

// Footer (Figma node 662:14447 mms_D_Footer)
// - 1440 wide, py-10 px-[90px], border-top 1px var(--color-divider)
// - flex space-between items-center; single child centered
// - Text: Montserrat Alternates 16/24 700, white
export function LoginFooter() {
  const tFooter = useTranslations('footer');
  const year = new Date().getFullYear();

  return (
    <footer
      className="
        relative z-10 mt-auto w-full
        border-t border-[var(--color-divider)]
        flex items-center justify-center
        py-6 px-6 sm:py-10 sm:px-[90px]
      "
    >
      <p
        className="
          font-[family-name:var(--font-montserrat-alt)]
          text-base leading-6 font-bold
          text-[var(--color-text-on-dark)]
          text-center
        "
      >
        {tFooter('copyright', { year })}
      </p>
    </footer>
  );
}
