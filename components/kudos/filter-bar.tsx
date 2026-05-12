'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import {
  parseBoardUrlState,
  serializeBoardUrlState,
  updateBoardUrlState,
} from '@/lib/kudos-board/url-state';
import type { Department, Hashtag } from '@/types/kudos';

interface FilterBarProps {
  hashtags: readonly Hashtag[];
  departments: readonly Department[];
}

/**
 * `B.1_header` filter row — Hashtag and Phòng ban dropdowns. Selecting
 * a value updates the URL (`?hashtag=` / `?department=`); deselecting
 * removes it. Filter intersection defaults to AND per resolved Q3 with
 * a TODO callout in the spec.
 */
export function FilterBar({ hashtags, departments }: FilterBarProps) {
  const router = useRouter();
  const params = useSearchParams();
  const t = useTranslations('kudosBoard.filters');
  const [hashtagQuery, setHashtagQuery] = useState('');
  const [departmentQuery, setDepartmentQuery] = useState('');

  const current = useMemo(() => parseBoardUrlState(params), [params]);

  const hashtagOptions = useMemo<ComboboxOption<Hashtag>[]>(() => {
    const q = hashtagQuery.trim().toLowerCase();
    const filtered = q
      ? hashtags.filter((tag) => tag.name.toLowerCase().includes(q))
      : hashtags;
    return [
      { value: '__clear__', label: t('clear'), data: undefined as never },
      ...filtered.map((tag) => ({
        value: tag.id,
        label: tag.name,
        data: tag,
      })),
    ];
  }, [hashtagQuery, hashtags, t]);

  const departmentOptions = useMemo<ComboboxOption<Department>[]>(() => {
    const q = departmentQuery.trim().toLowerCase();
    const filtered = q
      ? departments.filter((d) => d.name.toLowerCase().includes(q))
      : departments;
    return [
      { value: '__clear__', label: t('clear'), data: undefined as never },
      ...filtered.map((d) => ({ value: d.id, label: d.name, data: d })),
    ];
  }, [departmentQuery, departments, t]);

  const pushNextState = useCallback(
    (patch: Parameters<typeof updateBoardUrlState>[1]) => {
      const next = updateBoardUrlState(current, patch);
      const search = serializeBoardUrlState(next);
      const qs = search.toString();
      router.push(qs ? `/sun-kudos?${qs}` : '/sun-kudos', { scroll: true });
    },
    [current, router],
  );

  return (
    <div
      role="toolbar"
      aria-label={`${t('hashtag')} / ${t('department')}`}
      className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end sm:gap-4"
    >
      <div className="min-w-[200px] flex-1">
        <Combobox<Hashtag>
          label={t('hashtag')}
          query={hashtagQuery}
          onQueryChange={setHashtagQuery}
          options={hashtagOptions}
          onSelect={(opt) => {
            if (opt.value === '__clear__') {
              setHashtagQuery('');
              pushNextState({ hashtag: null });
              return;
            }
            setHashtagQuery(opt.data?.name ?? '');
            pushNextState({ hashtag: opt.value });
          }}
          placeholder={t('hashtag')}
          emptyMessage={`— ${t('hashtag')} —`}
          inputClassName="block h-10 w-full rounded-full border border-[var(--color-kudos-input-border)] bg-[var(--color-kudos-input-bg)] px-4 text-sm text-[var(--color-text-on-dark)] focus-visible:outline-none focus-visible:border-[var(--color-primary)]"
        />
      </div>
      <div className="min-w-[200px] flex-1">
        <Combobox<Department>
          label={t('department')}
          query={departmentQuery}
          onQueryChange={setDepartmentQuery}
          options={departmentOptions}
          onSelect={(opt) => {
            if (opt.value === '__clear__') {
              setDepartmentQuery('');
              pushNextState({ department: null });
              return;
            }
            setDepartmentQuery(opt.data?.name ?? '');
            pushNextState({ department: opt.value });
          }}
          placeholder={t('department')}
          emptyMessage={`— ${t('department')} —`}
          inputClassName="block h-10 w-full rounded-full border border-[var(--color-kudos-input-border)] bg-[var(--color-kudos-input-bg)] px-4 text-sm text-[var(--color-text-on-dark)] focus-visible:outline-none focus-visible:border-[var(--color-primary)]"
        />
      </div>
    </div>
  );
}
