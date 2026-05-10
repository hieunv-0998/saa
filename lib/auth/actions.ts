'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// Sign-out Server Action (Homepage US5).
// 1. Tells Supabase to invalidate the session + clear the cookies.
// 2. Revalidates the homepage so the post-redirect HTML reflects the new
//    auth state on the very next request.
// 3. Redirects to /login per Q9.
//
// Errors: a Supabase signOut failure should not block the redirect — the
// next request through middleware will still see a stale session and
// either way the safest UX is to bounce the user to /login. We log the
// error server-side and continue.
export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('[signOutAction] supabase.auth.signOut failed:', error);
    }
  } catch (err) {
    console.error('[signOutAction] threw:', err);
  }

  revalidatePath('/', 'layout');
  redirect('/login');
}
