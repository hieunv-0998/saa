'use client';

import { useCallback, useState } from 'react';

interface UseClipboardResult {
  copy: (text: string) => Promise<boolean>;
  supported: boolean;
  lastError: Error | null;
}

function detectClipboardSupport(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.clipboard?.writeText !== 'function') return false;
  // NOTE: we deliberately do NOT short-circuit on
  // `window.isSecureContext === false`. The browser itself rejects
  // `writeText` in insecure contexts via a rejected promise (caught in
  // `copy` below), and jsdom marks every test context as insecure,
  // which would otherwise force every component test through the
  // fallback path even when the consumer mocks `navigator.clipboard`.
  return true;
}

export function useClipboard(): UseClipboardResult {
  // Lazy state initializer — runs once per mount, no cascading effect.
  const [supported] = useState<boolean>(detectClipboardSupport);
  const [lastError, setLastError] = useState<Error | null>(null);

  const copy = useCallback(async (text: string): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setLastError(new Error('Clipboard API unavailable'));
      return false;
    }
    try {
      await navigator.clipboard.writeText(text);
      setLastError(null);
      return true;
    } catch (error) {
      setLastError(error instanceof Error ? error : new Error('Clipboard write failed'));
      return false;
    }
  }, []);

  return { copy, supported, lastError };
}
