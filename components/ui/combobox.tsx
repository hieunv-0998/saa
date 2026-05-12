'use client';

import {
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export interface ComboboxOption<T> {
  value: string;
  label: ReactNode;
  /** Arbitrary payload passed to onSelect. */
  data?: T;
  disabled?: boolean;
}

interface ComboboxProps<T> {
  /** Field label rendered above the input. */
  label: ReactNode;
  /** Current input text (controlled by the consumer). */
  query: string;
  onQueryChange: (next: string) => void;
  /** Result list to render under the input. */
  options: readonly ComboboxOption<T>[];
  /** Fires when the user picks an option (click or Enter). */
  onSelect: (option: ComboboxOption<T>) => void;
  /** Optional placeholder for the input. */
  placeholder?: string;
  /** Optional "no results" message. */
  emptyMessage?: ReactNode;
  /** Optional "loading" message while results are being fetched. */
  loadingMessage?: ReactNode;
  /** When true, renders the loading message instead of the list/empty state. */
  isLoading?: boolean;
  /** When true, the listbox stays mounted even with no input (filter dropdowns). */
  alwaysOpen?: boolean;
  /** Localised aria-label for the input when no visible label is desired. */
  ariaLabel?: string;
  /** Optional class on the input. */
  inputClassName?: string;
  /** Optional class on the listbox container. */
  listClassName?: string;
}

/**
 * Headless combobox: input + listbox with arrow-key navigation,
 * Home/End jump, Enter to select, and Esc to close. Pairs with the
 * shared Input visual primitives at the call site (consumers pass
 * className). Uses combobox/listbox ARIA roles per APG.
 */
export function Combobox<T = unknown>({
  label,
  query,
  onQueryChange,
  options,
  onSelect,
  placeholder,
  emptyMessage,
  loadingMessage,
  isLoading = false,
  alwaysOpen = false,
  ariaLabel,
  inputClassName,
  listClassName,
}: ComboboxProps<T>) {
  const inputId = useId();
  const listId = useId();
  const [internalOpen, setInternalOpen] = useState(alwaysOpen);
  const open = alwaysOpen || internalOpen;
  const [activeIndex, setActiveIndex] = useState(() =>
    options.length > 0 ? 0 : -1,
  );
  // Derived clamp — keeps display sane when the options list shrinks under us.
  // The internal state will catch up next time the user interacts (Arrow keys
  // re-clamp via their handlers below).
  const displayIndex =
    options.length === 0 ? -1 : Math.min(Math.max(activeIndex, 0), options.length - 1);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    if (!alwaysOpen) setInternalOpen(false);
  }, [alwaysOpen]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setInternalOpen(true);
      setActiveIndex((i) => Math.min(options.length - 1, i + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    } else if (event.key === 'Enter') {
      const current = options[displayIndex];
      if (current && !current.disabled) {
        event.preventDefault();
        onSelect(current);
        close();
      }
    } else if (event.key === 'Escape') {
      close();
    }
  };

  const activeId =
    open && displayIndex >= 0 ? `${listId}-${displayIndex}` : undefined;

  return (
    <div className="relative">
      <label htmlFor={inputId} className={ariaLabel ? 'sr-only' : 'mb-2 block text-sm font-medium'}>
        {ariaLabel ?? label}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        value={query}
        placeholder={placeholder}
        onChange={(event) => {
          onQueryChange(event.target.value);
          if (!open) setInternalOpen(true);
        }}
        onFocus={() => setInternalOpen(true)}
        onKeyDown={handleKeyDown}
        className={inputClassName}
      />
      {open ? (
        <ul
          id={listId}
          role="listbox"
          className={[
            'absolute z-40 mt-1 max-h-72 w-full overflow-y-auto rounded border border-[var(--color-divider)] bg-[var(--color-bg)] py-1 shadow-lg',
            listClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {isLoading ? (
            <li className="px-3 py-2 text-sm text-[var(--color-text-on-dark)]/70">
              {loadingMessage}
            </li>
          ) : options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[var(--color-text-on-dark)]/70">
              {emptyMessage}
            </li>
          ) : (
            options.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === displayIndex}
                aria-disabled={option.disabled || undefined}
                onMouseDown={(event) => {
                  event.preventDefault(); // keep input focus
                  if (option.disabled) return;
                  onSelect(option);
                  close();
                }}
                onMouseEnter={() => setActiveIndex(index)}
                className={[
                  'cursor-pointer px-3 py-2 text-sm',
                  index === displayIndex
                    ? 'bg-[var(--color-button-secondary-bg)] text-[var(--color-primary)]'
                    : 'text-[var(--color-text-on-dark)]',
                  option.disabled ? 'opacity-50' : '',
                ].join(' ')}
              >
                {option.label}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
