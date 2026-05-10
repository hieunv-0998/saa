'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

// Floating widget (Figma node 5022:15169 mms_6_Widget Button)
// - Pill 106x64, padding 16, gap 8, border-radius 100px, bg gold
// - box-shadow var(--shadow-card-glow) — same gold-glow recipe as award cards
// - Inner: pen icon 24×24 + "/" glyph (24/32 700 dark) + kudos-glyph 24×24
// - Spec FR-018: position fixed bottom-right (Figma places it at top:830 right:19
//   inside Bia, but spec mandates viewport-fixed). Click opens a placeholder
//   action menu (action set TBD per Q4).

export function FloatingWidget() {
  const t = useTranslations('floatingWidget');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="fixed bottom-6 right-6 z-30">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={t('label')}
        onClick={() => setIsOpen((v) => !v)}
        className="
          group inline-flex h-16 items-center gap-2 rounded-full
          bg-[var(--color-primary)] px-4 py-4
          transition-transform duration-200 ease-out hover:scale-[1.03]
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[var(--color-primary)]
        "
        style={{ boxShadow: 'var(--shadow-card-glow)' }}
      >
        <span className="flex items-center gap-2">
          <Image
            src="/assets/homepage/icons/pen.png"
            alt=""
            width={24}
            height={24}
          />
          <span
            aria-hidden="true"
            className="text-2xl/8 font-bold text-[var(--color-primary-fg)]"
          >
            /
          </span>
        </span>
        <Image
          src="/assets/homepage/icons/kudos-glyph.png"
          alt=""
          width={24}
          height={24}
          className="object-contain"
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={t('label')}
          className="
            absolute bottom-[calc(100%+8px)] right-0
            min-w-[200px] rounded-lg
            border border-[var(--color-border)]
            bg-[var(--color-container,#101417)]
            p-2 shadow-lg
          "
        >
          <p className="px-3 py-2 text-sm text-[var(--color-text-secondary,#999)]">
            {t('placeholder')}
          </p>
        </div>
      )}
    </div>
  );
}
