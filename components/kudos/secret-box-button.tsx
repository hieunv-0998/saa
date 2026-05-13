'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog } from '@/components/ui/dialog';

interface SecretBoxButtonProps {
  /**
   * Optional pre-built body for the Secret Box dialog. The full Secret Box
   * dialog UX (frames `J3-4YFIpMM` / `K-LuEblC08` / `SOzErYSp_S`) is a
   * separate spec — this button ships a localised placeholder so the
   * trigger is clickable end-to-end in the meantime.
   */
  children?: React.ReactNode;
}

/**
 * `D.1.8_Button mở quà` — opens the Secret Box dialog (frame `1466:7676`,
 * out-of-scope here). Until that dialog spec is wired, we show a
 * placeholder Dialog confirming the action so the trigger has a visible
 * effect. POST to `/api/secret-boxes/next` will be added when the secret
 * box service is implemented in Phase 14.
 *
 * Figma spec (node 2940:13497):
 *   374×60, border-radius 8px, bg #FFEA9E, flex-row center, gap 8px,
 *   padding 16px. Text: Montserrat 22px/28 bold, color #00100A.
 *   Icon: 24×24 MM_MEDIA_Open Gift (left of text).
 */
export function SecretBoxButton({ children }: SecretBoxButtonProps) {
  const t = useTranslations('kudosBoard.stats');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="secret-box-button"
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FFEA9E] px-4 py-4 font-['Montserrat'] text-[22px] font-bold leading-7 text-[#00100A] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFEA9E]"
        style={{ minHeight: '60px' }}
      >
        {/* 24×24 gift icon placeholder — MM_MEDIA_Open Gift */}
        <svg
          aria-hidden="true"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M20 12v10H4V12M22 7H2v5h20V7zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"
            stroke="#00100A"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>{t('openGift')}</span>
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t('openGift')}
      >
        {children ?? (
          <p className="text-sm text-[var(--color-text-on-dark)]/80">
            Coming soon — the Secret Box flow will ship with its own spec.
          </p>
        )}
      </Dialog>
    </>
  );
}
