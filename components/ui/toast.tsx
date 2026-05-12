'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ToastTone = 'success' | 'error' | 'neutral';

interface ToastItem {
  id: string;
  message: ReactNode;
  tone: ToastTone;
  ttlMs: number;
}

interface ToastContextValue {
  show: (message: ReactNode, options?: { tone?: ToastTone; ttlMs?: number }) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_TTL_MS = 3000;
const TONE_CLASSES: Record<ToastTone, string> = {
  success:
    'border-[var(--color-primary)] bg-[var(--color-bg)] text-[var(--color-text-on-dark)]',
  error: 'border-[var(--color-error)] bg-[var(--color-bg)] text-[var(--color-error)]',
  neutral:
    'border-[var(--color-divider)] bg-[var(--color-bg)] text-[var(--color-text-on-dark)]',
};

interface ToastProviderProps {
  children: ReactNode;
  /** Default time-to-live for new toasts, in ms. */
  defaultTtlMs?: number;
}

export function ToastProvider({
  children,
  defaultTtlMs = DEFAULT_TTL_MS,
}: ToastProviderProps) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
    const handle = timers.current.get(id);
    if (handle !== undefined) {
      window.clearTimeout(handle);
      timers.current.delete(id);
    }
  }, []);

  const show = useCallback<ToastContextValue['show']>(
    (message, options) => {
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const ttl = options?.ttlMs ?? defaultTtlMs;
      setItems((current) => [
        ...current,
        { id, message, tone: options?.tone ?? 'success', ttlMs: ttl },
      ]);
      if (ttl > 0) {
        const handle = window.setTimeout(() => dismiss(id), ttl);
        timers.current.set(id, handle);
      }
      return id;
    },
    [defaultTtlMs, dismiss],
  );

  useEffect(
    () => () => {
      timers.current.forEach((handle) => window.clearTimeout(handle));
      timers.current.clear();
    },
    [],
  );

  const value = useMemo<ToastContextValue>(
    () => ({ show, dismiss }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a <ToastProvider>');
  }
  return ctx;
}

interface ToastViewportProps {
  items: readonly ToastItem[];
  onDismiss: (id: string) => void;
}

function ToastViewport({ items, onDismiss }: ToastViewportProps) {
  const regionId = useId();
  return (
    <div
      id={regionId}
      role="region"
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={[
            'pointer-events-auto flex items-center gap-3 rounded border px-4 py-2 shadow-lg',
            TONE_CLASSES[item.tone],
          ].join(' ')}
        >
          <span className="text-sm font-medium">{item.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(item.id)}
            aria-label="Dismiss"
            className="rounded p-1 text-current/70 hover:bg-white/10"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      ))}
    </div>
  );
}
