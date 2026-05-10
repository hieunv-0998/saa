'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { signOutAction } from '@/lib/auth/actions';
import { ROUTES } from '@/lib/routes';
import type { ProfileRole } from '@/lib/auth/profile';

// Account menu (Figma node I2167:9091;186:1597 mms_A1.8_Button-IC).
// Trigger: 40×40 button with 1px gold border, transparent bg, user-profile
// icon. Popover lists Profile + Sign out for regular role; admin role
// also gets Admin Dashboard. Outside-click / Esc / re-click closes;
// focus returns to the trigger.

interface AccountMenuProps {
  role: ProfileRole;
}

export function AccountMenu({ role }: AccountMenuProps) {
  const t = useTranslations('header.account');
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={t('label')}
        onClick={() => setIsOpen((v) => !v)}
        className="
          flex h-10 w-10 items-center justify-center rounded
          border border-[var(--color-border)] bg-transparent p-2.5
          text-[var(--color-text-on-dark)]
          transition-colors duration-150
          hover:bg-[var(--color-button-secondary-bg)]
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[var(--color-primary)]
        "
      >
        <UserProfileIcon />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={t('label')}
          className="
            absolute right-0 top-[calc(100%+8px)] z-40
            min-w-[200px] overflow-hidden rounded-lg
            border border-[var(--color-border)]
            bg-[var(--color-container,#101417)]
            py-2 shadow-lg
          "
        >
          <Link
            role="menuitem"
            href={ROUTES.profile}
            onClick={() => setIsOpen(false)}
            className="
              block px-4 py-2 text-base
              text-[var(--color-text-on-dark)]
              hover:bg-[var(--color-button-secondary-bg)]
              focus-visible:outline-2 focus-visible:outline-offset-[-2px]
              focus-visible:outline-[var(--color-primary)]
            "
          >
            {t('profile')}
          </Link>

          {role === 'admin' && (
            <Link
              role="menuitem"
              href={ROUTES.adminDashboard}
              onClick={() => setIsOpen(false)}
              className="
                block px-4 py-2 text-base
                text-[var(--color-text-on-dark)]
                hover:bg-[var(--color-button-secondary-bg)]
                focus-visible:outline-2 focus-visible:outline-offset-[-2px]
                focus-visible:outline-[var(--color-primary)]
              "
            >
              {t('adminDashboard')}
            </Link>
          )}

          <form action={signOutAction}>
            <button
              role="menuitem"
              type="submit"
              className="
                block w-full px-4 py-2 text-left text-base
                text-[var(--color-text-on-dark)]
                hover:bg-[var(--color-button-secondary-bg)]
                focus-visible:outline-2 focus-visible:outline-offset-[-2px]
                focus-visible:outline-[var(--color-primary)]
              "
            >
              {t('signOut')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function UserProfileIcon() {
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
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.418 3.582-8 8-8s8 3.582 8 8" />
    </svg>
  );
}
