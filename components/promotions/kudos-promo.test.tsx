import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { KudosPromo } from './kudos-promo';

function renderPromo() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <KudosPromo />
    </NextIntlClientProvider>,
  );
}

describe('KudosPromo (D1)', () => {
  it('renders the eyebrow + gold title + description copy', () => {
    renderPromo();
    expect(screen.getByText(en.kudos.label)).toBeInTheDocument();

    const heading = screen.getByRole('heading', { level: 2, name: en.kudos.title });
    expect(heading).toBeInTheDocument();
    expect(heading.className).toMatch(/text-\[var\(--color-primary\)\]/);

    expect(
      screen.getByText(/NEW IN SAA 2025/i),
    ).toBeInTheDocument();
  });

  it('renders the Chi tiết button as a Link to /sun-kudos', () => {
    renderPromo();
    const link = screen.getByRole('link', { name: new RegExp(en.kudos.detailsCta, 'i') });
    expect(link).toHaveAttribute('href', '/sun-kudos');
    expect(link.className).toMatch(/bg-\[var\(--color-primary\)\]/);
  });

  it('renders the KUDOS wordmark image with localised alt', () => {
    const { container } = renderPromo();
    const wordmark = container.querySelector(`img[alt="${en.kudos.wordmarkAlt}"]`);
    expect(wordmark).not.toBeNull();
  });

  it('renders the decorative bg image (alt="") inside the rounded-2xl card', () => {
    const { container } = renderPromo();
    const bgImg = Array.from(container.querySelectorAll('img')).find(
      (img) =>
        img.getAttribute('alt') === '' &&
        img.getAttribute('src')?.includes('kudos-bg'),
    );
    expect(bgImg).toBeDefined();
  });

  it('uses the kudos-bg color token as the card background', () => {
    const { container } = renderPromo();
    const card = container.querySelector(
      '.bg-\\[var\\(--color-kudos-bg\\)\\]',
    );
    expect(card).not.toBeNull();
  });
});
