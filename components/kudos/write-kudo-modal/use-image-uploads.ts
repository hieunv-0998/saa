'use client';

import { useMutation } from '@tanstack/react-query';

/**
 * Client-side mutation hooks for `POST /api/uploads/kudos-images` and
 * `DELETE /api/uploads/kudos-images/[id]` (T040).
 *
 * Neither hook invalidates any TanStack Query cache — uploaded images
 * are tracked in the modal's local reducer (`state.images`) and don't
 * appear in any feed/list query until the parent Kudos is created via
 * `POST /api/kudos`. After that, `useCreateKudos.onSuccess` invalidates
 * `kudosKeys.all()` which sweeps up the image associations.
 *
 * The HTTP path is the only contract the modal cares about here —
 * file validation lives server-side in `lib/uploads/kudos-images.ts`
 * (MIME / size / magic-byte sniff). The client-side hooks just pipe
 * bytes through and translate the response envelope.
 */

export interface UploadResult {
  /** Same as `storagePath`. Threaded back through the reducer as the
   *  imageRef's `id`. */
  id: string;
  /** `<senderId>/<nanoid>.<ext>` — the bucket-relative path. */
  storagePath: string;
}

export interface UploadError {
  code: string;
  message: string;
  status: number;
}

interface UploadResponseEnvelope {
  data: UploadResult;
}

interface ErrorResponseEnvelope {
  error: { code: string; message: string };
}

async function postUpload({
  file,
  signal,
}: {
  file: File;
  signal?: AbortSignal;
}): Promise<UploadResult> {
  const body = new FormData();
  body.append('file', file);
  const response = await fetch('/api/uploads/kudos-images', {
    method: 'POST',
    body,
    signal,
  });
  if (response.ok) {
    const env = (await response.json()) as UploadResponseEnvelope;
    return env.data;
  }
  let env: ErrorResponseEnvelope | null = null;
  try {
    env = (await response.json()) as ErrorResponseEnvelope;
  } catch {
    env = null;
  }
  const err: UploadError = {
    code: env?.error?.code ?? 'kudos_create_failed',
    message: env?.error?.message ?? 'Image upload failed.',
    status: response.status,
  };
  throw err;
}

async function deleteUpload({ imageId }: { imageId: string }): Promise<void> {
  // The route is `[id]` and the storage path contains '/' — URL-encode
  // so Next's dynamic-segment parser keeps the whole thing as a single
  // param value.
  const response = await fetch(
    `/api/uploads/kudos-images/${encodeURIComponent(imageId)}`,
    { method: 'DELETE' },
  );
  if (response.status === 204 || response.status === 404) return;
  if (response.ok) return;
  let env: ErrorResponseEnvelope | null = null;
  try {
    env = (await response.json()) as ErrorResponseEnvelope;
  } catch {
    env = null;
  }
  const err: UploadError = {
    code: env?.error?.code ?? 'kudos_create_failed',
    message: env?.error?.message ?? 'Delete failed.',
    status: response.status,
  };
  throw err;
}

export function useUploadKudosImage() {
  return useMutation<UploadResult, UploadError, { file: File; signal?: AbortSignal }>({
    mutationFn: postUpload,
  });
}

export function useDeleteKudosImage() {
  return useMutation<void, UploadError, { imageId: string }>({
    mutationFn: deleteUpload,
  });
}
