import 'server-only';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * **⚠️ SECURITY**: this client bypasses every RLS policy. Every caller
 * MUST verify auth + ownership BEFORE invoking it. The only intended
 * callers right now are surfaces that need a write operation forbidden
 * by RLS to the `authenticated` role — primarily the
 * `DELETE /api/uploads/kudos-images/:id` route handler, which removes
 * objects from the `kudos-images` bucket (bucket's UPDATE/DELETE policy
 * is `service_role` only per migration `20260512043658_kudos_board.sql:387`).
 *
 * Usage pattern (per plan.md T020 + tasks.md T012):
 *
 *   const supabase = await createClient();
 *   const { data: { user } } = await supabase.auth.getUser();
 *   if (!user) return respond.error('unauthorized', '...', 401);
 *
 *   // ASSERT ownership BEFORE touching the service-role client:
 *   const row = await assertImageBelongsToViewer(supabase, imageId, user.id);
 *
 *   // Only now may we use the service-role client.
 *   const admin = createServiceRoleClient();
 *   await admin.storage.from('kudos-images').remove([row.storage_path]);
 *
 * Never use this client for read operations that could be served by
 * the SSR client — it's wasteful (every read bypasses RLS, defeating
 * the security model) and risky (a single typo can leak data across
 * users).
 *
 * `SUPABASE_SERVICE_ROLE_KEY` is loaded from process env without the
 * `NEXT_PUBLIC_` prefix per constitution §II — the key MUST NEVER ship
 * to the client bundle. The `'server-only'` import at the top of this
 * file is the build-time guard against accidentally importing this
 * module from a Client Component.
 */
export function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL is not set; cannot create service-role client.',
    );
  }
  if (!serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not set; cannot create service-role client.',
    );
  }
  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      // No session persistence — service-role calls are one-shot from
      // route handlers; they never resume an existing user session.
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
