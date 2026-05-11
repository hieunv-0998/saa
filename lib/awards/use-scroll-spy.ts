'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const PROGRAMMATIC_SCROLL_SUPPRESSION_MS = 1000;

export interface ScrollSpy {
  activeSlug: string;
  scrollTo: (slug: string) => void;
}

export function useScrollSpy(slugs: readonly string[]): ScrollSpy {
  const [activeSlug, setActiveSlug] = useState<string>(slugs[0] ?? '');
  const suppressUntilRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || slugs.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < suppressUntilRef.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSlug(visible.target.id);
      },
      { rootMargin: '-30% 0px -50% 0px', threshold: [0, 0.2, 0.5, 0.8, 1] },
    );

    const elements: Element[] = [];
    for (const slug of slugs) {
      const el = document.getElementById(slug);
      if (el) {
        observer.observe(el);
        elements.push(el);
      }
    }

    return () => {
      for (const el of elements) observer.unobserve(el);
      observer.disconnect();
    };
  }, [slugs]);

  const scrollTo = useCallback((slug: string) => {
    if (!slugs.includes(slug)) return;
    const target = typeof document !== 'undefined' ? document.getElementById(slug) : null;
    if (!target) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

    suppressUntilRef.current = Date.now() + PROGRAMMATIC_SCROLL_SUPPRESSION_MS;
    setActiveSlug(slug);
    target.scrollIntoView({ behavior, block: 'start' });
  }, [slugs]);

  return { activeSlug, scrollTo };
}
