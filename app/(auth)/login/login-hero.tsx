import Image from 'next/image';

// Hero (Figma node 662:14393 mms_B_Bìa)
// - 1440 × 845, py-24 px-36, flex column gap-30 (120px)
//   inner Frame 487: max-w-[1152px], flex col gap-20 (80px) justify-center
//   - mms_B.1_Key Visual: gap-6 col, 1152 × 200, contains Root Further (451×200)
//   - Frame 550: w-[496px] pl-4 col gap-6
//     - B.2 text: 480×80, Montserrat 20/40 weight 700, tracking 0.5px, #FFF
//     - mms_B.3_Login: button 305×60, py-4 px-6 rounded-lg gap-2 bg-primary,
//       label Montserrat 22/28 weight 700 #00101A
export function LoginHero() {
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
        {/* mms_B.1_Key Visual — gap-6 col */}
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
          {/* B.2 content text */}
          <p
            className="
              text-base leading-7 font-bold tracking-[0.5px]
              text-[var(--color-text-on-dark)]
              sm:text-xl sm:leading-10
            "
          >
            Bắt đầu hành trình của bạn cùng SAA 2025.
            <br />
            Đăng nhập để khám phá!
          </p>

          {/* mms_B.3_Login — primary CTA (305×60, py-4 px-6, gap-2) */}
          <button
            type="button"
            className="
              inline-flex h-[60px] w-[305px] max-w-full items-center
              justify-start gap-2 whitespace-nowrap
              rounded-lg px-6 py-4
              bg-[var(--color-primary)] text-[var(--color-primary-fg)]
              font-bold text-[22px] leading-7
              transition-shadow transition-colors duration-150 ease-in-out
              hover:bg-[var(--color-primary-hover)]
              hover:shadow-[var(--shadow-button-hover)]
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-[var(--color-primary)]
              cursor-pointer
            "
          >
            <span>LOGIN With Google</span>
            <Image
              src="/assets/login/logos/google-icon.svg"
              alt=""
              width={24}
              height={24}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </main>
  );
}
