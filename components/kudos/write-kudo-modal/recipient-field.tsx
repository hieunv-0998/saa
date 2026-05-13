'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useDebounce } from '@/hooks/use-debounce';
import type { UserSummary } from '@/types/kudos';

/**
 * `B_Chọn người nhận` — Select2-style recipient picker for the Viết
 * Kudo modal. The outer trigger is a button that displays the selected
 * recipient (or a placeholder); clicking it opens a popover containing
 * its own search input + results list. Behavior:
 *
 *   - Trigger looks like an input field (white bg, gold border, chevron).
 *     Click → toggles the popover; chevron rotates to indicate state.
 *   - Popover has its own search input (auto-focused on open) that
 *     drives a debounced fetch against `/api/users/search`.
 *   - ArrowUp/Down + Enter navigate / select; Esc closes.
 *   - Click outside the trigger+popover closes the popover.
 *   - When a recipient is picked, a clear-x button surfaces on the
 *     trigger; clicking it dispatches `onSelect(null)`.
 *   - On close, the popover's internal query + results are reset so the
 *     next open starts fresh.
 */
export interface RecipientFieldProps {
  recipientId: string | null;
  recipientLabel: string;
  onSelect: (recipient: UserSummary | null) => void;
  inputId?: string;
  showRequiredError?: boolean;
}

