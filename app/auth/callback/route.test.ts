import { describe, it, expect, vi, beforeEach } from 'vitest';

const exchangeMock = vi.fn();
const signOutMock = vi.fn();
const getUserMock = vi.fn();
const upsertMock = vi.fn();

const profileTableBuilder = {
  upsert: (...args: unknown[]) => upsertMock(...args),
};

vi.mock('@/lib/supabase/server', () => ({
  createClient: () =>
    Promise.resolve({
      auth: {
        exchangeCodeForSession: exchangeMock,
        signOut: signOutMock,
        getUser: getUserMock,
      },
      // The route handler also UPSERTs into `profiles` on first sign-in.
      from: (table: string) =>
        table === 'profiles' ? profileTableBuilder : profileTableBuilder,
    }),
}));

import { GET } from './route';

const makeRequest = (url: string): Request => new Request(url);

beforeEach(() => {
  exchangeMock.mockReset();
  signOutMock.mockReset();
  getUserMock.mockReset();
  upsertMock.mockReset();
  upsertMock.mockResolvedValue({ error: null });
});

describe('GET /auth/callback', () => {
  it('redirects to next on success with allowed email', async () => {
    exchangeMock.mockResolvedValue({ error: null });
    getUserMock.mockResolvedValue({
      data: { user: { id: 'u1', email: 'jane@sun-asterisk.com' } },
      error: null,
    });
    const res = await GET(
      makeRequest(
        'http://localhost:3000/auth/callback?code=abc&next=/dashboard',
      ),
    );
    expect(new URL(res.headers.get('location')!).pathname).toBe('/dashboard');
  });

  it('falls back to / when ?next= is unsafe', async () => {
    exchangeMock.mockResolvedValue({ error: null });
    getUserMock.mockResolvedValue({
      data: { user: { id: 'u1', email: 'jane@sun-asterisk.com' } },
      error: null,
    });
    const res = await GET(
      makeRequest(
        'http://localhost:3000/auth/callback?code=abc&next=https://evil.example',
      ),
    );
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });

  it('redirects to /login?error=invalid_oauth when ?code is missing', async () => {
    const res = await GET(
      makeRequest('http://localhost:3000/auth/callback'),
    );
    const url = new URL(res.headers.get('location')!);
    expect(url.pathname).toBe('/login');
    expect(url.searchParams.get('error')).toBe('invalid_oauth');
  });

  it('forwards ?error=access_denied silently to /login', async () => {
    const res = await GET(
      makeRequest(
        'http://localhost:3000/auth/callback?error=access_denied&error_description=cancel',
      ),
    );
    const url = new URL(res.headers.get('location')!);
    expect(url.searchParams.get('error')).toBe('access_denied');
  });

  it('redirects to /login?error=server_error when exchange fails', async () => {
    exchangeMock.mockResolvedValue({ error: { message: 'boom' } });
    const res = await GET(
      makeRequest('http://localhost:3000/auth/callback?code=abc'),
    );
    const url = new URL(res.headers.get('location')!);
    expect(url.searchParams.get('error')).toBe('server_error');
  });

  it('signs out and redirects with domain_not_allowed for disallowed email', async () => {
    exchangeMock.mockResolvedValue({ error: null });
    getUserMock.mockResolvedValue({
      data: { user: { id: 'u1', email: 'attacker@gmail.com' } },
      error: null,
    });
    const res = await GET(
      makeRequest('http://localhost:3000/auth/callback?code=abc'),
    );
    expect(signOutMock).toHaveBeenCalled();
    const url = new URL(res.headers.get('location')!);
    expect(url.searchParams.get('error')).toBe('domain_not_allowed');
  });

  it.each([
    ['https://evil.example'],
    ['//evil.example/foo'],
    ['\\\\evil'],
    ['javascript:alert(1)'],
    ['data:text/html,foo'],
  ])('rejects open-redirect ?next= payload %s', async (payload) => {
    exchangeMock.mockResolvedValue({ error: null });
    getUserMock.mockResolvedValue({
      data: { user: { id: 'u1', email: 'jane@sun-asterisk.com' } },
      error: null,
    });
    const url = new URL('http://localhost:3000/auth/callback');
    url.searchParams.set('code', 'abc');
    url.searchParams.set('next', payload);
    const res = await GET(makeRequest(url.toString()));
    expect(new URL(res.headers.get('location')!).pathname).toBe('/');
  });
});
