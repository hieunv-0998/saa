'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { KUDOS_MESSAGE_MAX_LENGTH } from '@/lib/kudos/validation';
import type { FormState } from './state';
import {
  cooldownSecondsRemaining,
  hasFailedUploads,
  hasInFlightUploads,
  isSubmitDisabled,
} from './state';

/**
 * Below the counter-reveal threshold the footer stays silent — the
 * 2000-char cap is generous enough that most Kudos never see the
 * counter, and revealing it only near the cap matches spec edge 25c
 * ("a counter appears once the user is within 100 chars of the cap").
 */
const COUNTER_REVEAL_THRESHOLD = KUDOS_MESSAGE_MAX_LENGTH - 100;

/**
 * `H_Frame 538` — modal action footer with `H.1 Hủy` (cancel) +
 * `H.2 Gửi` (primary submit). T033.
 *
 * **Disabled-state derivation** lives in the `isSubmitDisabled`
 * selector (state.ts) — covers every spec invariant (FR-002 / FR-003
 * / FR-010 / TR-001 50ms pending state) in one place. The footer
 * is pure rendering on top of that selector.
 *
 * **Cooldown** — when `state.submitStatus === 'cooldown'`, the
 * primary button shows the remaining seconds in its label
 * ("Gửi (45s)") so the user knows when the rate-limit window will
 * reset. The actual ticker (`COOLDOWN_TICK` dispatched every second)
 * is driven by `WriteKudoModal` (T035 — a setInterval mounted while
 * the cooldown is active).
 */
export interface SubmitFooterProps {
  state: FormState;
  /** Cancel button click handler — closes the modal and aborts
   *  in-flight uploads via the modal's reducer. */
  onCancel: () => void;
  /** Submit button click handler — kicks off useCreateKudos mutation.
   *  Only fires when isSubmitDisabled(state) === false. */
  onSubmit: () => void;
}

export function SubmitFooter({ state, onCancel, onSubmit }: SubmitFooterProps) {
  const t = useTranslations('kudosBoard.writeDialog');

  const disabled = isSubmitDisabled(state);
  const cooldownSeconds = cooldownSecondsRemaining(state);
  const isPending = state.submitStatus === 'pending';
  const isCooldown = state.submitStatus === 'cooldown';

  const primaryLabel = isPending
    ? t('submitPending')
    : isCooldown
      ? `${t('submit')} (${cooldownSeconds}s)`
      : t('submit');

  const messageLength = state.message.length;
  const showCounter = messageLength > COUNTER_REVEAL_THRESHOLD;
  const counterOver = messageLength > KUDOS_MESSAGE_MAX_LENGTH;

  return (
    <div className="flex w-full flex-col gap-2" data-testid="submit-footer-wrapper">
      {showCounter ? (
        <div
          className={[
            'self-end text-xs font-medium tabular-nums',
            counterOver
              ? 'text-[#CF1322]'
              : 'text-[var(--color-kudos-card-muted,#666)]',
          ].join(' ')}
          aria-live="polite"
          data-testid="submit-footer-counter"
        >
          {t('messageCounter', {
            count: messageLength,
            max: KUDOS_MESSAGE_MAX_LENGTH,
          })}
        </div>
      ) : null}
    <div className="flex w-full items-stretch gap-6" data-testid="submit-footer">
      {/* H.1 — Hủy. Always enabled so the user can escape at any time
          (including during pending / cooldown). */}
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center justify-center gap-2 rounded border border-[var(--color-kudos-input-border,#998C5F)] bg-[rgba(255,234,158,0.10)] px-6 py-4 transition-colors duration-200 hover:bg-[rgba(255,234,158,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] md:px-10"
        data-testid="submit-footer-cancel"
      >
        <span className="text-base font-bold leading-6 text-[var(--color-kudos-card-fg)]">
          {t('cancel')}
        </span>
        <Image
          src="/assets/sun-kudos/icons/write-kudo-modal/close.svg"
          alt=""
          width={24}
          height={24}
        />
      </button>

      {/* H.2 — Gửi. Disabled by the selector; aria-busy while pending
          so AT announces the in-flight state. */}
      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled}
        aria-busy={isPending || undefined}
        className={[
          'flex flex-1 items-center justify-center gap-2 rounded-lg p-4 transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
          disabled
            ? 'cursor-not-allowed bg-[#FFEA9E] opacity-60'
            : 'cursor-pointer bg-[#FFEA9E] hover:opacity-90',
        ].join(' ')}
        data-testid="submit-footer-submit"
      >
        <span className="text-base font-bold leading-6 text-[var(--color-kudos-card-fg)]">
          {primaryLabel}
        </span>
        <Image
          src="/assets/sun-kudos/icons/write-kudo-modal/send.svg"
          alt=""
          width={24}
          height={24}
        />
      </button>

      {/* In-flight / failed-upload hint — visually subtle but rendered
          when the gate kicks in because of uploads, so the user
          understands why Gửi is disabled. */}
      {(hasInFlightUploads(state) || hasFailedUploads(state)) && (
        <span
          className="sr-only"
          role="status"
          data-testid="submit-footer-upload-hint"
        >
          {hasInFlightUploads(state)
            ? 'Image upload in progress'
            : 'Image upload failed; retry or remove the image'}
        </span>
      )}
    </div>
    </div>
  );
}
