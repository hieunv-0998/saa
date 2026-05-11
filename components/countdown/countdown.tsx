'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

// Countdown
//
// Hero variant (Figma node 2167:9035, default): 3 tiles of 116×128 with bold
//   yellow digit text. Used by the Homepage hero.
// Prelaunch variant (Figma frame 2268:35138): 3 tiles of 175×192 with each
//   2-digit value rendered as two side-by-side 77×123 glassmorphic LED cards
//   (gold border + backdrop blur), white "Digital Numbers" digit at 73.7px,
//   36px white label below. Used by the /coming-soon page.
//
// Both variants share the same tick logic, fallback handling, expired freeze,
// optional aria-live announcement, and visibilitychange resync.
//
// Tick rate: 60s. Past target → 00 00 00 + hide subtitle.
//
// Uses `useSyncExternalStore` to subscribe to the wall clock — the server
// snapshot is `null` so the SSR pass renders the `--` fallback and the client
// takes over after hydration without a hydration mismatch. The subscribe path
// also listens for `visibilitychange` so a backgrounded tab resyncs
// immediately on return-to-visible (FR-003 for the Prelaunch page).

interface CountdownProps {
  targetMs: number | null;
  // Override the default "Coming soon" subtitle.
  // - undefined (default) → renders homepage.hero.comingSoon in the default <p>.
  // - ReactNode → renders that node directly, no outer <p> wrapper.
  // - null → suppresses the subtitle entirely.
  // The showSubtitle gate (hide once expired) applies on top of all three modes.
  subtitle?: ReactNode | null;
  // When true, render a visually-hidden aria-live="polite" element that announces
  // the remaining time via `countdown.liveRegionTemplate` (raw integers, not zero-padded).
  // Suppressed when parts === null (don't announce "-- days").
  liveRegion?: boolean;
  // Visual treatment.
  //   'hero'      — Homepage hero: 116×128 tiles, plain bold digit text.
  //   'prelaunch' — /coming-soon page: 175×192 tiles, LED-card digit pair.
  variant?: 'hero' | 'prelaunch';
}

interface Parts {
  days: number;
  hours: number;
  minutes: number;
  expired: boolean;
}

const TICK_MS = 60_000;

// Module-level cached wall-clock snapshot. `useSyncExternalStore` requires
// `getSnapshot` to return a stable value until the store mutates — returning
// `Date.now()` directly returns a new value on every call, which React detects
// as tearing and re-renders into an infinite loop. We refresh `snapshotMs`
// only when the subscribe callback should fire (interval tick OR
// visibilitychange to visible), and `getClientSnapshot` reads the cached value.
let snapshotMs: number = Date.now();

