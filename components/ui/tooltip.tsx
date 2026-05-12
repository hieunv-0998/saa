'use client';

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

interface TooltipProps {
  /**
   * Anchor element. Receives `aria-describedby` automatically; it
   * MUST be a single React element (not a fragment) so the ARIA
   * association renders.
   */
  children: ReactElement;
  /** Content shown inside the tooltip bubble. */
  content: ReactNode;
  /** Delay (ms) before showing on hover. Keyboard focus shows immediately. */
  delayMs?: number;
  /** Tooltip placement. CSS positioning is left to the consumer via `className`. */
  placement?: 'top' | 'bottom';
  className?: string;
}

/**
 * Minimal hover/focus tooltip. Shows on mouseenter (after `delayMs`)
 * + focusin; hides on mouseleave + focusout + Esc. Renders the
 * bubble as `role="tooltip"` and exposes `aria-describedby` on the
 * anchor. Timer lifecycle is owned by a useEffect (not a ref) so
 * cleanup is automatic on unmount or delay change.
 */
export function Tooltip({
  children,
  content,
  delayMs = 250,
  placement = 'top',
  className,
}: TooltipProps) {
  const tipId = useId();
  const [open, setOpen] = useState(false);
  const [showRequested, setShowRequested] = useState(false);

  useEffect(() => {
    if (!showRequested) return;
    if (delayMs <= 0) return;
    const id = window.setTimeout(() => {
      setOpen(true);
      setShowRequested(false);
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [showRequested, delayMs]);

  const show = useCallback(
    (immediate: boolean) => {
      if (immediate || delayMs <= 0) {
        setOpen(true);
        return;
      }
      setShowRequested(true);
    },
    [delayMs],
  );
  const hide = useCallback(() => {
    setOpen(false);
    setShowRequested(false);
  }, []);

  if (!isValidElement(children)) return null;

  const anchorProps: Record<string, unknown> = {
    'aria-describedby': open ? tipId : undefined,
    onMouseEnter: () => show(false),
    onMouseLeave: hide,
    onFocus: () => show(true),
    onBlur: hide,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    },
  };

  const wrapperClass = ['relative inline-block', className]
    .filter(Boolean)
    .join(' ');
  const bubbleClass = [
    'absolute z-50 rounded bg-[var(--color-bg)] px-3 py-1.5 text-sm text-[var(--color-text-on-dark)] shadow-lg whitespace-nowrap',
    placement === 'top'
      ? 'bottom-full left-1/2 -translate-x-1/2 mb-2'
      : 'top-full left-1/2 -translate-x-1/2 mt-2',
  ].join(' ');

  return (
    <span className={wrapperClass}>
      {cloneElement(children, anchorProps)}
      {open ? (
        <span id={tipId} role="tooltip" className={bubbleClass}>
          {content}
        </span>
      ) : null}
    </span>
  );
}
