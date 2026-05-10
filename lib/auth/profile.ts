import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type ProfileRole = 'regular' | 'admin';

// Server-side helper used by app/page.tsx to compute the role-gated UI
// state passed down to <SiteHeader>. Tolerant of missing rows / table /
// transient errors — falls back to 'regular' so the rest of the page
// renders without bell + admin entry, never throws.
//
// The auth callback handler is responsible for INSERTing a row on first
// sign-in; until that lands, signed-in users with no profile row see the
// regular menu (no Admin Dashboard) and `is_admin()` returns false.
export async function getProfileRole(userId: string): Promise<ProfileRole> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return 'regular';
    return data.role === 'admin' ? 'admin' : 'regular';
  } catch (err) {
    console.error('[getProfileRole] threw:', err);
    return 'regular';
  }
}
