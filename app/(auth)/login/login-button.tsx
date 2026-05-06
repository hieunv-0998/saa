'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import { safeNextPath } from '@/lib/auth/redirect';
import { SITE_URL } from '@/lib/auth/config';
import {
  normalizeErrorCode,
  type LoginErrorCode,
} from '@/lib/validations/auth';

const OAUTH_TIMEOUT_MS = 30_000;

type Status = 'idle' | 'loading' | 'error';

export function LoginButton() {
  const t = useTranslations('login');
  const tErr = useTranslations('errors');
  const searchParams = useSearchParams();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [status, setStatus] = useState<Status>('idle');
  const [transientError, setTransientError] = useState<LoginErrorCode | null>(
    null,
  );

  const errorCode =
    transientError ?? normalizeErrorCode(searchParams.get('error'));

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  async function handleClick() {
    if (status === 'loading') return; // FR-014 rapid-click guard
    setStatus('loading');
    setTransientError(null);

    timeoutRef.current = setTimeout(() => {
      setStatus('error');
      setTransientError('unknown_error');
    }, OAUTH_TIMEOUT_MS);

    try {
      const supabase = createClient();
      const next = safeNextPath(searchParams.get('next'));
      const redirectTo = `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            hd: 'sun-asterisk.com',
            prompt: 'select_account',
          },
        },
      });

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      if (error || !data?.url) {
        // Treat as silent cancellation; real failures arrive via ?error=*.
        setStatus('idle');
        return;
      }

      window.location.assign(data.url);
    } catch {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      setStatus('error');
      setTransientError('network_error');
    }
  }

  const isLoading = status === 'loading';
  const errorMessage =
    errorCode && errorCode !== 'access_denied' ? tErr(errorCode) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        disabled={isLoading}
        aria-busy={isLoading}
        className="
          inline-flex h-[60px] w-[305px] max-w-full items-center
          justify-start gap-2 whitespace-nowrap
          rounded-lg px-6 py-4
          bg-[var(--color-primary)] text-[var(--color-primary-fg)]
          font-bold text-[22px] leading-7
          transition-shadow transition-colors duration-150 ease-in-out
          hover:bg-[var(--color-primary-hover)]
          hover:shadow-[var(--shadow-button-hover)]
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[var(--color-primary)]
          disabled:cursor-not-allowed disabled:opacity-60
          cursor-pointer
        "
      >
        <span>{t('button.label')}</span>
        {isLoading ? (
          <Spinner />
        ) : (
          <Image
            src="/assets/login/logos/google-icon.svg"
            alt=""
            width={24}
            height={24}
            priority
          />
        )}
      </button>

      {errorMessage ? (
        <p
          role="alert"
          aria-live="polite"
          className="text-[var(--color-error)] text-sm font-medium"
        >
          {errorMessage}
        </p>
      ) : null}
    </>
  );
}

function Spinner() {
  return (
    <span
      role="status"
      aria-label="Loading"
      className="
        inline-block h-6 w-6 rounded-full
        border-2 border-[var(--color-primary-fg)] border-t-transparent
        animate-spin
      "
    />
  );
}
