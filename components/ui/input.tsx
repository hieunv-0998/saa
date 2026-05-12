import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

const BASE =
  'block h-12 w-full bg-[var(--color-kudos-input-bg)] text-[var(--color-text-on-dark)] placeholder:text-[var(--color-text-on-dark)]/60 outline-none transition-colors duration-150 ease-in-out';
const VARIANT_PILL =
  'rounded-[var(--radius-kudos-pill,9999px)] border border-[var(--color-kudos-input-border)] px-12 focus-visible:border-[var(--color-primary)]';
const VARIANT_PLAIN =
  'rounded border border-[var(--color-kudos-input-border)] px-3 focus-visible:border-[var(--color-primary)]';

export type InputVariant = 'pill' | 'plain';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  variant?: InputVariant;
  /** Slot rendered absolutely-positioned on the left (pill variant only). */
  leftIcon?: ReactNode;
  /** Slot rendered absolutely-positioned on the right (pill variant only). */
  rightIcon?: ReactNode;
  /** Validation error message — sets aria-invalid + renders below the field. */
  error?: string;
  /** Visible label rendered above the input. If omitted, pair with aria-label. */
  label?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    variant = 'plain',
    leftIcon,
    rightIcon,
    error,
    label,
    className,
    id,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const reactId = useId();
  const inputId = id ?? `input-${reactId}`;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(' ') || undefined;
  const variantClasses = variant === 'pill' ? VARIANT_PILL : VARIANT_PLAIN;
  const inputClasses = [
    BASE,
    variantClasses,
    error ? 'border-[var(--color-error)]' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const field = (
    <input
      ref={ref}
      id={inputId}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={inputClasses}
      {...rest}
    />
  );

  return (
    <div className="block">
      {label ? (
        <label htmlFor={inputId} className="mb-2 block text-sm font-medium">
          {label}
        </label>
      ) : null}
      {variant === 'pill' ? (
        <div className="relative">
          {leftIcon ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
            >
              {leftIcon}
            </span>
          ) : null}
          {field}
          {rightIcon ? (
            <span className="absolute right-4 top-1/2 -translate-y-1/2">
              {rightIcon}
            </span>
          ) : null}
        </div>
      ) : (
        field
      )}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 text-sm text-[var(--color-error)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
});
