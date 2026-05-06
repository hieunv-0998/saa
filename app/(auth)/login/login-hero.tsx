import Image from 'next/image';
import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { LoginButton } from './login-button';

// Hero (Figma node 662:14393 mms_B_Bìa)
// - 1440 × 845, py-24 px-36, flex column gap-30 (120px)
//   inner Frame 487: max-w-[1152px], flex col gap-20 (80px) justify-center
//   - mms_B.1_Key Visual: gap-6 col, 1152 × 200, contains Root Further (451×200)
//   - Frame 550: w-[496px] pl-4 col gap-6
//     - B.2 text: 480×80, Montserrat 20/40 weight 700, tracking 0.5px, #FFF
//     - mms_B.3_Login: 305×60, py-4 px-6, rounded-lg, gap-2, bg-primary
//       label Montserrat 22/28 weight 700, dark text on gold
export function LoginHero() {
  const t = useTranslations('login');

  return (
    <main
      className="
        relative z-10 flex flex-1 flex-col items-start
        gap-12 px-6 py-12 sm:gap-16 sm:px-12 sm:py-16
        lg:gap-30 lg:px-36 lg:py-24
      "
    >
      {/* Frame 487 — inner column, justify-center */}
      <div className="flex w-full max-w-[1152px] flex-col justify-center gap-12 sm:gap-16 lg:gap-20">
        {/* mms_B.1_Key Visual */}
        <div className="flex flex-col gap-6">
          <div className="relative h-auto w-full max-w-[451px] aspect-[115/51]">
            <Image
              src="/assets/login/images/root-further.png"
              alt="Root Further"
              fill
              priority
              className="object-contain object-left"
              sizes="(max-width: 768px) 100vw, 451px"
            />
          </div>
        </div>

        {/* Frame 550 — text + button column */}
        <div className="flex w-full max-w-[496px] flex-col gap-6 pl-0 sm:pl-4">
          <p
            className="
              text-base leading-7 font-bold tracking-[0.5px]
              text-[var(--color-text-on-dark)]
              sm:text-xl sm:leading-10
            "
          >
            {t('hero.line1')}
            <br />
            {t('hero.line2')}
          </p>

          {/* mms_B.3_Login — Client island (`useSearchParams` requires Suspense) */}
          <Suspense fallback={<LoginButtonSkeleton />}>
            <LoginButton />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

function LoginButtonSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[60px] w-[305px] max-w-full rounded-lg bg-[var(--color-primary)] opacity-50"
    />
  );
}
