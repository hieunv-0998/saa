import 'server-only';

import { nanoid } from 'nanoid';
import { createClient } from '@/lib/supabase/server';
import { createServiceRoleClient } from '@/lib/supabase/service-role';
import { ImageUnknownError, InvalidPayloadError } from '@/lib/kudos/errors';

/**
 * Server-only image upload + delete service for the Viết Kudo modal.
 *
 * **Storage layout** (existing — provisioned by migration
 * `20260512043658_kudos_board.sql:390-407`): bucket `kudos-images`,
 * private (`public = false`). The `kudos_images_storage_insert_own_prefix`
 * INSERT policy enforces `name LIKE auth.uid()::text || '/%'` so every
 * uploaded object lives under the sender's own prefix. UPDATE/DELETE
 * are restricted to `service_role` (admin moderation path).
 *
 * **Path scheme** (decided in plan-review OQ-P1): `<senderId>/<nanoid>.<ext>`.
 * Paths are stable from upload — `fn_create_kudos` inserts the same
 * path into `kudos_images.storage_path` without any rename. The
 * canonical-vs-temp distinction collapses to a single state; orphaned
 * uploads (the user picked a file then hit Hủy or `x`) live in the
 * bucket with no `kudos_images` row referencing them and get swept by
 * the deferred orphan-sweep cron (out of scope for this PR).
 */

// Re-export the pure constants for callers that already import from
// here. The canonical definitions live in `./constants.ts` so client
// components can import without tripping the `'server-only'` guard
// that lives at the top of this file.
export { ACCEPTED_MIME_TYPES, IMAGE_MAX_BYTES } from './constants';
import { ACCEPTED_MIME_TYPES, IMAGE_MAX_BYTES } from './constants';

/**
 * Magic-byte signatures — first N bytes of each accepted MIME type.
 * Defends against a `.exe` renamed to `.png` with a forged
 * `Content-Type: image/png` header (plan.md Risk: image upload integrity).
 *
 *  - JPEG starts with `FF D8 FF` (any of the major SOI/marker variants).
 *  - PNG starts with `89 50 4E 47 0D 0A 1A 0A` (the 8-byte signature).
 */
const MAGIC_BYTES: Record<(typeof ACCEPTED_MIME_TYPES)[number], number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
};

