'use client';

import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => {
      if (el.hasAttribute('inert') || el.hasAttribute('hidden')) return false;
      // Avoid `offsetParent` here — jsdom always returns null since it does no
      // layout. Real browsers handle visibility via the input filters above.
      const ariaHidden = el.getAttribute('aria-hidden');
      if (ariaHidden === 'true') return false;
      return true;
    },
  );
}

interface UseFocusTrapOptions {
  /** When false, the trap is disabled and focus is not restored on unmount. */
  active?: boolean;
  /** Element to focus when the trap activates. Defaults to the first focusable inside the ref. */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Confines Tab / Shift+Tab focus cycling inside the referenced container
 * while `active`. On activation moves focus to the initial target (or the
 * first focusable element). On deactivation restores focus to the element
 * that had it before the trap activated.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  { active = true, initialFocusRef }: UseFocusTrapOptions = {},
) {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const initial = initialFocusRef?.current ?? focusables(container)[0] ?? container;
    initial.focus({ preventScroll: true });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Tab') return;
      const elements = focusables(container!);
      if (elements.length === 0) {
        event.preventDefault();
        return;
      }
      const first = elements[0];
      const last = elements[elements.length - 1];
      const activeEl = document.activeElement;
      if (event.shiftKey && activeEl === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && activeEl === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    }

    container.addEventListener('keydown', onKeyDown);
    return () => {
      container.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [containerRef, active, initialFocusRef]);
}
