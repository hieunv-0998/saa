import Image from 'next/image';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { POST_LOGIN_DEFAULT_PATH } from '@/lib/auth/config';
import { LoginHeader } from './login-header';
import { LoginHero } from './login-hero';
import { LoginFooter } from './login-footer';

// Login page (Figma frame 662:14387)
// Layered composition (back → front):
//   1. mms_C_Keyvisual    background image (full-bleed, cropped/cover)
//   2. Rectangle 57       horizontal gradient (dark left fade)
//   3. Cover              vertical bottom gradient (dark bottom fade)
//   4. Header / Hero / Footer (foreground content, all z-10)
export default async function LoginPage() {
  // Defensive auth check — middleware also handles this. If Supabase is
  // unreachable (placeholder env in dev), treat as unauthenticated so the
  // public Login UI still renders.
  let authedUser: { id: string } | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    authedUser = data.user;
  } catch {
    // Supabase unreachable; render public UI.
  }
  if (authedUser) {
    redirect(POST_LOGIN_DEFAULT_PATH);
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden">
        <Image
          src="/assets/login/images/key-visual.png"
          alt=""
          fill
          priority
          className="object-cover object-[top_left]"
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{ background: 'var(--gradient-cover-horizontal)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'var(--gradient-cover-vertical-bottom)' }}
        />
      </div>

      <LoginHeader />
      <LoginHero />
      <LoginFooter />
    </div>
  );
}
