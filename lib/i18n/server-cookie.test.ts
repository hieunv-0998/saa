import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));

const cookieStoreGet = vi.fn();
vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ get: cookieStoreGet }),
}));

import { getLocaleFromCookie } from './server-cookie';

describe('getLocaleFromCookie', () => {
  beforeEach(() => cookieStoreGet.mockReset());

  it('returns "vi" when the cookie is missing', async () => {
    cookieStoreGet.mockReturnValue(undefined);
    await expect(getLocaleFromCookie()).resolves.toBe('vi');
  });

  it('returns "en" when the cookie is set to "en"', async () => {
    cookieStoreGet.mockReturnValue({ value: 'en' });
    await expect(getLocaleFromCookie()).resolves.toBe('en');
  });

  it('falls back to "vi" for unsupported values', async () => {
    cookieStoreGet.mockReturnValue({ value: 'ja' });
    await expect(getLocaleFromCookie()).resolves.toBe('vi');
  });

  it('falls back to "vi" for empty string', async () => {
    cookieStoreGet.mockReturnValue({ value: '' });
    await expect(getLocaleFromCookie()).resolves.toBe('vi');
  });
});
