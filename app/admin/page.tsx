import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProfileRole } from '@/lib/auth/profile';
import { ROUTES } from '@/lib/routes';

// Admin Dashboard stub — server-side double check on the role gate so a
// non-admin who guesses the URL is bounced. Middleware enforces auth;
// this server component additionally requires role='admin'.
export default async function AdminPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect(`${ROUTES.login}?next=${encodeURIComponent(ROUTES.adminDashboard)}`);
  }

  const role = await getProfileRole(data.user.id);
  if (role !== 'admin') {
    redirect(ROUTES.home);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-bg)] px-6 py-24">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-bold text-[var(--color-primary)]">
          Admin Dashboard
        </h1>
        <p className="text-base/7 text-[var(--color-text-on-dark)]">
          Coming soon. Admin tooling will live here.
        </p>
      </div>
    </main>
  );
}
