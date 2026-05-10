import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/lib/i18n/messages/en.json';

import { FloatingWidget } from './floating-widget';

function renderWidget() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <FloatingWidget />
    </NextIntlClientProvider>,
  );
}

describe('FloatingWidget', () => {
  it('renders a fixed-position trigger button with the localised aria-label', () => {
    const { container } = renderWidget();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toMatch(/fixed/);
    expect(wrapper.className).toMatch(/bottom-6/);
    expect(wrapper.className).toMatch(/right-6/);
    expect(wrapper.className).toMatch(/z-30/);

    const button = screen.getByRole('button', { name: en.floatingWidget.label });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('applies the gold-glow shadow recipe inline', () => {
    renderWidget();
    const button = screen.getByRole('button', { name: en.floatingWidget.label });
    expect(button.style.boxShadow).toContain('var(--shadow-card-glow)');
  });

  it('renders the pen + slash + kudos-glyph contents (decorative imgs)', () => {
    const { container } = renderWidget();
    const button = screen.getByRole('button', { name: en.floatingWidget.label });

    // Two <img> layers: pen + kudos-glyph (alt="").
    const imgs = container.querySelectorAll('img');
    expect(imgs.length).toBe(2);

    // The "/" glyph between them (aria-hidden).
    expect(button.textContent).toContain('/');
  });

  it('opens the menu on click and closes on Esc', async () => {
    renderWidget();
    const button = screen.getByRole('button', { name: en.floatingWidget.label });

    expect(screen.queryByRole('menu')).toBeNull();

    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes the menu on outside-click', async () => {
    renderWidget();
    const button = screen.getByRole('button', { name: en.floatingWidget.label });

    await userEvent.click(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Click somewhere outside the widget container.
    await userEvent.click(document.body);

    expect(screen.queryByRole('menu')).toBeNull();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('toggles the menu when the trigger is clicked twice', async () => {
    renderWidget();
    const button = screen.getByRole('button', { name: en.floatingWidget.label });

    await userEvent.click(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await userEvent.click(button);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
