'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

interface SecretBoxButtonProps {
  /** Visual variant for the button. Inside the sidebar we use `primary`. */
  variant?: 'primary' | 'secondary';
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
 */
export function SecretBoxButton({
  variant = 'primary',
  children,
}: SecretBoxButtonProps) {
  const t = useTranslations('kudosBoard.stats');
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size="md"
        type="button"
        onClick={() => setOpen(true)}
        data-testid="secret-box-button"
        className="w-full"
      >
        <Image
          src="/assets/sun-kudos/icons/copy-link.svg"
          alt=""
          width={20}
          height={20}
        />
        <span>{t('openGift')}</span>
      </Button>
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
