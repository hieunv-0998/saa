'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useWindowKey } from '@/hooks/use-window-key';

export interface LightboxImage {
  src: string;
  alt: string;
  /** Optional intrinsic dimensions; falls back to `fill`. */
  width?: number;
  height?: number;
}

interface LightboxProps {
  open: boolean;
  onClose: () => void;
  images: readonly LightboxImage[];
  /** Initial image index when the lightbox opens. */
  initialIndex?: number;
  /** Localised aria labels. */
  labels?: {
    close: string;
    prev: string;
    next: string;
  };
}

const DEFAULT_LABELS: NonNullable<LightboxProps['labels']> = {
  close: 'Close',
  prev: 'Previous image',
  next: 'Next image',
};

/**
 * Full-screen image viewer with prev/next nav and keyboard support
 * (Esc to close, arrow keys to navigate). Renders nothing when
 * `open === false`; the inner body is unmounted between sessions so
 * the `initialIndex` is honoured on every re-open without an effect.
 */
export function Lightbox(props: LightboxProps) {
  if (!props.open || props.images.length === 0) return null;
  return <LightboxBody {...props} />;
}

function LightboxBody({
  onClose,
  images,
  initialIndex = 0,
  labels = DEFAULT_LABELS,
}: LightboxProps) {
  const [index, setIndex] = useState(() =>
    Math.min(initialIndex, Math.max(0, images.length - 1)),
  );

  useWindowKey('Escape', onClose);
  useWindowKey('ArrowLeft', () => setIndex((i) => Math.max(0, i - 1)));
  useWindowKey('ArrowRight', () =>
    setIndex((i) => Math.min(images.length - 1, i + 1)),
  );

  const current = images[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        aria-label={labels.close}
        onClick={onClose}
        className="absolute right-4 top-4 rounded p-2 text-white/80 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span aria-hidden="true">×</span>
      </button>
      {images.length > 1 ? (
        <button
          type="button"
          aria-label={labels.prev}
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="absolute left-4 rounded p-2 text-white/80 hover:bg-white/10 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span aria-hidden="true">‹</span>
        </button>
      ) : null}
      <div className="relative h-[80vh] w-[80vw]">
        {current.width && current.height ? (
          <Image
            src={current.src}
            alt={current.alt}
            width={current.width}
            height={current.height}
            className="mx-auto h-full w-auto object-contain"
          />
        ) : (
          <Image
            src={current.src}
            alt={current.alt}
            fill
            sizes="80vw"
            className="object-contain"
          />
        )}
      </div>
      {images.length > 1 ? (
        <button
          type="button"
          aria-label={labels.next}
          disabled={index >= images.length - 1}
          onClick={() => setIndex((i) => Math.min(images.length - 1, i + 1))}
          className="absolute right-4 rounded p-2 text-white/80 hover:bg-white/10 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span aria-hidden="true">›</span>
        </button>
      ) : null}
    </div>
  );
}
