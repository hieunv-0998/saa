import { describe, it, expect, vi, beforeEach } from 'vitest';

const signOutMock = vi.fn();
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { signOut: signOutMock },
  })),
}));

const revalidatePathMock = vi.fn();
vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

// next/navigation's redirect() throws to halt rendering; mimic that
// behaviour so signOutAction's control flow short-circuits the same way
// it would in a real Server Action invocation.
const redirectMock = vi.fn((url: string) => {
  void url;
  throw new Error('NEXT_REDIRECT');
});
vi.mock('next/navigation', () => ({
  redirect: (url: string) => redirectMock(url),
}));

import { signOutAction } from './actions';

beforeEach(() => {
  signOutMock.mockReset();
  signOutMock.mockResolvedValue({ error: null });
  revalidatePathMock.mockReset();
  redirectMock.mockClear();
});

describe('signOutAction', () => {
  it('calls supabase.auth.signOut, revalidates "/" layout, and redirects to /login', async () => {
    await expect(signOutAction()).rejects.toThrow('NEXT_REDIRECT');

    expect(signOutMock).toHaveBeenCalledOnce();
    expect(revalidatePathMock).toHaveBeenCalledWith('/', 'layout');
    expect(redirectMock).toHaveBeenCalledWith('/login');
  });

  it('still redirects when supabase signOut returns an error', async () => {
    signOutMock.mockResolvedValue({ error: { message: 'boom' } });

    await expect(signOutAction()).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledWith('/login');
  });

  it('still redirects when supabase signOut throws', async () => {
    signOutMock.mockRejectedValue(new Error('network down'));

    await expect(signOutAction()).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledWith('/login');
  });
});
