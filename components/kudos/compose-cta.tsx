'use client';

import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

/**
 * `A.1_Button ghi nhận` — pill-shaped input that opens the Viết Kudo
 * modal. The modal itself is lazy-loaded so the TipTap editor stack
 * (~80–120 KB gzipped of TipTap + StarterKit + remark/rehype) only
 * lands in the bundle when the user actually clicks the trigger.
 * Live-board cold-load is unaffected per plan.md §Dependencies Final
 * (bundle posture).
 *
 * `ssr: false` because TipTap requires the browser DOM; rendering it
 * server-side would hard-error.
 */
const WriteKudoModal = dynamic(
  () =>
    import('./write-kudo-modal/write-kudo-modal').then(
      (mod) => mod.WriteKudoModal,
    ),
  { ssr: false },
);

export function ComposeCta() {
  const t = useTranslations('kudosBoard');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex h-12 w-full items-center gap-3 rounded-[var(--radius-kudos-pill,9999px)] border border-[var(--color-kudos-input-border)] bg-[var(--color-kudos-input-bg)] px-4 text-left text-sm text-[var(--color-text-on-dark)]/80 transition-colors duration-150 ease-in-out hover:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        data-testid="a1-compose-cta"
        aria-haspopup="dialog"
      >
        <Image
          src="/assets/sun-kudos/icons/pen.svg"
          alt=""
          width={20}
          height={20}
          className="opacity-80"
        />
        <span className="flex-1 truncate">{t('composePlaceholder')}</span>
      </button>
      <WriteKudoModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
