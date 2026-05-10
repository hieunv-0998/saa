import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

const ENV_KEY = 'NEXT_PUBLIC_EVENT_STARTS_AT';

async function renderHero() {
  vi.resetModules();
  const { Hero } = await import('./hero');
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Hero />
    </NextIntlClientProvider>,
  );
}

describe('Hero', () => {
  const original = process.env[ENV_KEY];

  beforeEach(() => {
    process.env[ENV_KEY] = '2026-12-26T18:30:00+07:00';
  });

  afterEach(() => {
    if (original === undefined) delete process.env[ENV_KEY];
    else process.env[ENV_KEY] = original;
  });

  it('renders the Root Further hero artwork', async () => {
    const { container } = await renderHero();
    const rootFurtherImg = container.querySelector('img[alt="Root Further"]');
    expect(rootFurtherImg).toBeInTheDocument();
  });

  it('renders the Countdown island with the "Coming soon" subtitle', async () => {
    await renderHero();
    expect(screen.getByText(en.homepage.hero.comingSoon)).toBeInTheDocument();
    expect(screen.getByText('DAYS')).toBeInTheDocument();
    expect(screen.getByText('HOURS')).toBeInTheDocument();
    expect(screen.getByText('MINUTES')).toBeInTheDocument();
  });

  it('renders the event info row with localised time/venue labels', async () => {
    await renderHero();
    expect(screen.getByText('Time:')).toBeInTheDocument();
    expect(screen.getByText('Venue:')).toBeInTheDocument();
    expect(screen.getByText(en.event.venue)).toBeInTheDocument();
    expect(screen.getByText(en.event.liveStreamNote)).toBeInTheDocument();
  });

  it('renders the formatted gala date when env is set', async () => {
    await renderHero();
    expect(screen.getByText('26/12/2026')).toBeInTheDocument();
  });

  it('falls back to "--/--/----" when the date env var is missing', async () => {
    delete process.env[ENV_KEY];
    await renderHero();
    expect(screen.getByText('--/--/----')).toBeInTheDocument();
  });

  it('renders both CTAs as Links to the correct routes', async () => {
    await renderHero();
    const aboutAwards = screen.getByRole('link', {
      name: new RegExp(en.homepage.hero.ctaAbout, 'i'),
    });
    const aboutKudos = screen.getByRole('link', {
      name: new RegExp(en.homepage.hero.ctaKudos, 'i'),
    });
    expect(aboutAwards).toHaveAttribute('href', '/awards-information');
    expect(aboutKudos).toHaveAttribute('href', '/sun-kudos');
  });

  it('uses gold (--color-primary) bg on the primary CTA only', async () => {
    await renderHero();
    const aboutAwards = screen.getByRole('link', {
      name: new RegExp(en.homepage.hero.ctaAbout, 'i'),
    });
    const aboutKudos = screen.getByRole('link', {
      name: new RegExp(en.homepage.hero.ctaKudos, 'i'),
    });
    expect(aboutAwards.className).toMatch(/bg-\[var\(--color-primary\)\]/);
    expect(aboutKudos.className).toMatch(
      /bg-\[var\(--color-button-secondary-bg\)\]/,
    );
    expect(aboutKudos.className).toMatch(/border/);
  });
});
