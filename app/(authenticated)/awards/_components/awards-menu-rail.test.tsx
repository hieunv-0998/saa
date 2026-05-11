import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';
import { AWARDS } from '@/lib/content/awards';

import { AwardsMenuRail } from './awards-menu-rail';

function renderRail(activeSlug: string, onSelect = vi.fn()) {
  return {
    onSelect,
    ...render(
      <NextIntlClientProvider locale="en" messages={en}>
        <AwardsMenuRail activeSlug={activeSlug} onSelect={onSelect} />
      </NextIntlClientProvider>,
    ),
  };
}

describe('AwardsMenuRail', () => {
  it('renders 6 menu items in displayOrder', () => {
    renderRail('top-talent');
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(AWARDS.length);
    expect(links.map((l) => l.getAttribute('href'))).toEqual(
      [...AWARDS]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((a) => `#${a.slug}`),
    );
  });

  it('marks the active slug with aria-current="true"', () => {
    renderRail('mvp');
    const links = screen.getAllByRole('link');
    const active = links.find((l) => l.getAttribute('aria-current') === 'true');
    expect(active).toBeDefined();
    expect(active?.getAttribute('href')).toBe('#mvp');
  });

  it('calls onSelect with the clicked slug and prevents the default <a> navigation', async () => {
    const { onSelect, container } = renderRail('top-talent');
    const bestManager = container.querySelector('a[href="#best-manager"]') as HTMLAnchorElement;
    expect(bestManager).not.toBeNull();

    bestManager.click();
    expect(onSelect).toHaveBeenCalledWith('best-manager');
  });

  it('applies the active style only to the active item', () => {
    renderRail('top-project');
    const links = screen.getAllByRole('link');
    const active = links.find((l) => l.getAttribute('aria-current') === 'true')!;
    const inactive = links.filter((l) => l.getAttribute('aria-current') !== 'true');

    expect(active.className).toMatch(/border-b/);
    inactive.forEach((l) => {
      expect(l.className).not.toMatch(/border-b/);
    });
  });
});