function subscribe(cb: () => void): () => void {
  // Refresh on each new mount so delayed hydration doesn't show a stale value.
  snapshotMs = Date.now();

  const tick = () => {
    snapshotMs = Date.now();
    cb();
  };
  const id = setInterval(tick, TICK_MS);
  const onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      tick();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  return () => {
    clearInterval(id);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}

function getClientSnapshot(): number {
  return snapshotMs;
}

function getServerSnapshot(): null {
  return null;
}

function partsFromMs(targetMs: number | null, nowMs: number): Parts | null {
  if (targetMs === null) return null;
  const diff = targetMs - nowMs;
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, expired: true };
  const minutes = Math.floor(diff / 60_000) % 60;
  const hours = Math.floor(diff / 3_600_000) % 24;
  const days = Math.floor(diff / 86_400_000);
  return { days, hours, minutes, expired: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function Countdown({
  targetMs,
  subtitle,
  liveRegion = false,
  variant = 'hero',
}: CountdownProps) {
  const t = useTranslations('countdown');
  const tHero = useTranslations('homepage.hero');

  const nowMs = useSyncExternalStore<number | null>(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const parts = nowMs === null ? null : partsFromMs(targetMs, nowMs);

  const showSubtitle = parts === null || !parts.expired;
  const fallback = t('fallback');
  const days = parts ? pad2(parts.days) : fallback;
  const hours = parts ? pad2(parts.hours) : fallback;
  const minutes = parts ? pad2(parts.minutes) : fallback;

  // Resolve the subtitle slot: undefined → default <p>; ReactNode → as-is; null → suppressed.
  const subtitleNode: ReactNode =
    subtitle !== undefined ? (
      subtitle
    ) : (
      <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">
        {tHero('comingSoon')}
      </p>
    );

  const isPrelaunch = variant === 'prelaunch';
  const TileComponent = isPrelaunch ? PrelaunchUnit : CountdownTile;
  const rowGapClass = isPrelaunch
    ? 'flex items-center gap-10 sm:gap-[60px]'
    : 'flex items-center gap-6 sm:gap-10';
  const containerClass = isPrelaunch
    ? 'flex w-full flex-col items-center gap-6'
    : 'flex w-full max-w-[1224px] flex-col items-start gap-4';

  return (
    <div className={containerClass}>
      {showSubtitle && subtitleNode !== null && subtitleNode}

      <div className={rowGapClass}>
        <TileComponent value={days} label={t('days')} />
        <TileComponent value={hours} label={t('hours')} />
        <TileComponent value={minutes} label={t('minutes')} />
      </div>

      {liveRegion && parts !== null && (
        <span className="sr-only" aria-live="polite">
          {t('liveRegionTemplate', {
            days: parts.days,
            hours: parts.hours,
            minutes: parts.minutes,
          })}
        </span>
      )}
    </div>
  );
}

// Hero variant: 116×128 tile, plain bold yellow digit text.
function CountdownTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex w-[116px] flex-col justify-center gap-3.5">
      <div className="flex h-[82px] items-center text-[64px] leading-[82px] font-bold text-[var(--color-primary)] tabular-nums tracking-tight">
        {value}
      </div>
      <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">
        {label}
      </p>
    </div>
  );
}

// Prelaunch variant: 175×192 unit with a row of 77×123 LED cards (one per
// character) above a 36px label. For a 2-character value like "05" or "--",
// renders two cards. For a longer value (e.g. "100" when DAYS exceeds 99 —
// see OQ-1 in spec.md), renders one card per character; the unit grows wider
// than the design's 175px. Acceptable for v1; OQ-1 will resolve the visual
// treatment if the launch window slips past 99 days.
function PrelaunchUnit({ value, label }: { value: string; label: string }) {
  const chars = value.split('');
  return (
    <div className="flex flex-col items-center justify-center gap-[21px] sm:w-[175px]">
      <div className="flex h-[82px] flex-row items-center gap-3 sm:h-[123px] sm:gap-[21px]">
        {chars.map((char, i) => (
          <LedDigitCard key={i} char={char} />
        ))}
      </div>
      <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)] sm:text-[36px] sm:leading-12">
        {label}
      </p>
    </div>
  );
}

// LED digit card: 77×123 glassmorphic card with a single digit centered.
// The "Digital Numbers" font is the design's chosen LED-style face; falls back
// to a monospace stack if the font file isn't loaded.
function LedDigitCard({ char }: { char: string }) {
  return (
    <div className="relative flex h-[82px] w-[52px] items-center justify-center overflow-hidden rounded-xl sm:h-[123px] sm:w-[77px]">
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-xl border-[0.75px] border-[var(--color-primary)] opacity-50 backdrop-blur-2xl"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0.1) 100%)',
        }}
      />
      <span
        className="relative font-bold tabular-nums text-[var(--color-text-on-dark)]"
        style={{
          fontFamily:
            '"Digital Numbers", "Courier New", ui-monospace, monospace',
          fontSize: 'clamp(48px, 8vw, 73.728px)',
          lineHeight: 1,
        }}
      >
        {char}
      </span>
    </div>
  );
}
