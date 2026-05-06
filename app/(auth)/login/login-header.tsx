import Image from 'next/image';

// Header (Figma node 662:14391)
// - 1440 × 80, py-3 px-36, bg var(--color-header-bg), flex row space-between
// - Logo wrapper 52×56 (left), Language switcher 108×56 (right)
export function LoginHeader() {
  return (
    <header
      className="
        relative z-10 flex h-20 w-full items-center justify-between
        bg-[var(--color-header-bg)] px-6 py-3 sm:px-12 lg:px-36
      "
    >
      {/* mms_A.1_Logo — 52×56 wrapper, 52×48 image */}
      <div className="flex h-14 w-[52px] items-center">
        <Image
          src="/assets/login/logos/saa-logo.png"
          alt="Sun Annual Awards 2025"
          width={52}
          height={48}
          priority
        />
      </div>

      {/* mms_A.2_Language — 108×56 button: pad 16, gap 2, radius 4 */}
      <div
        className="
          flex h-14 w-[108px] items-center justify-between gap-0.5
          rounded p-4 cursor-default
        "
        aria-label="Ngôn ngữ hiện tại: Tiếng Việt"
      >
        {/* Frame 485 — 53×24, flex row gap-1 */}
        <div className="flex h-6 w-[53px] items-center gap-1">
          <Image
            src="/assets/login/icons/flag-vn.svg"
            alt=""
            width={24}
            height={24}
            aria-hidden="true"
          />
          {/* VN text: Montserrat 16/24 weight 700, letter-spacing 0.15px, white */}
          <span
            className="
              text-base leading-6 font-bold tracking-[0.15px]
              text-[var(--color-text-on-dark)]
            "
          >
            VN
          </span>
        </div>
        <Image
          src="/assets/login/icons/chevron-down.svg"
          alt=""
          width={24}
          height={24}
          aria-hidden="true"
        />
      </div>
    </header>
  );
}
