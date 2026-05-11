import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Countdown } from '@/components/countdown/countdown';
import { ROUTES } from '@/lib/routes';
import { getEventConfig } from '@/lib/content/event';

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

// Hero (Figma node 2167:9031 Frame 487)
// - 1224×596, flex col gap-10 (40px) — three blocks:
//   1. Frame 482: 1224×200 → Root Further Logo (451×200, aspect 115/51)
//   2. Frame 523: 1224×256 col gap-4 (16px)
//        - B1 Countdown (1224×176)
//        - B2 Event info (637×64 col gap-2)
//             • Frame 522 (637×32 row gap-15): date · venue (gold value + white label)
//             • Live-stream copy (637×24, 16/24 700 ls 0.5 white)
//   3. B3 CTA pair (570×60 row gap-10):
//        • ABOUT AWARDS (276×60 bg-primary text-primary-fg radius-8)
//        • ABOUT KUDOS  (auto×60 bg-secondary border-border text-white radius-8)
export function Hero() {
  const tHero = useTranslations('homepage.hero');
  const tEvent = useTranslations('event');
  const event = getEventConfig();
  const targetMs = event.startsAt ? event.startsAt.getTime() : null;

  return (
    <section
      aria-label="Sun Annual Awards 2025 hero"
      className="
        relative z-10 flex w-full max-w-[1224px] flex-col items-start gap-10
      "
    >
      {/* Block 1 — Root Further hero artwork */}
      <div className="flex w-full">
        <div className="relative h-auto w-full max-w-[451px] aspect-[115/51]">
          <Image
            src="/assets/homepage/images/root-further.png"
            alt="Root Further"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 451px"
            className="object-contain object-left"
          />
        </div>
      </div>

      {/* Block 2 — Countdown + Event info */}
      <div className="flex w-full max-w-[1224px] flex-col items-start gap-4">
        <Countdown targetMs={targetMs} />

        <div className="flex w-full max-w-[637px] flex-col items-start gap-2">
          {/* Row 1: date · venue, gap 60 */}
          <div className="flex flex-wrap items-center gap-6 sm:gap-[60px]">
            <p className="flex items-baseline gap-2">
              <span className="text-base/6 font-bold tracking-[0.15px] text-[var(--color-text-on-dark)]">
                {tEvent('timeLabel')}
              </span>
              <span className="text-2xl/8 font-bold text-[var(--color-primary)]">
                {event.dateValue ?? '--/--/----'}
              </span>
            </p>
            <p className="flex items-baseline gap-2">
              <span className="text-base/6 font-bold tracking-[0.15px] text-[var(--color-text-on-dark)]">
                {tEvent('venueLabel')}
              </span>
              <span className="text-2xl/8 font-bold text-[var(--color-primary)]">
                {tEvent('venue')}
              </span>
            </p>
          </div>

          {/* Row 2: live-stream copy */}
          <p className="text-base/6 font-bold tracking-[0.5px] text-[var(--color-text-on-dark)]">
            {tEvent('liveStreamNote')}
          </p>
        </div>
      </div>

      {/* Block 3 — CTAs */}
      <div className="flex flex-wrap items-start gap-4 sm:gap-10">
        <Link
          href={ROUTES.awardsInformation}
          className="
            inline-flex h-[60px] items-center justify-center gap-2 rounded-lg
            bg-[var(--color-primary)] px-6 py-4
            text-[22px] leading-7 font-bold text-[var(--color-primary-fg)]
            transition-colors duration-150 ease-in-out
            hover:bg-[var(--color-primary-hover)]
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-[var(--color-primary)]
          "
        >
          {tHero('ctaAbout')}
          <ArrowUpRightIcon className="text-[var(--color-primary-fg)]" />
        </Link>

        <Link
          href={ROUTES.sunKudos}
          className="
            inline-flex h-[60px] items-center justify-center gap-2 rounded-lg
            border border-[var(--color-border)]
            bg-[var(--color-button-secondary-bg)] px-6 py-4
            text-[22px] leading-7 font-bold text-[var(--color-text-on-dark)]
            transition-colors duration-150 ease-in-out
            hover:bg-[var(--color-button-secondary-hover)]
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-[var(--color-primary)]
          "
        >
          {tHero('ctaKudos')}
          <ArrowUpRightIcon className="text-[var(--color-text-on-dark)]" />
        </Link>
      </div>
    </section>
  );
}
