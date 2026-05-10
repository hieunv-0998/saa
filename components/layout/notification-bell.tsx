'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { NotificationPanel } from './notification-panel';

// Notification bell (Figma node I2167:9091;186:2101 mms_A1.6_Notification).
// 40×40 outer wrapper with a centred bell icon (24×24); badge = 8×8 red
// dot (--color-bell-badge) absolute-positioned at top-right when unreadCount > 0.
// aria-hidden on the badge — the count goes into the button's aria-label.
//
// The panel content lives in <NotificationPanel>; it fetches on first
// open. When the panel closes, the bell stays in the DOM with the
// most-recent unread count it knows about.

interface NotificationBellProps {
  unreadCount: number;
}

export function NotificationBell({ unreadCount }: NotificationBellProps) {
  const t = useTranslations('header.bell');
  const [isOpen, setIsOpen] = useState(false);
  // `cleared` overlays the prop so the badge zeros once the user opens
  // the panel without us having to mirror `unreadCount` into a separate
  // useState (which would trip React 19's "synchronise prop into state"
  // lint rule). When the prop changes via a parent re-render, the badge
  // reflects the new value as long as it hasn't been manually cleared
  // since.
  const [cleared, setCleared] = useState(false);
  const count = cleared ? 0 : unreadCount;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // Stable identity so the panel's first-mount effect doesn't re-fire on
  // every bell render (would otherwise double the GET to /api/notifications).
  const handleMarkedRead = useCallback(() => setCleared(true), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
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

  const ariaLabel =
    count > 0 ? t('labelWithUnread', { count }) : t('label');

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((v) => !v)}
        className="
          relative flex h-10 w-10 items-center justify-center rounded p-2.5
          text-[var(--color-text-on-dark)]
          transition-colors duration-150
          hover:bg-[var(--color-button-secondary-bg)]
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[var(--color-primary)]
        "
      >
        <BellIcon />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="
              absolute right-[9px] top-[9px]
              h-2 w-2 rounded-full
              bg-[var(--color-bell-badge)]
            "
          />
        )}
      </button>

      {isOpen && <NotificationPanel onMarkedRead={handleMarkedRead} />}
    </div>
  );
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );
}
