'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { NavLink } from './nav-link';
import { ROUTES } from '@/lib/routes';

// Mobile primary-nav toggle (plan Q19 default).
//
// Visible below the `lg` breakpoint where the desktop nav row in
// <SiteHeader> is hidden. Renders a hamburger trigger; tap to open a
// sheet panel that drops down inside the header surface and lists the
// three primary <NavLink>s. Outside-click + Esc + nav-link-click close.
//
// Same a11y model as the AccountMenu / NotificationBell popovers:
// aria-haspopup="menu", aria-expanded reflects open state, role="menu"
// on the panel.

export function MobileNavToggle() {
  const t = useTranslations('header');
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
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
    <div ref={containerRef} className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={t('mobileNav.toggle')}
        onClick={() => setIsOpen((v) => !v)}
        className="
          flex h-10 w-10 items-center justify-center rounded
          text-[var(--color-text-on-dark)]
          transition-colors duration-150
          hover:bg-[var(--color-button-secondary-bg)]
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[var(--color-primary)]
        "
      >
        {isOpen ? <CloseIcon /> : <HamburgerIcon />}
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="menu"
          aria-label={t('mobileNav.label')}
          className="
            absolute left-0 right-0 top-full z-30
            flex flex-col gap-1
            bg-[var(--color-header-bg)] px-6 py-4
            border-t border-[var(--color-divider)]
            backdrop-blur-sm
          "
        >
          <NavLink href={ROUTES.home}>{t('nav.aboutSaa')}</NavLink>
          <NavLink href={ROUTES.awardsInformation}>
            {t('nav.awardsInformation')}
          </NavLink>
          <NavLink href={ROUTES.sunKudos}>{t('nav.sunKudos')}</NavLink>
        </div>
      )}
    </div>
  );
}

function HamburgerIcon() {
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
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

function CloseIcon() {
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
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}
