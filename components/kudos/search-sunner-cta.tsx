'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { UserSearchOverlay } from './user-search-overlay';

/**
 * `A.2_Tìm kiếm sunner` — pill-shaped CTA that opens the user-search
 * overlay. Sits next to `A.1_Button ghi nhận` (compose) in the dual
 * CTA row under the hero.
 */
export function SearchSunnerCta() {
  const t = useTranslations('kudosBoard');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex h-12 w-full items-center gap-3 rounded-[var(--radius-kudos-pill,9999px)] border border-[var(--color-kudos-input-border)] bg-[var(--color-kudos-input-bg)] px-4 text-left text-sm text-[var(--color-text-on-dark)]/80 transition-colors duration-150 ease-in-out hover:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        data-testid="a2-search-cta"
      >
        <Image
          src="/assets/sun-kudos/icons/search.svg"
          alt=""
          width={20}
          height={20}
          className="opacity-80"
        />
        <span className="flex-1 truncate">{t('searchSunnerCta')}</span>
      </button>
      <UserSearchOverlay open={open} onClose={() => setOpen(false)} />
    </>
  );
}
