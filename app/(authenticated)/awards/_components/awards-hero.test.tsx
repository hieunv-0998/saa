import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { AwardsHero } from './awards-hero';

function renderHero() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AwardsHero />
    </NextIntlClientProvider>,
  );
}

describe('AwardsHero', () => {
  it('renders the caption and the main title from the awardsInformation namespace', () => {
    renderHero();
    expect(screen.getByText(en.awardsInformation.captionTop)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: en.awardsInformation.titleMain }),
    ).toBeInTheDocument();
  });

  it('uses the primary color token for the main title', () => {
    renderHero();
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.className).toMatch(/text-\[var\(--color-primary\)\]/);
  });

  it('renders a divider rectangle between caption and title', () => {
    const { container } = renderHero();
    const divider = container.querySelector('[aria-hidden="true"]');
    expect(divider).not.toBeNull();
    expect(divider?.className).toMatch(/bg-\[var\(--color-divider\)\]/);
  });
});
