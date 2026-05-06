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

  const target = next ? safeNextPath(next) : POST_LOGIN_DEFAULT_PATH;
  return NextResponse.redirect(new URL(target, url.origin));
}

function loginRedirect(reqUrl: URL, errorCode: string) {
  const target = new URL('/login', reqUrl.origin);
  target.searchParams.set('error', errorCode);
  return NextResponse.redirect(target);
}
