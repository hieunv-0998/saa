'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import { Dialog } from '@/components/ui/dialog';
import { useDebounce } from '@/hooks/use-debounce';
import { USER_SEARCH_Q_MAX_LENGTH } from '@/lib/users/validation';
import type { UserSummary } from '@/types/kudos';

interface UserSearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

/**
 * `A.2_Tìm kiếm sunner` overlay — Combobox + listbox bound to a
 * debounced `GET /api/users/search?q=…`. Selecting a row navigates
 * to that user's profile (`/users/<id>`) and closes the overlay.
 * `B.7.3` (Spotlight inline search) is a DIFFERENT experience and
 * does NOT share this overlay (resolved per Q14).
 */
export function UserSearchOverlay({ open, onClose }: UserSearchOverlayProps) {
  const t = useTranslations('kudosBoard');
  const tSearch = useTranslations('kudosBoard.search');

  if (!open) {
    return (
      <Dialog
        open={false}
        onClose={onClose}
        title={t('searchSunnerCta')}
        closeLabel={tSearch('closeAria')}
      >
        {null}
      </Dialog>
    );
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={t('searchSunnerCta')}
      closeLabel={tSearch('closeAria')}
    >
      <UserSearchOverlayBody onClose={onClose} />
    </Dialog>
  );
}

interface UserSearchOverlayBodyProps {
  onClose: () => void;
}

function UserSearchOverlayBody({ onClose }: UserSearchOverlayBodyProps) {
  const router = useRouter();
  const t = useTranslations('kudosBoard');
  const tSearch = useTranslations('kudosBoard.search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebounce(query, 200);
  const trimmed = debounced.trim();
  const tooLong = trimmed.length > USER_SEARCH_Q_MAX_LENGTH;

  useEffect(() => {
    if (trimmed.length === 0 || tooLong) return;
    const controller = new AbortController();
    // Flip the loading flag synchronously so the consumer renders the
    // spinner immediately — the alternative ref-based pattern wouldn't
    // re-render. The "subsequent setStates" inside the IIFE below run
    // after the async fetch and aren't flagged by the rule.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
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
        setError(tSearch('emptyResults'));
        setResults([]);
        setIsLoading(false);
        console.error('[UserSearchOverlay] search failed', cause);
      }
    })();
    return () => controller.abort();
  }, [trimmed, tooLong, tSearch]);

  // Derive what the listbox shows so we don't need a "reset on empty
  // query" effect (avoids the set-state-in-effect lint warning).
  const visibleResults = trimmed.length === 0 ? [] : results;
  const visibleLoading = trimmed.length === 0 ? false : isLoading;
  const visibleError =
    trimmed.length === 0 ? null : tooLong ? tSearch('emptyResults') : error;

  const options: ComboboxOption<UserSummary>[] = visibleResults.map((user) => ({
    value: user.id,
    label: (
      <span className="flex items-center justify-between gap-3">
        <span className="truncate font-medium">{user.fullName}</span>
        <span className="shrink-0 text-xs text-[var(--color-text-on-dark)]/60">
          {user.department?.name ?? '—'}
        </span>
      </span>
    ),
    data: user,
  }));

  const handleSelect = (option: ComboboxOption<UserSummary>) => {
    if (!option.data) return;
    router.push(`/users/${option.data.id}`);
    onClose();
  };

  return (
    <Combobox<UserSummary>
      label={t('searchSunnerCta')}
      ariaLabel={t('searchSunnerCta')}
      query={query}
      onQueryChange={setQuery}
      options={options}
      onSelect={handleSelect}
      placeholder={t('spotlightSearchPlaceholder')}
      emptyMessage={visibleError ?? tSearch('emptyResults')}
      loadingMessage={tSearch('loading')}
      isLoading={visibleLoading && visibleResults.length === 0}
      alwaysOpen
      inputClassName="block h-12 w-full rounded-full border border-[var(--color-kudos-input-border)] bg-[var(--color-kudos-input-bg)] px-4 text-sm text-[var(--color-text-on-dark)] focus-visible:outline-none focus-visible:border-[var(--color-primary)]"
    />
  );
}
