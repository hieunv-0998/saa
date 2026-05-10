import Image from 'next/image';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter, HOMEPAGE_FOOTER_NAV } from '@/components/layout/site-footer';
import { FloatingWidget } from '@/components/layout/floating-widget';
import { Hero } from './_components/hero';
import { RootFurtherIntro } from './_components/root-further-intro';
import { AwardsHeader } from './_components/awards-header';
import { AwardsGrid } from './_components/awards-grid';
import { KudosPromo } from './_components/kudos-promo';

// Homepage SAA (Figma frame 2167:9026)
// Layered composition (back → front):
//   1. mms_3.5_Keyvisual    keyvisual hero image (1512×1392, full-bleed top)
//   2. Cover gradient       gradient-cover-homepage (1512×1480 top-down fade)
//   3. Header (z-30, position:relative inside flex column shell)
//   4. Bìa main content     hero → US2/US6/US7 land later
//   5. Footer (z-10)
//
// MVP US1 scope: hero (countdown + event info + CTAs) + minimal header
// (no auth-only items) + footer with nav. Awards grid (US2), Kudos promo
// (US6), and floating widget (US7) are out of scope for this slice.
export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* Background layer — keyvisual + gradient cover, behind everything */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1392px] overflow-hidden"
      >
        <Image
          src="/assets/homepage/images/keyvisual-homepage.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        <div
          className="absolute inset-x-0 top-0 h-[1480px]"
          style={{ background: 'var(--gradient-cover-homepage)' }}
        />
      </div>

      <SiteHeader />

      {/* Bìa — main content wrapper. 96px vertical padding, 144px gutter at desktop. */}
      <main
        className="
          relative z-10 flex flex-1 flex-col items-center
          gap-16 px-6 py-16 sm:gap-24 sm:px-12 sm:py-24
          lg:gap-30 lg:px-36
        "
      >
        <Hero />
        <RootFurtherIntro />
        <section className="flex w-full max-w-[1224px] flex-col gap-12 lg:gap-20">
          <AwardsHeader />
          <AwardsGrid />
        </section>
        <KudosPromo />
      </main>

      <SiteFooter nav={HOMEPAGE_FOOTER_NAV} />
      <FloatingWidget />
    </div>
  );
}
