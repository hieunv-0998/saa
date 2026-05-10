import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ROUTES } from '@/lib/routes';

// Profile route stub — middleware enforces auth; this server-side check
// is a defense-in-depth guard against middleware misconfiguration.
// Real profile UX is owned by a future feature; for now we land
// authenticated users on a "Coming soon" placeholder.
export default async function ProfilePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect(`${ROUTES.login}?next=${encodeURIComponent(ROUTES.profile)}`);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-bg)] px-6 py-24">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-bold text-[var(--color-primary)]">
          Profile
        </h1>
        <p className="text-base/7 text-[var(--color-text-on-dark)]">
          Coming soon. Your profile page will live here.
        </p>
      </div>
    </main>
  );
}
