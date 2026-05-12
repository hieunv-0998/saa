'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { UserSummary } from '@/types/kudos';

/**
 * `D` mention popover (T049) — the inline `@…` autocomplete that
 * surfaces when the user types `@` inside the rich-text editor.
 *
 * **Keyboard navigation**: Arrow Up / Down moves the highlighted
 * option; Enter picks; Escape dismisses. The popover handles its
 * own keyboard listeners via `useEffect` while open — the editor
 * itself does NOT lose focus (key events bubble up from the
 * contentEditable target into the document, where our window-level
 * handler catches them BEFORE TipTap's command pipeline).
 *
 * Per FR-020, the parent passes `includeSelf: true` to the underlying
 * `/api/users/search` call so self-mentions inside the message body
 * are pickable (resolved 2026-05-12). The popover itself is identity-
 * agnostic — it renders whatever items it receives.
 *
 * **Position** is computed by the parent (`RichTextEditor`) via the
 * editor's `coordsAtPos` API; the popover receives a `style.top/left`
 * pair and renders absolutely positioned. Empty / no-results show the
 * shared `kudosBoard.search.emptyResults` copy.
 */
export interface MentionPopoverProps {
  /** Open / closed gate. */
  open: boolean;
  /** Current text typed after the trigger char — drives the items list. */
  query: string;
  /** Result rows from `/api/users/search?q=&includeSelf=1`. */
  items: UserSummary[];
  /** Loading flag while the debounced search is in-flight. */
  isLoading?: boolean;
  /** Click / Enter on a result. */
  onSelect: (user: UserSummary) => void;
  /** Escape or click-outside. */
  onClose: () => void;
  /** Top-left anchor in viewport coordinates (px). */
  position?: { top: number; left: number };
}

export function MentionPopover({
  open,
  query: _query, // eslint-disable-line @typescript-eslint/no-unused-vars
  items,
  isLoading = false,
  onSelect,
  onClose,
  position,
}: MentionPopoverProps) {
  const tSearch = useTranslations('kudosBoard.search');
  const tHints = useTranslations('kudosBoard.writeDialog');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset highlight when the result set changes — without this the
  // user lands on an out-of-bounds index after the second keystroke.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveIndex(0);
  }, [items.length]);

  // Window-level keyboard handler — fires on the editor's
  // contentEditable too, so Arrow / Enter / Escape work without
  // shifting focus into the popover.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        if (items.length === 0) return;
        event.preventDefault();
        setActiveIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (event.key === 'ArrowUp') {
        if (items.length === 0) return;
        event.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (event.key === 'Enter') {
        const item = items[activeIndex];
        if (!item) return;
        event.preventDefault();
        onSelect(item);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open, items, activeIndex, onSelect, onClose]);

  // Click-outside dismissal.
  useEffect(() => {
    if (!open) return;
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open, onClose]);

  if (!open) return null;

  const style: React.CSSProperties = position
    ? {
        position: 'fixed',
        top: position.top,
        left: position.left,
        zIndex: 1000,
      }
    : { position: 'absolute', zIndex: 1000 };

  const hasItems = items.length > 0;

  return (
    <div
      ref={containerRef}
      role="listbox"
      aria-label={tHints('editorHint')}
      style={style}
      className="max-h-60 w-[280px] overflow-y-auto rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white py-1 shadow-lg"
      data-testid="mention-popover"
    >
      {isLoading && (
        <p className="px-4 py-2 text-sm font-bold text-[#999]" data-testid="mention-popover-loading">
          {tSearch('loading')}
        </p>
      )}
      {!isLoading && !hasItems && (
        <p className="px-4 py-2 text-sm font-bold text-[#999]" data-testid="mention-popover-empty">
          {tSearch('emptyResults')}
        </p>
      )}
      {hasItems && (
        <ul className="m-0 list-none p-0">
          {items.map((user, index) => (
            <li key={user.id}>
              <button
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => onSelect(user)}
                className={[
                  'block w-full px-4 py-2 text-left text-sm font-bold text-[var(--color-kudos-card-fg)]',
                  index === activeIndex
                    ? 'bg-[var(--color-kudos-card)]'
                    : 'bg-transparent hover:bg-[var(--color-kudos-card)]/50',
                ].join(' ')}
                data-testid={`mention-option-${user.id}`}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate">{user.fullName}</span>
                  <span className="shrink-0 text-xs text-[var(--color-kudos-card-muted)]">
                    {user.department?.name ?? '—'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
