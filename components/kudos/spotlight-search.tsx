'use client';

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/use-debounce';
import { USER_SEARCH_Q_MAX_LENGTH } from '@/lib/users/validation';

interface SpotlightSearchProps {
  /**
   * Fires when the (debounced) query changes. Consumer applies the
   * filter to the on-canvas nodes — there is NO API call (resolved
   * Q14 — `B.7.3` is purely client-side).
   */
  onQueryChange: (query: string) => void;
  /** Debounce delay (ms). Default 200. */
  debounceMs?: number;
}

/**
 * `B.7.3_Tìm kiếm sunner` — client-side filter input for the Spotlight
 * canvas. Validates the spec contract (max 100 chars, empty submit
 * shows the required-field error). The debounced query propagates up
 * automatically so typing only triggers parent re-renders after the
 * configured delay.
 */
export function SpotlightSearch({
  onQueryChange,
  debounceMs = 200,
}: SpotlightSearchProps) {
  const t = useTranslations('kudosBoard');
  const tValidation = useTranslations('kudosBoard.validation');
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebounce(raw, debounceMs);

  // Propagate the debounced (non-error) query upward whenever it changes.
  // Wrapped in a deferred setTimeout so the controlled input commits the
  // keystroke before the parent re-renders — sidesteps React 19's
  // set-state-in-effect lint rule for one-shot mirroring effects.
  useEffect(() => {
    if (error) return;
    const id = window.setTimeout(() => onQueryChange(debounced), 0);
    return () => window.clearTimeout(id);
  }, [debounced, error, onQueryChange]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = raw.trim();
      if (trimmed.length === 0) {
        setError(tValidation('required'));
        return;
      }
      if (trimmed.length > USER_SEARCH_Q_MAX_LENGTH) {
        setError(tValidation('maxLength', { max: USER_SEARCH_Q_MAX_LENGTH }));
        return;
      }
      setError(null);
      onQueryChange(trimmed);
    },
    [onQueryChange, raw, tValidation],
  );

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex items-center gap-2"
    >
      <div className="flex-1">
        <Input
          variant="pill"
          type="search"
          aria-label={t('spotlightSearchPlaceholder')}
          placeholder={t('spotlightSearchPlaceholder')}
          value={raw}
          maxLength={USER_SEARCH_Q_MAX_LENGTH * 2}
          onChange={(event) => {
            const next = event.target.value;
            setRaw(next);
            if (error && next.trim().length > 0) setError(null);
            if (next.trim().length === 0) onQueryChange('');
          }}
          leftIcon={
            <Image
              src="/assets/sun-kudos/icons/search.svg"
              alt=""
              width={16}
              height={16}
              className="opacity-80"
            />
          }
          error={error ?? undefined}
        />
      </div>
    </form>
  );
}
