'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Lightbox, type LightboxImage } from '@/components/ui/lightbox';
import type { KudosImage } from '@/types/kudos';

interface KudosCardImageStripProps {
  images: readonly KudosImage[];
  /** Override the lightbox aria-label / accessibility text. */
  ariaLabel?: string;
  className?: string;
}

const THUMB_SIZE = 88;

/**
 * Up to 5 image thumbnails for a Kudos card (`C.3.6_Image đính kèm`).
 * Each thumbnail is a real `<button>` so keyboard users can open the
 * lightbox; the lightbox itself is the existing `Lightbox` primitive
 * with arrow-key navigation + Esc-to-close.
 */
export function KudosCardImageStrip({
  images,
  ariaLabel,
  className,
}: KudosCardImageStripProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const lightboxImages: LightboxImage[] = images.map((image) => ({
    src: image.url,
    alt: ariaLabel ?? `Kudos image ${image.position + 1}`,
  }));

  return (
    <>
      <ul
        className={['flex flex-wrap gap-2', className].filter(Boolean).join(' ')}
      >
        {images.map((image, index) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={`Open image ${index + 1} of ${images.length}`}
              className="block overflow-hidden rounded transition-transform duration-150 ease-in-out hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              <Image
                src={image.url}
                alt=""
                width={THUMB_SIZE}
                height={THUMB_SIZE}
                className="block h-[88px] w-[88px] object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox
        open={openIndex !== null}
        onClose={() => setOpenIndex(null)}
        images={lightboxImages}
        initialIndex={openIndex ?? 0}
      />
    </>
  );
}
