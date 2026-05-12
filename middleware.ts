import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { safeNextPath } from '@/lib/auth/redirect';
import { POST_LOGIN_DEFAULT_PATH } from '@/lib/auth/config';

const PUBLIC_PATHS = new Set(['/', '/login', '/auth/callback', '/coming-soon']);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (pathname.startsWith('/_next/')) return true;
  if (pathname.startsWith('/assets/')) return true;
  if (pathname === '/favicon.ico') return true;
  // Dev-only preview routes (e.g. /dev/viet-kudo for /momorph.implement-ui
  // visual comparison). Allowed in development only — production builds
  // never serve `/dev/*` so this branch is a no-op there.
  if (
    process.env.NODE_ENV !== 'production' &&
    pathname.startsWith('/dev/')
  ) {
    return true;
  }
  // Let API route handlers decide their own auth response (JSON 401 vs
  // 200) instead of bouncing to /login with a HTML redirect, which is
  // wrong for fetch() callers.
  if (pathname.startsWith('/api/')) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname, searchParams } = request.nextUrl;

  // Authenticated user on /login → push to post-login destination (US2).
  if (user && pathname === '/login') {
    const nextParam = searchParams.get('next');
    const target = nextParam
      ? safeNextPath(nextParam)
      : POST_LOGIN_DEFAULT_PATH;
    return NextResponse.redirect(new URL(target, request.url));
  }

  if (isPublicPath(pathname)) return response;
  if (user) return response;

  return NextResponse.redirect(
    new URL(`/login?next=${encodeURIComponent(pathname)}`, request.url),
  );
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
