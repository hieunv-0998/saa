import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { AwardsHeader } from './awards-header';

function renderHeader() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AwardsHeader />
    </NextIntlClientProvider>,
  );
}

describe('AwardsHeader (C1)', () => {
  it('renders the localised caption row', () => {
    renderHeader();
    expect(screen.getByText(en.homepage.awardsHeader.caption)).toBeInTheDocument();
  });

  it('renders the gold display title at h2 level', () => {
    renderHeader();
    const heading = screen.getByRole('heading', {
      level: 2,
      name: en.homepage.awardsHeader.title,
    });
    expect(heading).toBeInTheDocument();
    expect(heading.className).toMatch(/text-\[var\(--color-primary\)\]/);
  });

  it('uses tracking-[-0.25px] and the 57px line height utility on desktop', () => {
    renderHeader();
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading.className).toMatch(/tracking-\[-0\.25px\]/);
    expect(heading.className).toMatch(/lg:text-\[57px\]/);
  });

  it('renders the description column from i18n', () => {
    renderHeader();
    expect(
      screen.getByText(en.homepage.awardsHeader.description),
    ).toBeInTheDocument();
  });

  it('renders an aria-hidden divider rectangle', () => {
    const { container } = renderHeader();
    const divider = container.querySelector('hr[aria-hidden="true"]');
    expect(divider).not.toBeNull();
    expect(divider?.className).toMatch(/bg-\[var\(--color-divider\)\]/);
  });
});
