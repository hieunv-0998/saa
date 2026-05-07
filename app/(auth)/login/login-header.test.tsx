import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/lib/i18n/messages/en.json';
import { LoginHeader } from './login-header';

describe('LoginHeader', () => {
  it('renders a <header> with the logo + LanguageSwitcher', () => {
    const { container } = render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <LoginHeader />
      </NextIntlClientProvider>,
    );
    const header = container.querySelector('header');
    expect(header).toBeInTheDocument();
    expect(header?.querySelector('img[alt]')).toBeInTheDocument();
    expect(header?.querySelector('[role="combobox"]')).toBeInTheDocument();
  });

  // Regression guard for the z-index bug — `<main>` and `<footer>` sit at
  // `relative z-10`. If the header ever drops to the same z-tier, the
  // LanguageSwitcher's listbox dropdown (`absolute z-20` inside the header)
  // gets visually painted but `<main>` intercepts pointer events on the
  // overflow region, silently breaking mouse selection.
  it('header sits at z-30 so the listbox dropdown is clickable over <main>', () => {
    const { container } = render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <LoginHeader />
      </NextIntlClientProvider>,
    );
    const header = container.querySelector('header');
    const className = header?.className ?? '';
    expect(className).toMatch(/\bz-30\b/);
    expect(className).toMatch(/\brelative\b/);
  });
});
