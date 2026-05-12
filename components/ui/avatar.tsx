import Image from 'next/image';
import type { CSSProperties } from 'react';

export type AvatarSize = 'sm' | 'md' | 'lg';

const SIZE_PX: Record<AvatarSize, number> = { sm: 32, md: 48, lg: 64 };

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  className?: string;
}

/**
 * Circular profile avatar. Uses Next.js `<Image>` when a `src` is
 * provided; falls back to a coloured circle with initials otherwise.
 * `name` is always required so we have an accessible alt text and a
 * deterministic fallback.
 */
export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const dimension = SIZE_PX[size];
  const baseClasses = ['relative overflow-hidden rounded-full', className]
    .filter(Boolean)
    .join(' ');
  const style: CSSProperties = { width: dimension, height: dimension };

  if (src) {
    return (
      <span className={baseClasses} style={style}>
        <Image
          src={src}
          alt={name}
          fill
          sizes={`${dimension}px`}
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span
      className={[
        baseClasses,
        'flex items-center justify-center bg-[var(--color-button-secondary-bg)] font-bold uppercase text-[var(--color-primary)]',
      ].join(' ')}
      style={style}
      role="img"
      aria-label={name}
    >
      {initialsFor(name)}
    </span>
  );
}
