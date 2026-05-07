// LanguageSwitcher tests — split into two top-level groups that mirror the
// task-list structure (see .momorph/specs/GzbNeVGJHz-login/tasks.md):
//
//   • T041  — DESIGN SCOPE (mouse-driven). What Figma literally specifies:
//             click to open/close, click to select, outside-click to dismiss,
//             listbox option rendering, ARIA reflection of open/active state.
//   • T041a — §V BASELINE (keyboard a11y). Constitution §V mandates WCAG 2.1
//             AA keyboard navigability for all interactive elements; this
//             group ships alongside the click model. If a future a11y
//             exception is granted these can be removed without touching
//             the design-scope group above.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/lib/i18n/messages/en.json';

const setLocaleActionMock = vi.fn();
vi.mock('@/lib/i18n/actions', () => ({
  setLocaleAction: (...args: unknown[]) => setLocaleActionMock(...args),
}));

beforeEach(() => {
  setLocaleActionMock.mockReset();
  setLocaleActionMock.mockResolvedValue(undefined);
});

import { LanguageSwitcher } from './language-switcher';

function renderSwitcher(locale: 'vi' | 'en' = 'vi') {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <LanguageSwitcher />
    </NextIntlClientProvider>,
  );
}

// ────────────────────────────────────────────────────────────────────────────
// T041 — DESIGN SCOPE (mouse-driven)
// ────────────────────────────────────────────────────────────────────────────

describe('LanguageSwitcher — design scope (T041, mouse-driven)', () => {
  describe('closed state', () => {
    it('renders as a combobox with the active locale label and chevron', () => {
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      expect(combo).toHaveAttribute('aria-expanded', 'false');
      expect(combo).toHaveAttribute('aria-haspopup', 'listbox');
      expect(combo.textContent).toMatch(/VN/);
    });

    it('shows the EN label when active locale is en', () => {
      renderSwitcher('en');
      expect(screen.getByRole('combobox').textContent).toMatch(/EN/);
    });

    it('does NOT render a listbox when closed', () => {
      renderSwitcher('vi');
      expect(screen.queryByRole('listbox')).toBeNull();
    });
  });

  describe('open / close via click', () => {
    it('opens the listbox on combobox click and reflects aria-expanded', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      await user.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('closes the listbox on outside pointerdown without changing locale', async () => {
      const user = userEvent.setup();
      render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <div>
            <LanguageSwitcher />
            <div data-testid="outside">outside</div>
          </div>
        </NextIntlClientProvider>,
      );
      await user.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      await user.click(screen.getByTestId('outside'));
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(setLocaleActionMock).not.toHaveBeenCalled();
    });
  });

  describe('listbox option rendering', () => {
    it('renders one option per supported locale with role=option', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      await user.click(screen.getByRole('combobox'));
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(2);
      expect(options[0].textContent).toMatch(/VN/);
      expect(options[1].textContent).toMatch(/EN/);
    });

    it('marks the active locale option with aria-selected=true', async () => {
      const user = userEvent.setup();
      renderSwitcher('en');
      await user.click(screen.getByRole('combobox'));
      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'false');
      expect(options[1]).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('mouse selection', () => {
    it('click on an option calls setLocaleAction with that code and closes', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      await user.click(screen.getByRole('combobox'));
      const options = screen.getAllByRole('option');
      await user.click(options[1]); // EN
      expect(setLocaleActionMock).toHaveBeenCalledWith('en');
      expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('click on the already-active option still closes (no-op selection)', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      await user.click(screen.getByRole('combobox'));
      const options = screen.getAllByRole('option');
      await user.click(options[0]); // VN — already active
      expect(screen.queryByRole('listbox')).toBeNull();
    });
  });
});

// ────────────────────────────────────────────────────────────────────────────
// T041a — §V BASELINE (keyboard a11y, WCAG 2.1 AA, counts toward TR-005)
// ────────────────────────────────────────────────────────────────────────────

describe('LanguageSwitcher — §V baseline (T041a, keyboard a11y)', () => {
  describe('opening via keyboard', () => {
    it('opens the listbox on Enter when combobox is focused', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard('{Enter}');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('opens the listbox on Space when combobox is focused', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard(' ');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
  });

  describe('closing via keyboard', () => {
    it('closes the listbox on Esc without changing locale', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      await user.click(screen.getByRole('combobox'));
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(setLocaleActionMock).not.toHaveBeenCalled();
    });
  });

  describe('focus navigation', () => {
    it('ArrowDown moves focus to next option, with wrap', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard('{Enter}');
      // After open, first option should be focused
      let options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'true');

      await user.keyboard('{ArrowDown}');
      options = screen.getAllByRole('option');
      expect(options[1]).toHaveAttribute('data-focused', 'true');

      // Wrap back to first
      await user.keyboard('{ArrowDown}');
      options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('data-focused', 'true');
    });

    it('ArrowUp wraps to last option', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{ArrowUp}');
      const options = screen.getAllByRole('option');
      expect(options[1]).toHaveAttribute('data-focused', 'true');
    });

    it('Home jumps to first, End jumps to last', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{End}');
      let options = screen.getAllByRole('option');
      expect(options[1]).toHaveAttribute('data-focused', 'true');
      await user.keyboard('{Home}');
      options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('data-focused', 'true');
    });
  });

  describe('keyboard selection', () => {
    it('Enter selects the focused option and calls setLocaleAction', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{ArrowDown}'); // focus second option (EN)
      await user.keyboard('{Enter}');
      expect(setLocaleActionMock).toHaveBeenCalledWith('en');
      expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('Space on a focused option selects it', async () => {
      const user = userEvent.setup();
      renderSwitcher('vi');
      const combo = screen.getByRole('combobox');
      combo.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard(' ');
      expect(setLocaleActionMock).toHaveBeenCalledWith('en');
    });
  });
});
