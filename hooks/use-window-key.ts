'use client';

import { useEffect } from 'react';

type KeyHandler = (event: KeyboardEvent) => void;

interface UseWindowKeyOptions {
  /**
   * When true, ignores keydown events whose target is a form field
   * (`input`, `textarea`, or any `contenteditable` element) so global
   * shortcuts like Esc don't fight with typing.
   */
  ignoreInTextFields?: boolean;
  /** When false, the listener is not attached. */
  enabled?: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function useWindowKey(
  key: string | string[],
  handler: KeyHandler,
  { ignoreInTextFields = false, enabled = true }: UseWindowKeyOptions = {},
) {
  useEffect(() => {
    if (!enabled) return;
    const wanted = Array.isArray(key) ? new Set(key) : new Set([key]);
    function onKeyDown(event: KeyboardEvent) {
      if (!wanted.has(event.key)) return;
      if (ignoreInTextFields && isEditableTarget(event.target)) return;
      handler(event);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [key, handler, ignoreInTextFields, enabled]);
}
