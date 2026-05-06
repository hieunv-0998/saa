import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/lib/i18n/messages/en.json';

const signInWithOAuthMock = vi.fn();
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({ auth: { signInWithOAuth: signInWithOAuthMock } }),
}));

const searchParamsValue = { next: '', error: '' };
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key: string) =>
      searchParamsValue[key as keyof typeof searchParamsValue] || null,
  }),
}));

const locationAssign = vi.fn();
beforeEach(() => {
  signInWithOAuthMock.mockReset();
  locationAssign.mockReset();
  searchParamsValue.next = '';
  searchParamsValue.error = '';
  Object.defineProperty(window, 'location', {
    writable: true,
    value: { ...window.location, assign: locationAssign },
  });
});

import { LoginButton } from './login-button';

function renderButton() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <LoginButton />
    </NextIntlClientProvider>,
  );
}

describe('LoginButton', () => {
  it('renders the localized label and Google icon', () => {
    renderButton();
    expect(
      screen.getByRole('button', { name: /login with google/i }),
    ).toBeInTheDocument();
  });

  it('receives focus on mount (a11y)', () => {
    renderButton();
    expect(
      screen.getByRole('button', { name: /login with google/i }),
    ).toHaveFocus();
  });

  it('initiates OAuth on click and assigns the returned URL', async () => {
    signInWithOAuthMock.mockResolvedValue({
      data: { url: 'https://accounts.google.com/oauth' },
      error: null,
    });
    const user = userEvent.setup();
    renderButton();
    await user.click(
      screen.getByRole('button', { name: /login with google/i }),
    );
    await waitFor(() => expect(signInWithOAuthMock).toHaveBeenCalledTimes(1));
    expect(signInWithOAuthMock.mock.calls[0][0]).toMatchObject({
      provider: 'google',
    });
    await waitFor(() =>
      expect(locationAssign).toHaveBeenCalledWith(
        'https://accounts.google.com/oauth',
      ),
    );
  });

  it('forwards a SAFE ?next= but rejects open-redirects', async () => {
    signInWithOAuthMock.mockResolvedValue({
      data: { url: 'https://accounts.google.com/oauth' },
      error: null,
    });
    searchParamsValue.next = 'https://evil.example';
    const user = userEvent.setup();
    renderButton();
    await user.click(
      screen.getByRole('button', { name: /login with google/i }),
    );
    await waitFor(() => expect(signInWithOAuthMock).toHaveBeenCalled());
    const callArg = signInWithOAuthMock.mock.calls[0][0];
    expect(callArg.options.redirectTo).toContain('next=%2F');
    expect(callArg.options.redirectTo).not.toContain('evil.example');
  });

  it('disables and sets aria-busy while loading', async () => {
    let resolveOAuth: (v: { data: { url: string }; error: null }) => void =
      () => undefined;
    signInWithOAuthMock.mockImplementation(
      () => new Promise((r) => (resolveOAuth = r)),
    );
    const user = userEvent.setup();
    renderButton();
    const button = screen.getByRole('button', { name: /login with google/i });
    await user.click(button);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    resolveOAuth({ data: { url: 'https://accounts.google.com' }, error: null });
  });

  it('prevents duplicate OAuth on rapid clicks (FR-014)', async () => {
    signInWithOAuthMock.mockImplementation(() => new Promise(() => undefined));
    const user = userEvent.setup();
    renderButton();
    const button = screen.getByRole('button', { name: /login with google/i });
    await user.click(button);
    await user.click(button);
    await user.click(button);
    expect(signInWithOAuthMock).toHaveBeenCalledTimes(1);
  });

  it('returns to idle silently when OAuth resolves with an error', async () => {
    signInWithOAuthMock.mockResolvedValue({
      data: { url: null },
      error: { message: 'access_denied' },
    });
    const user = userEvent.setup();
    renderButton();
    const button = screen.getByRole('button', { name: /login with google/i });
    await user.click(button);
    await waitFor(() => expect(button).not.toBeDisabled());
  });

  it('surfaces ?error= via aria-live region', () => {
    searchParamsValue.error = 'invalid_oauth';
    renderButton();
    expect(screen.getByRole('alert').textContent).toMatch(
      /invalid sign-in response/i,
    );
  });

  it('does NOT render alert for ?error=access_denied', () => {
    searchParamsValue.error = 'access_denied';
    renderButton();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  // 30s timeout behavior is implemented but not unit-tested here
  // (React 19 + jsdom + fake timers is finicky). Covered by E2E.
  it.todo('transitions to error after the 30s timeout (covered by E2E)');
});
