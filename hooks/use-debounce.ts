'use client';

import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    if (delayMs <= 0) return;
    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  // When the consumer disables debouncing (delay <= 0), bypass the state
  // and return the live `value` directly — keeps callers from seeing stale
  // data and avoids a setState-in-effect to mirror the value.
  return delayMs <= 0 ? value : debounced;
}
