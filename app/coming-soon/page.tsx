import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Countdown } from '@/components/countdown/countdown';
import { getEventConfig } from '@/lib/content/event';

// Countdown — Prelaunch page (Figma node 2268:35127)
// Frame: 1512×1077, dark background (#00101A) with a key-visual image,
// a darkening gradient cover, and a centered Vietnamese caption above
// three LED-style countdown tiles.
//
// The screen is deliberately display-only — no header, footer, or
// interactive controls. The countdown logic is fully delegated to
// <Countdown variant="prelaunch" />; this file just composes the
// background, cover, caption, and live region around it.
//
// This page intentionally does NOT import any auth/Supabase code so it
// renders identically regardless of session state (spec FR-009, US4).
//
// TR-005 source consistency: `getEventConfig` is imported from the same module
// the Homepage hero uses (@/lib/content/event). Both screens therefore read
// `NEXT_PUBLIC_EVENT_STARTS_AT` through the same helper — a divergence here
// would be a P1 bug. Don't fork the helper.
export default async function ComingSoonPage() {
  const config = getEventConfig();
  const targetMs = config.startsAt?.getTime() ?? null;
  const t = await getTranslations('countdown');

  return (
    <main className="relative flex min-h-screen w-full overflow-hidden bg-[var(--color-bg)]">
      {/* Background key visual (Figma node 2268:35129) */}
      <Image
        src="/assets/countdown/images/background.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="z-0 object-cover"
      />

      {/* Cover overlay (Figma node 2268:35130) — darken-from-bottom gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(18deg, #00101A 15.48%, rgba(0, 18, 29, 0.46) 52.13%, rgba(0, 19, 32, 0.00) 63.41%)',
        }}
      />

      {/* Content container (Figma node 2268:35131 "Bìa") */}
      <div className="relative z-20 flex w-full flex-col items-center justify-center gap-15 px-6 py-24 sm:px-36">
        <Countdown
          targetMs={targetMs}
          variant="prelaunch"
          subtitle={
            <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)] text-center sm:text-[36px] sm:leading-12">
              {t('prelaunchCaption')}
            </p>
          }
          liveRegion
        />
      </div>
    </main>
  );
}