export function RecipientField({
  recipientId,
  recipientLabel,
  onSelect,
  inputId,
  showRequiredError = false,
}: RecipientFieldProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');
  const generatedId = useId();
  const triggerId = inputId ?? generatedId;
  const listboxId = `${generatedId}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const debounced = useDebounce(query, 200);
  const trimmed = debounced.trim();

  // Reset popover state every time it closes so the next open is fresh.
  useEffect(() => {
    if (open) {
      // Auto-focus the popover search input shortly after open so the
      // user can type without a second click. RAF avoids a blink when
      // the popover element first mounts.
      const id = window.requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(id);
    }
    setQuery('');
    setResults([]);
    setActiveIndex(0);
    setIsLoading(false);
  }, [open]);

  // Close on outside-click + Escape (Escape handled here so the popover
  // closes even when focus is on a result <li>, not just the search input).
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Fetch on debounced query change (only while open — no point in
  // burning network on a closed popover).
  useEffect(() => {
    if (!open) return;
    if (trimmed.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults([]);
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    (async () => {
      try {
        const response = await fetch(
          `/api/users/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, headers: { Accept: 'application/json' } },
        );
        if (!response.ok) throw new Error(`search failed (${response.status})`);
        const data = (await response.json()) as { items: UserSummary[] };
        if (!controller.signal.aborted) {
          setResults(data.items);
          setIsLoading(false);
          setActiveIndex(0);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        setResults([]);
        setIsLoading(false);
        console.error('[RecipientField] search failed', cause);
      }
    })();
    return () => controller.abort();
  }, [trimmed, open]);

  const handleSelect = (user: UserSummary) => {
    onSelect(user);
    setOpen(false);
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Don't bubble — clicking the clear-x should NOT also open/close
    // the popover.
    event.stopPropagation();
    event.preventDefault();
    onSelect(null);
  };

  const handleSearchKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (event.key === 'Enter') {
      const picked = results[activeIndex];
      if (picked) {
        event.preventDefault();
        handleSelect(picked);
      }
    }
  };

  const isInvalid = showRequiredError && !recipientId;
  const hasSelection = recipientId !== null && recipientLabel.length > 0;
  const showEmptyHint = trimmed.length === 0;

  return (
    <div className="flex w-full flex-col items-stretch gap-2 md:flex-row md:items-center md:gap-4">
      <div className="flex shrink-0 items-center gap-0.5 md:w-[146px]">
        <label
          htmlFor={triggerId}
          className="text-[22px] font-bold leading-7 text-[var(--color-kudos-card-fg)]"
        >
          {t('recipientLabel')}
        </label>
        <span
          aria-label="bắt buộc"
          className="text-base font-bold leading-5 text-[#CF1322]"
        >
          *
        </span>
      </div>
      <div className="relative flex-1">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-invalid={isInvalid || undefined}
          className={[
            'flex h-14 w-full items-center rounded-lg border bg-white pl-6 pr-12 text-left text-base font-bold leading-6 transition-colors duration-200',
            'focus-visible:outline-none focus-visible:border-[var(--color-primary)]',
            hasSelection
              ? 'text-[var(--color-kudos-card-fg)]'
              : 'text-[#999]',
            isInvalid
              ? 'border-[#CF1322]'
              : 'border-[var(--color-kudos-input-border,#998C5F)]',
          ].join(' ')}
          data-testid="recipient-trigger"
        >
          <span className="block truncate">
            {hasSelection ? recipientLabel : t('recipientPlaceholder')}
          </span>
        </button>

        {hasSelection && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={tErrors('requiredEmpty')}
            className="absolute right-10 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#999] transition-colors duration-200 hover:bg-[var(--color-kudos-input-border,#998C5F)]/20 hover:text-[var(--color-kudos-card-fg)]"
            data-testid="recipient-clear"
          >
            <span aria-hidden="true" className="text-lg font-bold leading-none">
              ×
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={t('recipientLabel')}
          aria-expanded={open}
          tabIndex={-1}
          className="pointer-events-none absolute right-4 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center"
          data-testid="recipient-chevron"
        >
          <Image
            src="/assets/sun-kudos/icons/write-kudo-modal/chevron-down.svg"
            alt=""
            width={24}
            height={24}
            className={[
              'transition-transform duration-200',
              open ? 'rotate-180' : 'rotate-0',
            ].join(' ')}
          />
        </button>

        {open && (
          <div
            ref={popoverRef}
            className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white shadow-lg"
            data-testid="recipient-popover"
          >
            <div className="border-b border-[var(--color-kudos-input-border,#998C5F)] p-2">
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKey}
                placeholder={t('recipientPlaceholder')}
                aria-label={t('recipientLabel')}
                aria-controls={listboxId}
                className="block h-10 w-full rounded-md border border-[var(--color-kudos-input-border,#998C5F)] bg-white px-3 text-sm font-medium text-[var(--color-kudos-card-fg)] placeholder:text-[#999] focus-visible:outline-none focus-visible:border-[var(--color-primary)]"
                data-testid="recipient-search"
              />
            </div>
            <ul
              id={listboxId}
              role="listbox"
              aria-label={t('recipientLabel')}
              className="max-h-72 overflow-y-auto py-1"
            >
              {isLoading && results.length === 0 ? (
                <li className="px-4 py-3 text-sm font-medium text-[#999]">
                  {t('recipientEmptyHint')}
                </li>
              ) : showEmptyHint ? (
                <li className="px-4 py-3 text-sm font-medium text-[#999]">
                  {t('recipientEmptyHint')}
                </li>
              ) : results.length === 0 ? (
                <li className="px-4 py-3 text-sm font-medium text-[#999]">
                  {t('recipientEmptyHint')}
                </li>
              ) : (
                results.map((user, index) => (
                  <li
                    key={user.id}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      handleSelect(user);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={[
                      'flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm font-medium',
                      index === activeIndex
                        ? 'bg-[var(--color-kudos-card)] text-[var(--color-kudos-card-fg)]'
                        : 'text-[var(--color-kudos-card-fg)]',
                    ].join(' ')}
                    data-testid={`recipient-option-${user.id}`}
                  >
                    <span className="truncate font-medium">{user.fullName}</span>
                    <span className="shrink-0 text-xs text-[#999]">
                      {user.department?.name ?? '—'}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        {isInvalid && (
          <p
            className="mt-1 text-xs font-bold leading-4 text-[#CF1322]"
            role="alert"
          >
            {tErrors('requiredEmpty')}
          </p>
        )}
      </div>
    </div>
  );
}
