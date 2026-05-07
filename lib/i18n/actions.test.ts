import { describe, it, expect, vi, beforeEach } from 'vitest';

const cookieSet = vi.fn();
vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ set: cookieSet }),
}));

const revalidatePathMock = vi.fn();
vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

import { setLocaleAction } from './actions';
import { LOCALE_COOKIE_NAME, LOCALE_COOKIE_MAX_AGE } from './config';

beforeEach(() => {
  cookieSet.mockReset();
  revalidatePathMock.mockReset();
});

describe('setLocaleAction', () => {
  it('writes the saa_locale cookie with the expected attributes for "en"', async () => {
    await setLocaleAction('en');
    expect(cookieSet).toHaveBeenCalledTimes(1);
    expect(cookieSet).toHaveBeenCalledWith(
      LOCALE_COOKIE_NAME,
      'en',
      expect.objectContaining({
        maxAge: LOCALE_COOKIE_MAX_AGE,
        sameSite: 'lax',
        path: '/',
      }),
    );
  });

  it('writes the cookie for "vi"', async () => {
    await setLocaleAction('vi');
    expect(cookieSet).toHaveBeenCalledWith(
      LOCALE_COOKIE_NAME,
      'vi',
      expect.objectContaining({ maxAge: LOCALE_COOKIE_MAX_AGE }),
    );
  });

  it('revalidates the layout after writing the cookie', async () => {
    await setLocaleAction('en');
    expect(revalidatePathMock).toHaveBeenCalledWith('/', 'layout');
  });

  it.each([
    ['ja'],
    ['fr'],
    [''],
    ['VN'], // display label, NOT the internal code
    ['en-US'],
    [' en '],
  ])('rejects unsupported code %s without writing the cookie', async (code) => {
    await expect(
      setLocaleAction(code as 'en' | 'vi'),
    ).rejects.toThrow();
    expect(cookieSet).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('rejects non-string input without writing the cookie', async () => {
    await expect(
      setLocaleAction(123 as unknown as 'en' | 'vi'),
    ).rejects.toThrow();
    await expect(
      setLocaleAction(null as unknown as 'en' | 'vi'),
    ).rejects.toThrow();
    expect(cookieSet).not.toHaveBeenCalled();
  });
});
