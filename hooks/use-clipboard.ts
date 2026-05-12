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
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return false;
  }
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
