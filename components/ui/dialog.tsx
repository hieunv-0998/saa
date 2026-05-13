'use client';

import {
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useWindowKey } from '@/hooks/use-window-key';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name (rendered as the heading). */
  title: ReactNode;
  /** Visually-hidden description for screen readers. */
  description?: string;
  children: ReactNode;
  /** When false, suppresses the default close button (rare; e.g. mandatory confirm). */
  showCloseButton?: boolean;
  /** Optional extra className for the panel. */
  panelClassName?: string;
  /** Override classes for the title `<h2>` (default: text-lg font-bold). */
  titleClassName?: string;
  /** Override classes for the header row wrapping title + close button. */
  headerClassName?: string;
  /** Localised label for the close button (defaults to "Close"). */
  closeLabel?: string;
}

/**
 * Modal dialog with focus trap, Esc-to-close, click-outside-to-close,
 * and `aria-modal` semantics. Renders nothing when `open === false`,
 * so consumers can mount it unconditionally.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  showCloseButton = true,
  panelClassName,
  titleClassName,
  headerClassName,
  closeLabel = 'Close',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useFocusTrap(panelRef, { active: open });
  useWindowKey('Escape', onClose, { enabled: open });

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;
  if (typeof document === 'undefined') return null;

  const panelClasses = [
    'relative w-full max-w-lg rounded-[var(--radius-kudos-card,16px)] bg-[var(--color-bg)] p-6 shadow-2xl outline-none',
    panelClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const dialogContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--color-kudos-overlay-bg)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
      <div ref={panelRef} tabIndex={-1} className={panelClasses}>
        <div
          className={
            headerClassName ?? 'mb-4 flex items-start justify-between gap-4'
          }
        >
          <h2 id={titleId} className={titleClassName ?? 'text-lg font-bold'}>
            {title}
          </h2>
          {showCloseButton ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="rounded p-1 text-[var(--color-text-on-dark)]/60 hover:bg-[var(--color-button-secondary-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </div>
        {description ? (
          <p id={descId} className="sr-only">
            {description}
          </p>
        ) : null}
        {children}
      </div>
      </div>
    </div>
  );

  return createPortal(dialogContent, document.body);
}

export function DialogFooter({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={['mt-6 flex justify-end gap-3', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
