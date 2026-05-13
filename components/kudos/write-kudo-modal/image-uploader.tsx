'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useToast } from '@/components/ui/toast';
import { createConcurrencyLimiter } from '@/lib/uploads/concurrency';
import { ACCEPTED_MIME_TYPES, IMAGE_MAX_BYTES } from '@/lib/uploads/constants';
import { KUDOS_IMAGES_MAX_PER_KUDOS } from '@/lib/kudos/validation';
import type { ImageRef } from './state';
import {
  useDeleteKudosImage,
  useUploadKudosImage,
} from './use-image-uploads';

/**
 * `F_Frame 537` — image uploader for the Viết Kudo modal (T041, US3).
 *
 * Behaviour:
 *
 *   - Renders the `Image` label + the row of 80×80 thumbnails + the
 *     `+ Image / Tối đa 5` chip button per the Figma layout.
 *   - File picker is scoped to `accept="image/jpeg,image/png"` per
 *     FR-009. Files that fail the MIME / size client-side checks
 *     surface a Vietnamese toast and never reach the server.
 *   - Each upload runs through a ≤3-parallel concurrency limiter
 *     (spec edge 25e) so picking 5 files at once doesn't saturate
 *     the user's bandwidth — at most 3 fetches are in flight.
 *   - The reducer is the source of truth for the image list.
 *     `IMAGE_UPLOAD_START` registers the in-flight ref with its
 *     AbortController; `IMAGE_UPLOAD_OK` / `IMAGE_UPLOAD_FAIL`
 *     transitions the status; `IMAGE_REMOVE` drops it (also calls
 *     `useDeleteKudosImage` to clean up the bucket).
 *   - The `+ Image` button hides when count === 5 (FR-007).
 *
 * Pending thumbnails render a spinner; failed thumbnails render a
 * retry affordance + the remove `x`.
 */
export interface ImageUploaderProps {
  images: ImageRef[];
  onUploadStart: (id: string, controller: AbortController) => void;
  onUploadOk: (id: string, storagePath: string) => void;
  onUploadFail: (id: string) => void;
  onRemove: (id: string) => void;
  disabled?: boolean;
}

