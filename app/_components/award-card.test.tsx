import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';
import type { Award } from '@/lib/content/awards';

import { AwardCard } from './award-card';

const baseAward: Award = {
  id: 'topTalent',
  slug: 'top-talent',
  thumbnailSrc: '/assets/homepage/awards/top-talent-thumb.png',
  nameOverlaySrc: '/assets/homepage/awards/top-talent-name.png',
  nameOverlayWidth: 222,
  nameOverlayHeight: 36,
  prizeCount: 10,
  prizeAudience: 'unit',
  prizeTiers: [{ amount: 7_000_000, currency: 'VND', audience: 'unit' }],
  layout: 'image-left',
  displayOrder: 1,
  hasAdditionalNotes: false,
};

function renderCard(award: Award) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AwardCard award={award} />
    </NextIntlClientProvider>,
  );
}

describe('AwardCard', () => {
  it('renders the localised name, description, and Chi tiết link', () => {
    renderCard(baseAward);
    expect(screen.getByRole('heading', { name: 'Top Talent' })).toBeInTheDocument();
    expect(
      screen.getByText('Honoring the top individuals who excel across every dimension.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
  });

  it('navigates to /awards#<slug> when slug is present', () => {
    renderCard(baseAward);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/awards#top-talent');
  });

  it('falls back to /awards (no anchor) when slug is empty', () => {
    renderCard({ ...baseAward, slug: '' });
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/awards');
  });

  it('applies the gold-glow shadow recipe inline (mix-blend-mode + box-shadow)', () => {
    const { container } = renderCard(baseAward);
    const picture = container.querySelector('div[style*="--shadow-card-glow"]');
    expect(picture).not.toBeNull();
    expect(picture?.className).toMatch(/mix-blend-mode:screen/);
    expect(picture?.className).toMatch(/border-\[var\(--color-primary\)\]/);
  });

  it('renders the thumbnail and the gold name overlay as separate <img> layers', () => {
    const { container } = renderCard(baseAward);
    // Decorative images with alt="" are absent from the a11y tree, so query
    // the DOM directly. We expect TWO <img> nodes inside the card link:
    //   - background thumbnail (alt="")
    //   - foreground name overlay (alt="<award name>")
    const imgs = container.querySelectorAll('img');
    expect(imgs).toHaveLength(2);
    const altTexts = Array.from(imgs).map((i) => i.getAttribute('alt'));
    expect(altTexts).toContain('');
    expect(altTexts).toContain('Top Talent');
  });

  it('uses weight-400 (NOT 700) on the title — design intentionally lighter', () => {
    renderCard(baseAward);
    const heading = screen.getByRole('heading', { name: 'Top Talent' });
    expect(heading.className).toMatch(/font-normal/);
    expect(heading.className).toMatch(/text-\[var\(--color-primary\)\]/);
  });
});
