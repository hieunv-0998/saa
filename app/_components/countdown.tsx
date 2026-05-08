'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';

// Countdown (Figma node 2167:9035 mms_B1_Countdown time)
// - Outer 1224×176, flex col gap-4
// - Subtitle "Coming soon" 24/32 700 white
// - Tile row 429×128, gap-10 (40px), 3 tiles of 116×128
//   Each tile: flex col gap-3.5 (14px), digit row 116×82 + label 24/32 700 white
// Tick rate: 60s (Q14 default — 60s-from-mount). Past target → 00 00 00 + hide subtitle.
//
// Uses `useSyncExternalStore` to subscribe to the wall clock — the server
// snapshot is `null` so the SSR pass renders the `--` fallback and the
// client takes over after hydration without a hydration mismatch.

interface CountdownProps {
  targetMs: number | null;
}

interface Parts {
  days: number;
  hours: number;
  minutes: number;
  expired: boolean;
}

const TICK_MS = 60_000;

function subscribe(cb: () => void): () => void {
  const id = setInterval(cb, TICK_MS);
  return () => clearInterval(id);
}

function getClientSnapshot(): number {
  return Date.now();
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

export function Countdown({ targetMs }: CountdownProps) {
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

  return (
    <div className="flex w-full max-w-[1224px] flex-col items-start gap-4">
      {showSubtitle && (
        <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">
          {tHero('comingSoon')}
        </p>
      )}

      <div className="flex items-center gap-6 sm:gap-10">
        <CountdownTile value={days} label={t('days')} />
        <CountdownTile value={hours} label={t('hours')} />
        <CountdownTile value={minutes} label={t('minutes')} />
      </div>
    </div>
  );
}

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
