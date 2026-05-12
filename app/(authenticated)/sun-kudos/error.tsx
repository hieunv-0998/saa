'use client';

// Route-level error boundary (Next.js convention). Caught at this level
// rather than letting the global 500 page take over so the user keeps
// the header / footer chrome and a retry button. Per constitution §IV
// we deliberately do NOT render the underlying error message; the
// detail stays in the server logs.

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

interface SunKudosErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SunKudosError({ error, reset }: SunKudosErrorProps) {
  useEffect(() => {
    // Production logs only — never surfaced to the user.
    console.error('[/sun-kudos] route error', error);
  }, [error]);

  return (
    <main
      id="main"
      role="alert"
      className="relative z-10 flex min-h-[60vh] flex-col items-center justify-center gap-6 px-6 py-16 text-center"
    >
      <h1 className="text-2xl font-bold">Something went wrong.</h1>
      <p className="max-w-md text-base text-[var(--color-text-on-dark)]/80">
        We couldn&apos;t load the Sun* Kudos board. Please try again — if the
        problem keeps happening, refresh the page.
      </p>
      <Button onClick={reset} variant="primary">
        Try again
      </Button>
    </main>
  );
}
