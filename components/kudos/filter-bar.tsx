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
      className="flex flex-row items-center gap-2"
    >
      {/* B.1.1_ButtonHashtag pill */}
      <div className="relative">
        <Combobox<Hashtag>
          label={t('hashtag')}
          ariaLabel={t('hashtag')}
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
          inputClassName="h-[56px] w-auto min-w-[120px] rounded-[4px] border border-[#998C5F] bg-[rgba(255,234,158,0.10)] py-4 pl-4 pr-10 font-[Montserrat] text-[16px] font-bold leading-[24px] tracking-[0.15px] text-[var(--color-text-on-dark)] placeholder:font-bold placeholder:text-[var(--color-text-on-dark)] focus-visible:outline-none focus-visible:border-[var(--color-primary)]"
        />
        {/* Chevron-down icon */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-text-on-dark)]"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </span>
      </div>

      {/* B.1.2_Button Phong ban pill */}
      <div className="relative">
        <Combobox<Department>
          label={t('department')}
          ariaLabel={t('department')}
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
          inputClassName="h-[56px] w-auto min-w-[134px] rounded-[4px] border border-[#998C5F] bg-[rgba(255,234,158,0.10)] py-4 pl-4 pr-10 font-[Montserrat] text-[16px] font-bold leading-[24px] tracking-[0.15px] text-[var(--color-text-on-dark)] placeholder:font-bold placeholder:text-[var(--color-text-on-dark)] focus-visible:outline-none focus-visible:border-[var(--color-primary)]"
        />
        {/* Chevron-down icon */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-text-on-dark)]"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </span>
      </div>
    </div>
  );
}
