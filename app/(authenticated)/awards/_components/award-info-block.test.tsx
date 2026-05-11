import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';
import { AWARDS } from '@/lib/content/awards';

import { AwardInfoBlock } from './award-info-block';

const topTalent = AWARDS.find((a) => a.id === 'topTalent')!;
const signatureCreator = AWARDS.find((a) => a.id === 'signatureCreator')!;
const topProject = AWARDS.find((a) => a.id === 'topProject')!;

function renderBlock(award: typeof topTalent, priority = false) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AwardInfoBlock award={award} priority={priority} />
    </NextIntlClientProvider>,
  );
}

describe('AwardInfoBlock', () => {
  it('renders the award title with id matching the slug for hash routing', () => {
    renderBlock(topTalent);
    const heading = screen.getByRole('heading', { level: 2, name: 'Top Talent' });
    expect(heading).toBeInTheDocument();
    expect(heading.id).toBe('top-talent');
  });

  it('renders the long-form description from awardsInformation.detailDescriptions', () => {
    renderBlock(topTalent);
    expect(
      screen.getByText(en.awardsInformation.detailDescriptions.topTalent),
    ).toBeInTheDocument();
  });

  it('renders the prize count (zero-padded) and audience label', () => {
    renderBlock(topTalent);
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Unit')).toBeInTheDocument();
  });

  it('renders a single prize tier formatted in vi-VN (7.000.000 VNĐ)', () => {
    renderBlock(topTalent);
    expect(screen.getByText('7.000.000 VNĐ')).toBeInTheDocument();
    expect(
      screen.getByText(en.awardsInformation.prizeNotePerAward),
    ).toBeInTheDocument();
  });

  it('renders two prize tiers + "Or" divider for signature-creator-2025', () => {
    renderBlock(signatureCreator);
    expect(screen.getByText('5.000.000 VNĐ')).toBeInTheDocument();
    expect(screen.getByText('8.000.000 VNĐ')).toBeInTheDocument();
    expect(screen.getByText(en.awardsInformation.prizeOr)).toBeInTheDocument();
    expect(
      screen.getByText(en.awardsInformation.prizeNoteIndividual),
    ).toBeInTheDocument();
    expect(
      screen.getByText(en.awardsInformation.prizeNoteTeam),
    ).toBeInTheDocument();
  });

  it('renders without error when priority=true (LCP optimization)', () => {
    // jsdom doesn't reliably surface next/image's `priority` attribute
    // (it strips fetchpriority); we just smoke-check that the component
    // renders cleanly. The visual benefit is verified in production.
    expect(() => renderBlock(topTalent, true)).not.toThrow();
  });

  it('renders the medal thumbnail + gold name overlay as two stacked images', () => {
    const { container } = renderBlock(topTalent);
    const imgs = container.querySelectorAll('img');
    const altTexts = Array.from(imgs).map((i) => i.getAttribute('alt'));
    expect(altTexts).toContain(''); // decorative thumbnail
    expect(altTexts).toContain('Top Talent'); // name overlay
  });

  it('uses image-right (mirror) layout when award.layout is image-right', () => {
    const { container } = renderBlock(topProject);
    // Picture wrapper is in lg:order-2; content wrapper is in lg:order-1
    expect(container.querySelector('.lg\\:order-2')).not.toBeNull();
    expect(container.querySelector('.lg\\:order-1')).not.toBeNull();
  });
});
