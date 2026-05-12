import type { HTMLAttributes, ReactNode } from 'react';

const BASE =
  'rounded-[var(--radius-kudos-card,16px)] bg-[var(--color-kudos-card)] text-[var(--color-kudos-card-fg)] shadow-[0_4px_12px_rgba(0,0,0,0.18)]';

interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Render as `<article>` (default), `<section>`, or `<div>`. */
  as?: 'article' | 'section' | 'div';
  children?: ReactNode;
}

export function Card({ as = 'article', className, children, ...rest }: CardProps) {
  const Tag = as;
  const classes = [BASE, className].filter(Boolean).join(' ');
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={['flex items-start justify-between px-6 pt-6', className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardBody({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={['px-6 py-4', className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={['flex items-center justify-between px-6 pb-6 pt-2', className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
