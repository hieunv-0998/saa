import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant = 'star' | 'hashtag' | 'neutral';

const BASE =
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide';

const VARIANTS: Record<BadgeVariant, string> = {
  star: 'bg-[var(--color-button-secondary-bg)] text-[var(--color-primary)]',
  hashtag:
    'bg-[var(--color-kudos-hashtag-bg)] text-[var(--color-kudos-hashtag-fg)]',
  neutral: 'bg-[var(--color-button-secondary-bg)] text-[var(--color-text-on-dark)]',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children?: ReactNode;
}

export function Badge({
  variant = 'neutral',
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[BASE, VARIANTS[variant], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </span>
  );
}
