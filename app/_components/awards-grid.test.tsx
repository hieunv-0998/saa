import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';
import { AWARDS } from '@/lib/content/awards';

import { AwardsGrid } from './awards-grid';

function renderGrid() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AwardsGrid />
    </NextIntlClientProvider>,
  );
}

describe('AwardsGrid', () => {
  it('renders one card per entry in lib/content/awards.ts (6 total)', () => {
    renderGrid();
    expect(screen.getAllByRole('link')).toHaveLength(AWARDS.length);
    expect(AWARDS).toHaveLength(6);
  });

  it('preserves DOM order matching the source catalogue', () => {
    renderGrid();
    const headings = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);

    expect(headings).toEqual([
      'Top Talent',
      'Top Project',
      'Top Project Leader',
      'Best Manager',
      'Signature 2025 - Creator',
      'MVP',
    ]);
  });

  it('points each card at /awards-information#<slug>', () => {
    renderGrid();
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual(
      AWARDS.map((a) => `/awards-information#${a.slug}`),
    );
  });

  it('uses CSS Grid with responsive col counts (1 / 2 / 3)', () => {
    const { container } = renderGrid();
    const grid = container.firstElementChild as HTMLElement;
    expect(grid.className).toMatch(/grid/);
    expect(grid.className).toMatch(/grid-cols-1/);
    expect(grid.className).toMatch(/sm:grid-cols-2/);
    expect(grid.className).toMatch(/lg:grid-cols-3/);
  });
});
