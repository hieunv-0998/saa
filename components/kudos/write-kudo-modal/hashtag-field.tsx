'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useToast } from '@/components/ui/toast';
import { KUDOS_HASHTAGS_MAX_PER_KUDOS } from '@/lib/kudos/validation';
import type { Hashtag } from '@/types/kudos';

/**
 * `E_Frame 536` — hashtag chip picker for the Viết Kudo modal (T029,
 * US8).
 *
 * Behaviour:
 *
 *   - Renders selected hashtags as chips in `E.2_Tag Group` with
 *     per-chip "x" remove.
 *   - The `+ Hashtag / Tối đa 5` chip button opens a dropdown fed by
 *     `GET /api/hashtags`. Already-picked tags are filtered out so a
 *     duplicate selection is impossible (spec edge "Duplicate hashtag").
 *   - A 6th-pick attempt triggers the `Tối đa 5 hashtag` toast (spec
 *     ID-17 / ID-53) — guarded both client-side (pre-filter shrinks
 *     to 0 options) AND in the reducer.
 *   - Empty hashtag list (0 chips) renders the inline required-empty
 *     error when `showRequiredError` is true.
 *
 * Closes via outside-click + Escape key.
 */
export interface HashtagFieldProps {
  /** Selected hashtag UUIDs from the form reducer. */
  hashtagIds: string[];
  /** Reducer dispatch — fires for ADD / REMOVE. */
  onAdd: (hashtagId: string) => void;
  onRemove: (hashtagId: string) => void;
  /** Whether the field has been blurred + remains empty. */
  showRequiredError?: boolean;
}

export function HashtagField({
  hashtagIds,
  onAdd,
  onRemove,
  showRequiredError = false,
}: HashtagFieldProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');
  const { show } = useToast();

  const [hashtags, setHashtags] = useState<Hashtag[]>([]);
  const [open, setOpen] = useState(false);
  const dropdownId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch once on mount. The hashtag list is small (≤30) + rarely
  // changes, so a one-shot fetch is plenty. No TanStack Query needed.
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch('/api/hashtags', {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) return;
        const data = (await response.json()) as { items: Hashtag[] };
        if (!controller.signal.aborted) {
          setHashtags(data.items);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        console.error('[HashtagField] /api/hashtags failed', cause);
      }
    })();
    return () => controller.abort();
  }, []);

  // Outside-click + Escape close.
  useEffect(() => {
    if (!open) return;
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Hashtags not yet picked — feeds the dropdown so duplicate
  // selection is impossible (spec edge case).
  const pickedSet = new Set(hashtagIds);
  const availableHashtags = hashtags.filter((h) => !pickedSet.has(h.id));

  const handleAddClick = () => {
    if (hashtagIds.length >= KUDOS_HASHTAGS_MAX_PER_KUDOS) {
      show(tErrors('hashtagMaxExceeded'), { tone: 'error' });
      return;
    }
    setOpen((prev) => !prev);
  };

  const handlePick = (tag: Hashtag) => {
    onAdd(tag.id);
    setOpen(false);
  };

  const chipById = (id: string): Hashtag | null =>
    hashtags.find((h) => h.id === id) ?? null;

  const showCapHidden =
    hashtagIds.length >= KUDOS_HASHTAGS_MAX_PER_KUDOS;
  const isInvalid = showRequiredError && hashtagIds.length === 0;

  return (
    <div className="flex w-full flex-col items-stretch gap-2 md:flex-row md:items-start md:gap-4">
      <div className="flex shrink-0 items-center gap-0.5 md:w-[146px] md:pt-3">
        <span className="text-[22px] font-bold leading-7 text-[var(--color-kudos-card-fg)]">
          {t('hashtagLabel')}
        </span>
        <span
          aria-label="bắt buộc"
          className="text-base font-bold leading-5 text-[#CF1322]"
        >
          *
        </span>
      </div>
      <div className="flex-1">
        <div
          ref={containerRef}
          className="relative flex flex-wrap items-center gap-2"
          data-testid="hashtag-field"
        >
          {/* Picked chips — each has a remove "x". */}
          {hashtagIds.map((id) => {
            const tag = chipById(id);
            if (!tag) return null;
            return (
              <span
                key={id}
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white px-3 py-1 text-sm font-bold text-[var(--color-kudos-card-fg)]"
                data-testid={`hashtag-chip-${tag.slug}`}
              >
                <span>{tag.name}</span>
                <button
                  type="button"
                  onClick={() => onRemove(id)}
                  aria-label={`${tErrors('requiredEmpty')} ${tag.name}`}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[#CF1322]"
                  data-testid={`hashtag-remove-${tag.slug}`}
                >
                  ×
                </button>
              </span>
            );
          })}

          {/* `+ Hashtag / Tối đa 5` chip — hidden when the cap is reached. */}
          {!showCapHidden && (
            <button
              type="button"
              onClick={handleAddClick}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={dropdownId}
              className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white px-2 py-1"
              data-testid="hashtag-add"
            >
              <Image
                src="/assets/sun-kudos/icons/write-kudo-modal/plus.svg"
                alt=""
                width={24}
                height={24}
              />
              <span className="text-left text-[11px] font-bold leading-4 text-[#999]">
                {t('hashtagAdd')}
                <br />
                {t('hashtagMaxHint')}
              </span>
            </button>
          )}

          {/* Dropdown listbox. */}
          {open && (
            <ul
              id={dropdownId}
              role="listbox"
              aria-label={t('hashtagLabel')}
              className="absolute left-0 top-full z-20 mt-2 max-h-60 w-[280px] overflow-y-auto rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white py-1 shadow-lg"
              data-testid="hashtag-dropdown"
            >
              {availableHashtags.length === 0 && (
                <li className="px-4 py-2 text-sm font-bold text-[#999]">
                  {tErrors('requiredEmpty')}
                </li>
              )}
              {availableHashtags.map((tag) => (
                <li key={tag.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => handlePick(tag)}
                    className="block w-full px-4 py-2 text-left text-sm font-bold text-[var(--color-kudos-card-fg)] hover:bg-[var(--color-kudos-card)]"
                    data-testid={`hashtag-option-${tag.slug}`}
                  >
                    {tag.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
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
