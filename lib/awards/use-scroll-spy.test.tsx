import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useScrollSpy } from './use-scroll-spy';

type IOEntryShape = { target: Element; isIntersecting: boolean; intersectionRatio: number };
type IOCallback = (entries: IOEntryShape[]) => void;

class MockIntersectionObserver {
  static lastInstance: MockIntersectionObserver | undefined;
  callback: IOCallback;
  observed = new Set<Element>();
  options: IntersectionObserverInit | undefined;

  constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = cb as unknown as IOCallback;
    this.options = options;
    MockIntersectionObserver.lastInstance = this;
  }
  observe(el: Element) { this.observed.add(el); }
  unobserve(el: Element) { this.observed.delete(el); }
  disconnect() { this.observed.clear(); }
  takeRecords() { return []; }
  fireIntersection(slug: string, isIntersecting: boolean, intersectionRatio = 1) {
    const target = Array.from(this.observed).find((el) => el.id === slug);
    if (!target) return;
    this.callback([{ target, isIntersecting, intersectionRatio }]);
  }
}

function setMatchMedia(matchesReducedMotion: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('reduce') && matchesReducedMotion,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

const SLUGS = ['alpha', 'beta', 'gamma'];

function setupAnchors(slugs: string[]) {
  for (const slug of slugs) {
    const el = document.createElement('section');
    el.id = slug;
    document.body.appendChild(el);
  }
}

describe('useScrollSpy', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    (window as unknown as { IntersectionObserver: typeof IntersectionObserver }).IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver;
    setMatchMedia(false);
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    MockIntersectionObserver.lastInstance = undefined;
  });

  it('defaults activeSlug to the first slug', () => {
    setupAnchors(SLUGS);
    const { result } = renderHook(() => useScrollSpy(SLUGS));
    expect(result.current.activeSlug).toBe('alpha');
  });

  it('updates activeSlug when a section intersects', () => {
    setupAnchors(SLUGS);
    const { result } = renderHook(() => useScrollSpy(SLUGS));
    act(() => {
      MockIntersectionObserver.lastInstance?.fireIntersection('beta', true);
    });
    expect(result.current.activeSlug).toBe('beta');
  });

  it('scrollTo immediately sets activeSlug and calls scrollIntoView with smooth behavior', () => {
    setupAnchors(SLUGS);
    const { result } = renderHook(() => useScrollSpy(SLUGS));
    const target = document.getElementById('gamma')!;
    const spy = vi.spyOn(target, 'scrollIntoView');
    act(() => result.current.scrollTo('gamma'));
    expect(result.current.activeSlug).toBe('gamma');
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
  });

  it('uses behavior:auto when prefers-reduced-motion is reduce', () => {
    setMatchMedia(true);
    setupAnchors(SLUGS);
    const { result } = renderHook(() => useScrollSpy(SLUGS));
    const target = document.getElementById('beta')!;
    const spy = vi.spyOn(target, 'scrollIntoView');
    act(() => result.current.scrollTo('beta'));
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });

  it('ignores intersection updates while a programmatic scroll is in flight', () => {
    vi.useFakeTimers();
    setupAnchors(SLUGS);
    const { result } = renderHook(() => useScrollSpy(SLUGS));
    act(() => result.current.scrollTo('beta'));
    expect(result.current.activeSlug).toBe('beta');

    // Mid-scroll: an out-of-order intersection event must not flip activeSlug
    act(() => {
      MockIntersectionObserver.lastInstance?.fireIntersection('alpha', true);
    });
    expect(result.current.activeSlug).toBe('beta');

    // After the suppression window clears, intersection updates resume
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => {
      MockIntersectionObserver.lastInstance?.fireIntersection('gamma', true);
    });
    expect(result.current.activeSlug).toBe('gamma');
  });

  it('does nothing when scrollTo receives an unknown slug', () => {
    setupAnchors(SLUGS);
    const { result } = renderHook(() => useScrollSpy(SLUGS));
    act(() => result.current.scrollTo('nope'));
    expect(result.current.activeSlug).toBe('alpha');
  });
});
