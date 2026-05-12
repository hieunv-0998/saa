'use client';

import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { KudosCard } from './kudos-card';
import { Pagination } from '@/components/ui/pagination';
import { serializeBoardUrlState, parseBoardUrlState } from '@/lib/kudos-board/url-state';
import type { PaginatedKudos } from '@/types/kudos';

interface AllKudosFeedProps {
  data: PaginatedKudos;
}

/**
 * `C_All kudos` feed — renders the list of `KudosCard`s plus the
 * `Pagination` control under it. Pagination drives URL state via
 * `?page=N` (Next.js soft navigation); the parent Server Component
 * re-fetches with the new page param. Filter params are preserved.
 *
 * Empty state copy comes from `kudosBoard.empty.allKudos`.
 */
export function AllKudosFeed({ data }: AllKudosFeedProps) {
  const router = useRouter();
  const params = useSearchParams();
  const t = useTranslations('kudosBoard');
  const tPagination = useTranslations('kudosBoard.pagination');

  const onPageChange = useCallback(
    (nextPage: number) => {
      const state = parseBoardUrlState(params);
      const search = serializeBoardUrlState({ ...state, page: nextPage });
      const qs = search.toString();
      router.push(qs ? `/sun-kudos?${qs}` : '/sun-kudos', { scroll: true });
    },
    [params, router],
  );

  if (data.items.length === 0) {
    return (
      <div
        className="rounded-[var(--radius-kudos-card,16px)] border border-dashed border-[var(--color-divider)] bg-[var(--color-kudos-bg)] p-12 text-center text-[var(--color-text-on-dark)]/80"
        data-testid="all-kudos-empty"
      >
        <p className="text-base">{t('empty.allKudos')}</p>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="all-kudos-heading"
      className="flex flex-col gap-6"
    >
      <h2 id="all-kudos-heading" className="sr-only">
        {t('sections.allKudosTitle')}
      </h2>
      <ul className="flex flex-col gap-6">
        {data.items.map((kudos) => (
          <li key={kudos.id}>
            <KudosCard kudos={kudos} />
          </li>
        ))}
      </ul>
      <Pagination
        page={data.page}
        totalPages={data.totalPages}
        onPageChange={onPageChange}
        labels={{
          prev: tPagination('prev'),
          next: tPagination('next'),
          page: (n) => tPagination('page', { n }),
          summary: (page, total) =>
            tPagination('summary', { page, total }),
        }}
      />
    </section>
  );
}
