import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { RootFurtherIntro } from './root-further-intro';

function renderIntro() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <RootFurtherIntro />
    </NextIntlClientProvider>,
  );
}

describe('RootFurtherIntro', () => {
  it('renders all three text blocks: paragraph 1, italic quote, paragraph 2', () => {
    const { container } = renderIntro();
    const paragraphs = container.querySelectorAll('p');
    const quote = container.querySelector('em');
    expect(paragraphs.length).toBeGreaterThanOrEqual(2);
    expect(quote).not.toBeNull();
  });

  it('includes the English and Vietnamese quote lines', () => {
    renderIntro();
    expect(
      screen.getByText(/A tree with deep roots fears no storm/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Cây sâu bén rễ, bão giông chẳng nề/),
    ).toBeInTheDocument();
  });

  it('renders an SR-only heading anchoring the section', () => {
    renderIntro();
    const heading = screen.getByRole('heading', { name: 'Root Further', hidden: true });
    expect(heading).toBeInTheDocument();
    expect(heading.className).toMatch(/sr-only/);
  });

  it('justifies the long-form paragraphs', () => {
    const { container } = renderIntro();
    const paragraphs = Array.from(container.querySelectorAll('p'));
    const justified = paragraphs.filter((p) => p.className.includes('text-justify'));
    expect(justified.length).toBeGreaterThanOrEqual(2);
  });
});
