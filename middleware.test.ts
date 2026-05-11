import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse, type NextRequest } from 'next/server';

const updateSessionMock = vi.fn();

vi.mock('@/lib/supabase/middleware', () => ({
  updateSession: (...args: unknown[]) => updateSessionMock(...args),
}));

import { middleware } from './middleware';

function makeRequest(pathname: string, search = ''): NextRequest {
  const url = new URL(`http://localhost:3000${pathname}${search}`);
  return {
    nextUrl: url,
    url: url.toString(),
    cookies: { getAll: () => [] },
  } as unknown as NextRequest;
}

beforeEach(() => {
  updateSessionMock.mockReset();
  updateSessionMock.mockImplementation(async (req: NextRequest) => ({
    response: NextResponse.next({ request: req }),
    user: null,
  }));
});

describe('middleware route guard', () => {
  describe('public routes', () => {
    it.each(['/login', '/auth/callback', '/coming-soon'])(
      '%s passes through for unauthenticated users',
      async (path) => {
        const res = await middleware(makeRequest(path));
        expect(res.headers.get('location')).toBeNull();
      },
    );

    it('lets authenticated users hit /auth/callback', async () => {
      updateSessionMock.mockResolvedValueOnce({
        response: NextResponse.next(),
        user: { id: 'u1', email: 'someone@sun-asterisk.com' },
      });
      const res = await middleware(makeRequest('/auth/callback', '?code=abc'));
      expect(res.headers.get('location')).toBeNull();
    });
  });

  describe('protected routes — unauthenticated → /login', () => {
    it('redirects with the original path preserved as ?next=', async () => {
      const res = await middleware(makeRequest('/dashboard'));
      const url = new URL(res.headers.get('location')!);
      expect(url.pathname).toBe('/login');
      expect(url.searchParams.get('next')).toBe('/dashboard');
    });

    it('preserves nested paths', async () => {
      const res = await middleware(makeRequest('/dashboard/foo/bar'));
      const url = new URL(res.headers.get('location')!);
      expect(url.searchParams.get('next')).toBe('/dashboard/foo/bar');
    });

    it('protects /awards (Awards Information page) for unauthenticated users', async () => {
      const res = await middleware(makeRequest('/awards'));
      const url = new URL(res.headers.get('location')!);
      expect(url.pathname).toBe('/login');
      expect(url.searchParams.get('next')).toBe('/awards');
    });
  });

  describe('protected routes — authenticated → pass through', () => {
    it('does not redirect when a session is present', async () => {
      updateSessionMock.mockResolvedValueOnce({
        response: NextResponse.next(),
        user: { id: 'u1', email: 'someone@sun-asterisk.com' },
      });
      const res = await middleware(makeRequest('/dashboard'));
      expect(res.headers.get('location')).toBeNull();
    });
  });

  describe('authenticated users on /login (US2)', () => {
    it('redirects to default post-login when no ?next=', async () => {
      updateSessionMock.mockResolvedValueOnce({
        response: NextResponse.next(),
        user: { id: 'u1', email: 'someone@sun-asterisk.com' },
      });
      const res = await middleware(makeRequest('/login'));
      const url = new URL(res.headers.get('location')!);
      expect(url.pathname).toBe('/');
    });

    it('honors a safe ?next=', async () => {
      updateSessionMock.mockResolvedValueOnce({
        response: NextResponse.next(),
        user: { id: 'u1', email: 'someone@sun-asterisk.com' },
      });
      const res = await middleware(makeRequest('/login', '?next=/dashboard'));
      const url = new URL(res.headers.get('location')!);
      expect(url.pathname).toBe('/dashboard');
    });

    it('rejects open-redirect ?next= and falls back to default', async () => {
      updateSessionMock.mockResolvedValueOnce({
        response: NextResponse.next(),
        user: { id: 'u1', email: 'someone@sun-asterisk.com' },
      });
      const res = await middleware(
        makeRequest('/login', '?next=https://evil.example'),
      );
      const url = new URL(res.headers.get('location')!);
      expect(url.pathname).toBe('/');
    });
  });
});