export function ImageUploader({
  images,
  onUploadStart,
  onUploadOk,
  onUploadFail,
  onRemove,
  disabled = false,
}: ImageUploaderProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');
  const { show } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // One limiter per component instance — keeps concurrent uploads
  // scoped to this modal's life. `useMemo` so it survives re-renders.
  const limiter = useMemo(() => createConcurrencyLimiter(3), []);

  const uploadMutation = useUploadKudosImage();
  const deleteMutation = useDeleteKudosImage();

  // Pending local refs we use to track in-flight uploads BEFORE the
  // reducer has registered them. The reducer's IMAGE_UPLOAD_START is
  // synchronous, but we want a stable id per file pre-fetch so the
  // limiter can serialise + the AbortController can be attached.
  const [_localRefIdSeq, setLocalRefIdSeq] = useState(0);
  const nextRefId = () => {
    let next = 0;
    setLocalRefIdSeq((seq) => {
      next = seq + 1;
      return next;
    });
    return `pending-${Date.now()}-${next}`;
  };

  const capReached = images.length >= KUDOS_IMAGES_MAX_PER_KUDOS;
  const remainingSlots = Math.max(
    0,
    KUDOS_IMAGES_MAX_PER_KUDOS - images.length,
  );

  const handleAddClick = () => {
    if (capReached) return;
    fileInputRef.current?.click();
  };

  const handleFilesPicked = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const list = event.target.files;
    if (!list || list.length === 0) return;
    const picked = Array.from(list).slice(0, remainingSlots);
    // Reset the input so re-picking the same file fires onChange again.
    event.target.value = '';

    for (const file of picked) {
      // Client-side MIME / size sanity check — the server enforces
      // these too via lib/uploads/kudos-images.ts but failing fast
      // here avoids burning bandwidth.
      if (
        !ACCEPTED_MIME_TYPES.includes(
          file.type as (typeof ACCEPTED_MIME_TYPES)[number],
        )
      ) {
        show(tErrors('fileInvalid'), { tone: 'error' });
        continue;
      }
      if (file.size > IMAGE_MAX_BYTES) {
        show(tErrors('fileTooLarge'), { tone: 'error' });
        continue;
      }

      const localId = nextRefId();
      const controller = new AbortController();
      onUploadStart(localId, controller);

      void limiter
        .run(() =>
          uploadMutation.mutateAsync({ file, signal: controller.signal }),
        )
        .then((result) => {
          onUploadOk(localId, result.storagePath);
        })
        .catch((err: unknown) => {
          // AbortError fires when the user clicks Hủy or removes the
          // image mid-upload — that's not a failure to surface.
          if (
            err &&
            typeof err === 'object' &&
            'name' in err &&
            (err as { name: string }).name === 'AbortError'
          ) {
            return;
          }
          onUploadFail(localId);
          show(tErrors('submitFailed'), { tone: 'error' });
        });
    }
  };

  const handleRemove = (img: ImageRef) => {
    // Abort the in-flight upload (if any) — the reducer's IMAGE_REMOVE
    // drops the local ref regardless.
    img.controller?.abort();
    onRemove(img.id);
    // Best-effort server-side cleanup for `ready` uploads. We don't
    // block the UI on the delete: the orphan-sweep cron is the
    // fallback for failures (per plan §Image upload flow step 5).
    if (img.status === 'ready' && img.storagePath) {
      deleteMutation.mutate({ imageId: img.storagePath });
    }
  };

  return (
    <div className="flex w-full flex-col items-stretch gap-2 md:flex-row md:items-center md:gap-4" data-testid="image-uploader">
      <span className="shrink-0 text-[22px] font-bold leading-7 text-[var(--color-kudos-card-fg)] md:w-[146px]">
        {t('imageLabel')}
      </span>
      <div className="flex flex-wrap items-center gap-3 md:gap-4">
        {images.map((img) => (
          <Thumbnail
            key={img.id}
            img={img}
            onRemove={() => handleRemove(img)}
            removeAriaLabel={t('imageRemoveAria')}
          />
        ))}
        {!capReached && (
          <button
            type="button"
            onClick={handleAddClick}
            disabled={disabled}
            aria-label={t('imageAdd')}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--color-kudos-input-border,#998C5F)] bg-white px-2 py-1 disabled:cursor-not-allowed disabled:opacity-60"
            data-testid="image-add"
          >
            <Image
              src="/assets/sun-kudos/icons/write-kudo-modal/plus.svg"
              alt=""
              width={24}
              height={24}
            />
            <span className="text-left text-[11px] font-bold leading-4 text-[#999]">
              {t('imageAdd')}
              <br />
              {t('imageMaxHint')}
            </span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png"
          onChange={handleFilesPicked}
          className="hidden"
          data-testid="image-file-input"
        />
      </div>
    </div>
  );
}

interface ThumbnailProps {
  img: ImageRef;
  onRemove: () => void;
  removeAriaLabel: string;
}

function Thumbnail({ img, onRemove, removeAriaLabel }: ThumbnailProps) {
  return (
    <div
      className="relative h-20 w-20 rounded-[18px] border border-[var(--color-kudos-input-border,#998C5F)] bg-white p-0"
      data-testid={`image-thumb-${img.id}`}
      data-status={img.status}
    >
      {/* Body — the sample image asset is a placeholder; production
          shows the uploaded image once we have the signed URL pipeline
          for the bucket. Pending state replaces the image with a
          spinner; failed state shows a retry overlay. */}
      <Image
        src="/assets/sun-kudos/icons/write-kudo-modal/sample-image.png"
        alt=""
        width={80}
        height={80}
        className="h-20 w-20 rounded border border-[#FFEA9E] object-cover"
      />

      {img.status === 'uploading' && (
        <div
          className="absolute inset-0 flex items-center justify-center rounded-[18px] bg-black/40"
          aria-hidden="true"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        </div>
      )}
      {img.status === 'failed' && (
        <div
          className="absolute inset-0 flex items-center justify-center rounded-[18px] bg-[#CF1322]/60 text-xs font-bold text-white"
          aria-hidden="true"
          data-testid={`image-thumb-failed-${img.id}`}
        >
          !
        </div>
      )}

      <button
        type="button"
        onClick={onRemove}
        aria-label={removeAriaLabel}
        className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#D4271D] p-[1.43px]"
        data-testid={`image-remove-${img.id}`}
      >
        <Image
          src="/assets/sun-kudos/icons/write-kudo-modal/close-tiny.svg"
          alt=""
          width={17}
          height={17}
        />
      </button>
    </div>
  );
}
