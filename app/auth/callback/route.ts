import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isAllowedEmail, POST_LOGIN_DEFAULT_PATH } from '@/lib/auth/config';
import { safeNextPath } from '@/lib/auth/redirect';
import { loginCallbackSchema } from '@/lib/validations/auth';

export async function GET(request: NextRequest | Request) {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);

  const parsed = loginCallbackSchema.safeParse(params);
  if (!parsed.success) {
    return loginRedirect(url, 'invalid_oauth');
  }
  const { code, error, next } = parsed.data;

  if (error) {
    return loginRedirect(url, error);
  }

  if (!code) {
    return loginRedirect(url, 'invalid_oauth');
  }

  const supabase = await createClient();

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
    code,
  );
  if (exchangeError) {
    return loginRedirect(url, 'server_error');
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!isAllowedEmail(userData.user?.email)) {
    await supabase.auth.signOut();
    return loginRedirect(url, 'domain_not_allowed');
  }

  // First-sign-in profile provisioning. UPSERT keyed on auth.users.id is
  // idempotent so subsequent sign-ins refresh the cached email + Google
  // metadata without overwriting a manually-set role (the policy guards
  // role mutation regardless, but explicit `onConflict.ignoreDuplicates`
  // on the role column would be even safer if Supabase JS supported it —
  // for now, we exclude `role` from the UPSERT payload).
  if (userData.user) {
    const meta = (userData.user.user_metadata ?? {}) as Record<string, unknown>;
    const fullName =
      typeof meta.full_name === 'string' ? meta.full_name : null;
    const avatarUrl =
      typeof meta.avatar_url === 'string' ? meta.avatar_url : null;

    const { error: profileError } = await supabase.from('profiles').upsert(
      {
        id: userData.user.id,
        email: userData.user.email!,
        full_name: fullName,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    );
    if (profileError) {
      // Don't block sign-in on profile UPSERT failure — log and continue.
      // The Homepage gracefully handles a missing profile row.
      console.error('[auth/callback] profile upsert failed:', profileError);
    }
  }

  const target = next ? safeNextPath(next) : POST_LOGIN_DEFAULT_PATH;
  return NextResponse.redirect(new URL(target, url.origin));
}

function loginRedirect(reqUrl: URL, errorCode: string) {
  const target = new URL('/login', reqUrl.origin);
  target.searchParams.set('error', errorCode);
  return NextResponse.redirect(target);
}
