import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { uploadKudosImage } from '@/lib/uploads/kudos-images';
import { InvalidPayloadError, toErrorResponse } from '@/lib/kudos/errors';
import { respond } from '@/lib/api/respond';

/**
 * POST /api/uploads/kudos-images
 *
 * Multipart-form upload endpoint for the Viết Kudo modal's F.5
 * `+ Image` button. Accepts a single `file` field; the bytes are
 * validated (MIME / size / magic-byte sniff) and written to the
 * private `kudos-images` Supabase Storage bucket at
 * `<senderId>/<nanoid>.<ext>`. Returns `{ id, storagePath }` — the
 * `id` is the same as `storagePath` and is what the client passes
 * back through the modal's reducer and eventually into the
 * `kudosCreateSchema.imagePaths` array on `POST /api/kudos`.
 *
 * Error envelopes (`toErrorResponse` mapping):
 *   - 400 invalid_payload    — MIME / size / magic-byte rejection
 *                              (also: malformed multipart, missing file)
 *   - 401 unauthorized       — no Supabase session
 *   - 500 kudos_create_failed — storage / DB exception (catch-all)
 */
export async function POST(req: NextRequest) {
  // 1. Auth check.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return respond.error('unauthorized', 'Authentication required.', 401);
  }

  // 2. Multipart parse. The standard Web FormData API works inside
  //    Next.js Route Handlers (Next 13+).
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    const tuple = toErrorResponse(
      new InvalidPayloadError('Request body is not multipart/form-data.'),
    );
    return respond.error(tuple.code, tuple.message, tuple.status);
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    const tuple = toErrorResponse(
      new InvalidPayloadError('Missing `file` field.'),
    );
    return respond.error(tuple.code, tuple.message, tuple.status);
  }

  // 3. Delegate to the service layer. Every thrown error is a tagged
  //    class (InvalidPayloadError for client-fault, anything else
  //    bubbles to the catch-all 500).
  try {
    const result = await uploadKudosImage({ senderId: user.id, file });
    return respond.ok({ data: result }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/uploads/kudos-images] failed', error);
    const tuple = toErrorResponse(error);
    return respond.error(tuple.code, tuple.message, tuple.status);
  }
}