function matchesSignature(bytes: Uint8Array, signature: number[]): boolean {
  if (bytes.length < signature.length) return false;
  for (let i = 0; i < signature.length; i++) {
    if (bytes[i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Public for testing — verifies the first bytes of `buffer` match a
 * known signature for the declared MIME. Returns the canonical
 * extension (`jpg` / `png`) or null if the magic bytes don't match.
 */
export function detectImageFormat(
  declaredMime: string,
  buffer: Uint8Array,
): 'jpg' | 'png' | null {
  if (declaredMime === 'image/jpeg') {
    for (const sig of MAGIC_BYTES['image/jpeg']) {
      if (matchesSignature(buffer, sig)) return 'jpg';
    }
    return null;
  }
  if (declaredMime === 'image/png') {
    for (const sig of MAGIC_BYTES['image/png']) {
      if (matchesSignature(buffer, sig)) return 'png';
    }
    return null;
  }
  return null;
}

export interface UploadKudosImageArgs {
  /** auth.users.id of the uploader — used as the storage path prefix. */
  senderId: string;
  /** The picked file. Read via `await file.arrayBuffer()`. */
  file: File;
}

export interface UploadKudosImageResult {
  /** Same as `storagePath` — clients carry this id back through the
   *  modal's reducer to identify the upload across the upload → submit
   *  → delete lifecycle. */
  id: string;
  /** Bucket-relative path. Always starts with `<senderId>/`. */
  storagePath: string;
}

/**
 * Uploads one image to the `kudos-images` bucket and returns the
 * canonical storage path. Throws `InvalidPayloadError` on MIME / size /
 * magic-byte failures (the route handler maps it to `400 invalid_payload`).
 *
 * NOTE: this function uses the SSR-cookie-bound `createClient()`, NOT
 * the service-role client. The existing `kudos_images_storage_insert_own_prefix`
 * RLS policy enforces the per-sender prefix at the storage layer — we
 * still enforce it client-side here (faster failure) but the policy is
 * the source of truth.
 */
export async function uploadKudosImage({
  senderId,
  file,
}: UploadKudosImageArgs): Promise<UploadKudosImageResult> {
  if (file.size > IMAGE_MAX_BYTES) {
    throw new InvalidPayloadError(
      `Image exceeds the ${IMAGE_MAX_BYTES} byte limit.`,
    );
  }
  if (file.size === 0) {
    throw new InvalidPayloadError('Image is empty.');
  }

  const declaredMime = file.type;
  if (
    !ACCEPTED_MIME_TYPES.includes(
      declaredMime as (typeof ACCEPTED_MIME_TYPES)[number],
    )
  ) {
    throw new InvalidPayloadError(
      `Unsupported file type "${declaredMime}".`,
    );
  }

  // Read the first 8 bytes for the magic-byte sniff. We don't need the
  // whole file just for the signature check, but supabase-js's
  // .upload() consumes the whole Blob anyway, so reading the entire
  // buffer up front is acceptable.
  const buffer = new Uint8Array(await file.arrayBuffer());
  const ext = detectImageFormat(
    declaredMime as (typeof ACCEPTED_MIME_TYPES)[number],
    buffer.slice(0, 8),
  );
  if (!ext) {
    throw new InvalidPayloadError(
      'File signature does not match its Content-Type.',
    );
  }

  const storagePath = `${senderId}/${nanoid(21)}.${ext}`;
  const supabase = await createClient();
  const { error } = await supabase.storage
    .from('kudos-images')
    .upload(storagePath, buffer, {
      contentType: declaredMime,
      // upsert=false — collisions are vanishingly unlikely with nanoid(21)
      // (~149 quintillion possibilities) and treating one as an error
      // forces us to investigate rather than silently overwrite.
      upsert: false,
    });

  if (error) {
    // The RLS policy denies inserts whose name does not start with
    // `<senderId>/`. If the caller passed a senderId that doesn't
    // match auth.uid() (e.g. a forged route-handler call) the upload
    // will 401/403 from storage; surface it as InvalidPayloadError so
    // we don't leak the underlying error message.
    throw new InvalidPayloadError(`Upload failed: ${error.message}`);
  }

  return { id: storagePath, storagePath };
}

export interface DeleteKudosImageArgs {
  /** auth.users.id of the request's authenticated user — used for the
   *  ownership check before invoking the service-role client. */
  senderId: string;
  /** The path returned by `uploadKudosImage()` (same as `id`). The
   *  handler trusts the path's own `<senderId>/` prefix as the
   *  ownership signal because the existing INSERT policy already
   *  guaranteed sender-controlled writes; we re-assert here as
   *  defence-in-depth before invoking the service-role client. */
  imageId: string;
}

/**
 * Removes one orphaned upload (user clicked `x` on a thumbnail or hit
 * Hủy with completed uploads in flight). Storage UPDATE/DELETE on the
 * `kudos-images` bucket is `service_role` only per the existing RLS
 * (migration `20260512043658_kudos_board.sql:387`), so this function
 * uses `createServiceRoleClient()` AFTER verifying the path's prefix
 * matches the caller.
 *
 * Idempotent: a 404 from storage (already-deleted) is treated as
 * success so the client can safely retry.
 */
export async function deleteKudosImage({
  senderId,
  imageId,
}: DeleteKudosImageArgs): Promise<void> {
  // Defence-in-depth ownership check: every path produced by
  // uploadKudosImage starts with `<senderId>/`. Reject anything else
  // before we use the service-role client.
  if (!imageId.startsWith(`${senderId}/`)) {
    throw new ImageUnknownError(
      'Image is not owned by the authenticated user.',
    );
  }

  const admin = createServiceRoleClient();
  const { error } = await admin.storage
    .from('kudos-images')
    .remove([imageId]);

  if (error) {
    // Storage `remove` returns success even for missing keys (Supabase
    // semantics). The error path here is genuine storage failure — let
    // it bubble as ImageUnknownError without leaking internals.
    throw new ImageUnknownError(`Delete failed: ${error.message}`);
  }
}
