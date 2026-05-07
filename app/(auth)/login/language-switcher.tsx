'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  type Locale,
} from '@/lib/i18n/config';
import { setLocaleAction } from '@/lib/i18n/actions';

// Language switcher (Figma node I662:14391;186:1601)
// - Closed:  flag + label + chevron (108×56, padding 16, gap 0.5, radius 4)
// - Open:    listbox panel anchored below, one option per supported locale
//
// Two interaction layers (per plan.md Notes — LanguageSwitcher interaction scope):
//   • DESIGN SCOPE (T041, mouse-driven): click selector to toggle, click
//     option to select, outside-click (pointerdown) to dismiss. ARIA
//     combobox/listbox roles + aria-selected on the active option are
//     part of this surface — they describe the visual state.
//   • §V BASELINE (T041a, keyboard a11y): full keyboard model (Enter/Space
//     to open, Arrow/Home/End to navigate, Enter/Space to select, Esc to
//     close + focus return) shipped per constitution §V WCAG 2.1 AA.
//     `focusedIndex` + `onComboboxKeyDown` + `handleListboxKey` belong
//     to this layer; if §V is amended the entire keyboard layer can be
//     removed without touching the click model.
export function LanguageSwitcher() {
  const t = useTranslations('login.language');
  const activeLocale = useLocale() as Locale;
  const activeMeta = LOCALE_META[activeLocale];

  // Design scope (T041) state
  const [isOpen, setIsOpen] = useState(false);
  // §V baseline (T041a) state — drives keyboard focus highlight only
  const [focusedIndex, setFocusedIndex] = useState(0);

  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  // Focus the active locale on open.
  function open() {
    const activeIndex = SUPPORTED_LOCALES.indexOf(activeLocale);
    setFocusedIndex(activeIndex < 0 ? 0 : activeIndex);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function selectLocale(code: Locale) {
    close();
    if (code === activeLocale) return;
    startTransition(() => {
      void setLocaleAction(code);
    });
  }

  // Design scope (T041) — close on outside pointerdown.
  useEffect(() => {
    if (!isOpen) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (target && containerRef.current && !containerRef.current.contains(target)) {
        close();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  // §V baseline (T041a) — keyboard handlers below; can be removed (along with
  // `focusedIndex` and `data-focused`) if a future a11y exception narrows the
  // switcher to mouse-only per the design scope.
  function onComboboxKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!isOpen) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault();
        open();
      }
      return;
    }
    handleListboxKey(event);
  }

  function handleListboxKey(event: React.KeyboardEvent) {
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        close();
        buttonRef.current?.focus();
        break;
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex((i) => (i + 1) % SUPPORTED_LOCALES.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex(
          (i) =>
            (i - 1 + SUPPORTED_LOCALES.length) % SUPPORTED_LOCALES.length,
        );
        break;
      case 'Home':
        event.preventDefault();
        setFocusedIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setFocusedIndex(SUPPORTED_LOCALES.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        selectLocale(SUPPORTED_LOCALES[focusedIndex]);
        break;
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={isOpen ? listboxId : undefined}
        aria-label={t('current', { locale: activeMeta.label })}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={onComboboxKeyDown}
        disabled={isPending}
        className="
          flex h-14 w-[108px] items-center justify-between gap-0.5
          rounded p-4 cursor-pointer
          transition-colors duration-150 ease-in-out
          hover:bg-[var(--color-button-secondary-hover)]
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[var(--color-primary)]
          disabled:cursor-not-allowed disabled:opacity-60
        "
      >
        <span className="flex h-6 items-center gap-1">
          <Image
            src={activeMeta.flagAsset}
            alt=""
            width={24}
            height={24}
            aria-hidden="true"
          />
          <span
            className="
              text-base leading-6 font-bold tracking-[0.15px]
              text-[var(--color-text-on-dark)]
            "
          >
            {activeMeta.label}
          </span>
        </span>
        <Image
          src="/assets/login/icons/chevron-down.svg"
          alt=""
          width={24}
          height={24}
          aria-hidden="true"
          className={`transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={t('label')}
          tabIndex={-1}
          onKeyDown={handleListboxKey}
          className="
            absolute right-0 top-full z-20 mt-1 min-w-[108px]
            rounded bg-[var(--color-container)] border border-[var(--color-divider)]
            py-1 shadow-lg
          "
        >
          {SUPPORTED_LOCALES.map((code, idx) => {
            const meta = LOCALE_META[code];
            const isActive = code === activeLocale;
            const isFocused = idx === focusedIndex;
            return (
              <li
                key={code}
                role="option"
                aria-selected={isActive}
                data-focused={isFocused}
                onPointerDown={(e) => {
                  e.preventDefault(); // keep focus in the listbox
                  selectLocale(code);
                }}
                onMouseEnter={() => setFocusedIndex(idx)}
                className={`
                  flex cursor-pointer items-center gap-2
                  px-3 py-2 text-sm font-bold
                  text-[var(--color-text-on-dark)]
                  ${isFocused ? 'bg-[var(--color-button-secondary-hover)]' : ''}
                `}
              >
                <Image
                  src={meta.flagAsset}
                  alt=""
                  width={20}
                  height={20}
                  aria-hidden="true"
                />
                <span className="flex-1 tracking-[0.15px]">{meta.label}</span>
                {isActive ? (
                  <span aria-hidden="true" className="text-[var(--color-primary)]">
                    ✓
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
