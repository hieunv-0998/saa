'use client';

import { useTranslations } from 'next-intl';
import { ANON_DISPLAY_NAME_MAX_LENGTH } from '@/lib/kudos/validation';

/**
 * `G_Gửi ẩn danh` — anonymous-send toggle for the Viết Kudo modal
 * (T053, US6). Default is unchecked (FR-010); checking it reveals an
 * inline display-name input that's required for submit (the
 * cross-field invariant in `kudosCreateSchema` + the reducer's
 * `isSubmitDisabled` selector enforces this server-side and on the
 * footer simultaneously).
 *
 * The reducer's `TOGGLE_ANONYMOUS` action handles the on/off flip and
 * clears the display name when toggling off (so a re-toggle starts
 * fresh, not with stale input). `SET_ANON_NAME` truncates beyond the
 * `ANON_DISPLAY_NAME_MAX_LENGTH` cap defensively.
 */
export interface AnonymousToggleProps {
  anonymous: boolean;
  anonymousDisplayName: string;
  onToggle: () => void;
  onNameChange: (name: string) => void;
  disabled?: boolean;
  /** Whether the modal has flagged required-fields after a Gửi click —
   *  used to surface the inline "name required when anonymous" error
   *  only after the user has attempted to submit. */
  showRequiredError?: boolean;
}

export function AnonymousToggle({
  anonymous,
  anonymousDisplayName,
  onToggle,
  onNameChange,
  disabled = false,
  showRequiredError = false,
}: AnonymousToggleProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');

  const showNameError =
    showRequiredError && anonymous && anonymousDisplayName.length === 0;

  return (
    <div className="flex w-full flex-col gap-2" data-testid="anonymous-toggle">
      <label className="flex w-full cursor-pointer items-center gap-4">
        <input
          type="checkbox"
          checked={anonymous}
          onChange={onToggle}
          disabled={disabled}
          aria-checked={anonymous}
          className="h-6 w-6 rounded border border-[#999] bg-white accent-[var(--color-primary)] disabled:cursor-not-allowed"
          data-testid="anonymous-toggle-checkbox"
        />
        <span className="text-[22px] font-bold leading-7 text-[#999]">
          {t('anonymousLabel')}
        </span>
      </label>

      {/* Display-name input — only rendered when the checkbox is on
          (spec ID-43 / ID-44). When toggled off, the reducer clears
          the name; we mirror that here by NOT rendering the input. */}
      {anonymous && (
        <div className="ml-10 flex w-full max-w-[514px] flex-col gap-1">
          <input
            type="text"
            value={anonymousDisplayName}
            onChange={(e) => onNameChange(e.target.value)}
            disabled={disabled}
            maxLength={ANON_DISPLAY_NAME_MAX_LENGTH}
            placeholder={t('anonymousNamePlaceholder')}
            aria-label={t('anonymousNamePlaceholder')}
            aria-invalid={showNameError}
            aria-required="true"
            className={[
              'h-12 rounded-lg border bg-white px-4 text-base font-bold leading-6 text-[var(--color-kudos-card-fg)] placeholder:text-[#999] focus-visible:outline-none focus-visible:border-[var(--color-primary)]',
              showNameError
                ? 'border-[#CF1322]'
                : 'border-[var(--color-kudos-input-border,#998C5F)]',
            ].join(' ')}
            data-testid="anonymous-name-input"
          />
          {showNameError && (
            <p
              className="text-xs font-bold leading-4 text-[#CF1322]"
              role="alert"
              data-testid="anonymous-name-error"
            >
              {tErrors('requiredEmpty')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
