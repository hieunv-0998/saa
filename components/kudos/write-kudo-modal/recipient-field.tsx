'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import { useDebounce } from '@/hooks/use-debounce';
import type { UserSummary } from '@/types/kudos';

/**
 * `B_Chọn người nhận` — the recipient picker for the Viết Kudo modal
 * (T027). Renders the label + asterisk + the white rounded input
 * with chevron, and drives a debounced search against
 * `/api/users/search` (no `includeSelf` so FR-004's viewer-exclusion
 * applies).
 *
 * **Chevron behaviour**: clicking the chevron when the input is empty
 * opens the listbox with the empty-state hint `Hãy nhập để tìm
 * kiếm` (resolved 2026-05-12 user clarification, plan OQ-P1). The
 * chevron is otherwise decorative; typing also opens the listbox.
 *
 * The Combobox primitive owns arrow-key navigation, Enter-to-select,
 * Esc-to-close. The consumer dispatches `SET_RECIPIENT` via
 * `onSelect`. The picked recipient's display name renders in the
 * input (read-only-feeling state when a recipient is locked in —
 * clicking "x" or starting to type clears it).
 */
export interface RecipientFieldProps {
  /** Currently-picked recipient id; null until the user selects one. */
  recipientId: string | null;
  /** Display name to render in the input when a recipient is picked. */
  recipientLabel: string;
  /** Reducer dispatch — fires SET_RECIPIENT on pick / clear. */
  onSelect: (recipient: UserSummary | null) => void;
  /** Optional id used to wire field labels / errors to the input. */
  inputId?: string;
  /** Whether the field has been blurred at least once + is empty. */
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

  const [query, setQuery] = useState(recipientLabel);
  const [results, setResults] = useState<UserSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // When the user clicks the chevron with an empty input, surface the
  // empty-state hint immediately (no fetch). This is the resolved Q1
  // behaviour — clicking the chevron is symmetrical with typing but
  // produces an empty listbox with the hint.
  const [chevronOpen, setChevronOpen] = useState(false);

  const debounced = useDebounce(query, 200);
  const trimmed = debounced.trim();

  // Keep the query in sync if the parent clears the recipient
  // externally (e.g. SUBMIT_OK resets the form). The setState calls
  // here are guarded against re-rendering identical values, so the
  // cascading-render concern doesn't apply — pattern follows
  // `components/kudos/user-search-overlay.tsx`.
  useEffect(() => {
    if (recipientId === null && query !== '' && recipientLabel === '') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery('');
    }
    if (recipientId !== null && recipientLabel !== query) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery(recipientLabel);
    }
    // We deliberately only mirror on the recipientId / recipientLabel
    // axis — the query is otherwise owned by the input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipientId, recipientLabel]);

  // Fetch on debounced query change.
  useEffect(() => {
    if (trimmed.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults([]);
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
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        setResults([]);
        setIsLoading(false);
        console.error('[RecipientField] search failed', cause);
      }
    })();
    return () => controller.abort();
  }, [trimmed]);

  const visibleResults = trimmed.length === 0 ? [] : results;
  const visibleLoading = trimmed.length === 0 ? false : isLoading;

  const options: ComboboxOption<UserSummary>[] = visibleResults.map((user) => ({
    value: user.id,
    label: (
      <span className="flex items-center justify-between gap-3">
        <span className="truncate font-medium">{user.fullName}</span>
        <span className="shrink-0 text-xs text-[var(--color-kudos-card-muted)]">
          {user.department?.name ?? '—'}
        </span>
      </span>
    ),
    data: user,
  }));

  const handleSelect = (option: ComboboxOption<UserSummary>) => {
    if (!option.data) return;
    setQuery(option.data.fullName);
    setChevronOpen(false);
    onSelect(option.data);
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setChevronOpen(false);
    if (next.length === 0 && recipientId !== null) {
      // User cleared the input — drop the picked recipient.
      onSelect(null);
    }
  };

  const handleChevronClick = () => {
    // Toggle the empty-hint listbox open/close.
    setChevronOpen((open) => !open);
  };

  const showEmptyHint = chevronOpen && trimmed.length === 0;
  const emptyMessage = showEmptyHint
    ? t('recipientEmptyHint')
    : t('recipientEmptyHint');
  const alwaysOpen = chevronOpen;
  const isInvalid = showRequiredError && !recipientId;

  return (
    <div className="flex w-full items-center gap-4">
      <div className="flex w-[146px] shrink-0 items-center gap-0.5">
        <label
          htmlFor={inputId}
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
        <Combobox<UserSummary>
          label={t('recipientLabel')}
          ariaLabel={t('recipientLabel')}
          query={query}
          onQueryChange={handleQueryChange}
          options={options}
          onSelect={handleSelect}
          placeholder={t('recipientPlaceholder')}
          emptyMessage={emptyMessage}
          isLoading={visibleLoading && visibleResults.length === 0}
          alwaysOpen={alwaysOpen}
          inputClassName={[
            'block h-14 w-full rounded-lg border bg-white pl-6 pr-12 text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] placeholder:text-[#999] focus-visible:outline-none focus-visible:border-[var(--color-primary)]',
            isInvalid
              ? 'border-[#CF1322]'
              : 'border-[var(--color-kudos-input-border,#998C5F)]',
          ].join(' ')}
        />
        <button
          type="button"
          onClick={handleChevronClick}
          aria-label={t('recipientLabel')}
          aria-expanded={alwaysOpen}
          className="absolute right-4 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center"
          data-testid="recipient-chevron"
        >
          <Image
            src="/assets/sun-kudos/icons/write-kudo-modal/chevron-down.svg"
            alt=""
            width={24}
            height={24}
          />
        </button>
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
