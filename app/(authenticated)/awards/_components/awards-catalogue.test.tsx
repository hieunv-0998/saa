import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { AwardsCatalogue } from './awards-catalogue';

type IOCallback = (entries: { target: Element; isIntersecting: boolean; intersectionRatio: number }[]) => void;

class MockIntersectionObserver {
  static lastInstance: MockIntersectionObserver | undefined;
  callback: IOCallback;
  observed = new Set<Element>();
  constructor(cb: IntersectionObserverCallback) {
    this.callback = cb as unknown as IOCallback;
    MockIntersectionObserver.lastInstance = this;
  }
  observe(el: Element) { this.observed.add(el); }
  unobserve(el: Element) { this.observed.delete(el); }
  disconnect() { this.observed.clear(); }
  takeRecords() { return []; }
  fireIntersection(id: string, intersectionRatio = 1) {
    const target = Array.from(this.observed).find((el) => el.id === id);
    if (!target) return;
    this.callback([{ target, isIntersecting: true, intersectionRatio }]);
  }
}

function renderCatalogue() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AwardsCatalogue />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  (window as unknown as { IntersectionObserver: typeof IntersectionObserver }).IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
  Element.prototype.scrollIntoView = vi.fn();
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  cleanup();
  MockIntersectionObserver.lastInstance = undefined;
});

describe('AwardsCatalogue', () => {
  it('renders the menu rail + 6 award info blocks', () => {
    renderCatalogue();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6);
    // Menu rail also renders 6 links (1 per award)
    expect(screen.getAllByRole('link')).toHaveLength(6);
  });

  it('renders all 6 awards in displayOrder', () => {
    renderCatalogue();
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.id);
    expect(headings).toEqual([
      'top-talent',
      'top-project',
      'top-project-leader',
      'best-manager',
      'signature-creator-2025',
      'mvp',
    ]);
  });

  it('clears an unknown hash silently on mount and keeps Top Talent active', async () => {
    window.history.replaceState(null, '', '/awards#nonexistent-slug');
    renderCatalogue();
    await act(async () => {
      // allow requestAnimationFrame inside the catalogue's mount effect
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(window.location.hash).toBe('');
    // Top Talent (first slug) stays the default active item — no error thrown
    const railLinks = screen.getAllByRole('link');
    const active = railLinks.find((l) => l.getAttribute('aria-current') === 'true');
    expect(active?.getAttribute('href')).toBe('#top-talent');
  });

  it('updates URL hash via history.replaceState when a menu item is clicked', () => {
    const { container } = renderCatalogue();
    const bestMgr = container.querySelector('a[href="#best-manager"]') as HTMLAnchorElement;
    expect(bestMgr).not.toBeNull();
    act(() => { bestMgr.click(); });
    expect(window.location.hash).toBe('#best-manager');
  });

  it('updates activeSlug when IntersectionObserver reports a new section', async () => {
    renderCatalogue();
    await act(async () => {
      // Wait for the effect that registers observe()
      await new Promise((r) => setTimeout(r, 0));
    });
    act(() => {
      MockIntersectionObserver.lastInstance?.fireIntersection('mvp');
    });
    const railLinks = screen.getAllByRole('link');
    const active = railLinks.find((l) => l.getAttribute('aria-current') === 'true');
    expect(active?.getAttribute('href')).toBe('#mvp');
  });
});
