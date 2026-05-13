'use client';

import { useId } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

/**
 * `Frame 552` — the Viết Kudo modal's "Danh hiệu" (award title) input.
 * UI-only field for now: not wired into the submit payload, but the
 * value is stored on the form reducer so the user's typing survives
 * across re-renders / cooldown ticks. Once the spec reconciles this
 * field with the create-kudos contract, plumbing into the payload is a
 * one-line addition in `write-kudo-modal.tsx`.
 *
 * Layout mirrors `B_Chọn người nhận`: 146px label column + flex-1
 * input + 24px chevron-down decoration. The hint sits under the input,
 * offset to align with the input's left edge.
 */
export interface AwardTitleFieldProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  /** When true + value empty, surface the inline required-empty error
   *  — currently visual-only since submit is not gated on this field. */
  showRequiredError?: boolean;
}

export function AwardTitleField({
  value,
  onChange,
  disabled = false,
  showRequiredError = false,
}: AwardTitleFieldProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');
  const inputId = useId();
  const isInvalid = showRequiredError && value.length === 0;

  return (
    <div className="flex w-full flex-col gap-2 md:gap-1" data-testid="award-title-field">
      <div className="flex w-full flex-col items-stretch gap-2 md:flex-row md:items-center md:gap-4">
        <div className="flex shrink-0 items-center gap-0.5 md:w-[146px]">
          <label
            htmlFor={inputId}
            className="text-[22px] font-bold leading-7 text-[var(--color-kudos-card-fg)]"
          >
            {t('awardTitleLabel')}
          </label>
          <span
            aria-label="bắt buộc"
            className="text-base font-bold leading-5 text-[#CF1322]"
          >
            *
          </span>
        </div>
        <div className="relative flex-1">
          <input
            id={inputId}
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={disabled}
            placeholder={t('awardTitlePlaceholder')}
            aria-invalid={isInvalid || undefined}
            aria-required="true"
            className={[
              'block h-14 w-full rounded-lg border bg-white pl-6 pr-12 text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] placeholder:text-[#999] transition-colors duration-200 focus-visible:outline-none focus-visible:border-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60',
              isInvalid
                ? 'border-[#CF1322]'
                : 'border-[var(--color-kudos-input-border,#998C5F)]',
            ].join(' ')}
            data-testid="award-title-input"
          />
          <Image
            src="/assets/sun-kudos/icons/write-kudo-modal/chevron-down.svg"
            alt=""
            width={24}
            height={24}
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 h-6 w-6 -translate-y-1/2"
          />
        </div>
      </div>
      <div className="flex w-full">
        <div className="hidden shrink-0 md:block md:w-[146px]" aria-hidden="true" />
        <p className="whitespace-pre-line text-sm font-bold leading-5 text-[#999] md:ml-4 md:text-base md:leading-6">
          {t('awardTitleHint')}
        </p>
      </div>
      {isInvalid && (
        <p
          className="text-xs font-bold leading-4 text-[#CF1322] md:ml-[162px]"
          role="alert"
          data-testid="award-title-error"
        >
          {tErrors('requiredEmpty')}
        </p>
      )}
    </div>
  );
}
