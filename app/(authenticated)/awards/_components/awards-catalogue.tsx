'use client';

import { useCallback, useEffect } from 'react';
import { AWARDS } from '@/lib/content/awards';
import { useScrollSpy } from '@/lib/awards/use-scroll-spy';
import { KNOWN_AWARD_SLUGS, isKnownSlug } from '@/lib/awards/slug-whitelist';
import { AwardsMenuRail } from './awards-menu-rail';
import { AwardInfoBlock } from './award-info-block';

// AwardsCatalogue (Figma node 313:8458 "B_Hệ thống giải thưởng")
// - Two-column layout: sticky left menu rail + scrolling right column with 6 AwardInfoBlocks
// - Owns scroll-spy state, hash sync, programmatic smooth-scroll (with reduced-motion respected)
// - On mount: parse location.hash; if known, scroll to it; else clear silently (FR-010)

export function AwardsCatalogue() {
  const { activeSlug, scrollTo } = useScrollSpy(KNOWN_AWARD_SLUGS);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash.replace(/^#/, '');
    if (hash && isKnownSlug(hash)) {
      // Defer one tick so anchor sections are mounted.
      requestAnimationFrame(() => scrollTo(hash));
    } else if (hash) {
      // Unknown hash: clear silently without scrolling.
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = useCallback(
    (slug: string) => {
      if (!isKnownSlug(slug)) return;
      scrollTo(slug);
      if (typeof window !== 'undefined') {
        history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#${slug}`,
        );
      }
    },
    [scrollTo],
  );

  const sorted = [...AWARDS].sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <div
      className="
        flex w-full max-w-[1152px] flex-col gap-12
        lg:flex-row lg:items-start lg:gap-20
      "
    >
      <AwardsMenuRail activeSlug={activeSlug} onSelect={handleSelect} />
      <div className="flex w-full flex-col gap-20">
        {sorted.map((award, index) => (
          <AwardInfoBlock
            key={award.id}
            award={award}
            priority={index === 0}
          />
        ))}
      </div>
    </div>
  );
}
