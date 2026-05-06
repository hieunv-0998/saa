import Image from 'next/image';
import { LoginHeader } from './login-header';
import { LoginHero } from './login-hero';
import { LoginFooter } from './login-footer';

// Login page (Figma frame 662:14387)
// Layered composition (back → front):
//   1. mms_C_Keyvisual    background image (full-bleed, cropped/cover)
//   2. Rectangle 57       horizontal gradient (dark left fade)
//   3. Cover              vertical bottom gradient (dark bottom fade)
//   4. Header / Hero / Footer (foreground content, all z-10)
//
// The wrapper has NO background color — body's bg from globals.css
// provides the solid dark fallback BEHIND the absolute background layer.
export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Background layers (default z-0, behind content) */}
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
