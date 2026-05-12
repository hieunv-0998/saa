import { createClient } from '@/lib/supabase/server';
import { deleteKudosImage } from '@/lib/uploads/kudos-images';
import { toErrorResponse } from '@/lib/kudos/errors';
import { respond } from '@/lib/api/respond';

interface RouteContext {
  /**
   * Per Next 16 dynamic params contract — `params` is a Promise that
   * must be awaited inside the handler body. The `id` is the storage
   * path (`<senderId>/<nanoid>.<ext>`) returned by the upload
   * endpoint.
   *
   * Storage paths contain `/` which gets URL-encoded by the client
   * (`encodeURIComponent`) into `%2F`. Next 16 decodes the path
   * segment for us, so by the time we read `params.id` it's the raw
   * `<senderId>/<nanoid>.<ext>` string ready for ownership checks.
   */
  params: Promise<{ id: string }>;
}

/**
 * DELETE /api/uploads/kudos-images/[id]
 *
 * Removes one orphaned upload — invoked when:
 *   1. The user clicks `x` on a thumbnail in the modal (F.2–F.4).
 *   2. The user clicks `Hủy` with completed uploads in flight
 *      (US7 — cancel-without-sending).
 *
 * Idempotent: a 204 from storage is treated as success even when the
 * key already disappeared (e.g. retry after a transient network blip).
 *
 * Defence-in-depth: the path-prefix ownership check happens inside
 * `deleteKudosImage` BEFORE invoking the service-role client.
 *
 * Error envelopes:
 *   - 400 image_unknown      — path prefix doesn't match the viewer
 *   - 401 unauthorized       — no Supabase session
 *   - 500 kudos_create_failed — storage exception (catch-all)
 */
export async function DELETE(_req: Request, context: RouteContext) {
  const { id } = await context.params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return respond.error('unauthorized', 'Authentication required.', 401);
  }

  try {
    await deleteKudosImage({ senderId: user.id, imageId: id });
    // 204 No Content is the canonical "successful delete with no body".
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error(
      '[DELETE /api/uploads/kudos-images/:id] failed',
      error,
    );
    const tuple = toErrorResponse(error);
    return respond.error(tuple.code, tuple.message, tuple.status);
  }
}
