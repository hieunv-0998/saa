'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

/**
 * `A.1_Button ghi nhận` — pill-shaped input that opens the
 * send-Kudos dialog (frame out-of-scope per spec). Until that
 * dialog ships with its own spec, the pill opens a localised
 * placeholder Dialog so the trigger has a visible effect.
 */
export function ComposeCta() {
  const t = useTranslations('kudosBoard');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex h-12 w-full items-center gap-3 rounded-[var(--radius-kudos-pill,9999px)] border border-[var(--color-kudos-input-border)] bg-[var(--color-kudos-input-bg)] px-4 text-left text-sm text-[var(--color-text-on-dark)]/80 transition-colors duration-150 ease-in-out hover:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        data-testid="a1-compose-cta"
        aria-haspopup="dialog"
      >
        <Image
          src="/assets/sun-kudos/icons/pen.svg"
          alt=""
          width={20}
          height={20}
          className="opacity-80"
        />
        <span className="flex-1 truncate">{t('composePlaceholder')}</span>
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t('composePlaceholder')}
      >
        <p className="text-sm text-[var(--color-text-on-dark)]/80">
          The send-Kudos dialog ships with its own spec.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button onClick={() => setOpen(false)}>OK</Button>
        </div>
      </Dialog>
    </>
  );
}
