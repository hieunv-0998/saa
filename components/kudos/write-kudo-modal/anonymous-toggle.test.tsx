import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AnonymousToggle } from './anonymous-toggle';
import en from '@/lib/i18n/messages/en.json';

function renderToggle(
  overrides: Omit<
    Partial<React.ComponentProps<typeof AnonymousToggle>>,
    'onToggle' | 'onNameChange'
  > = {},
) {
  const onToggle = vi.fn();
  const onNameChange = vi.fn();
  const utils = render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <AnonymousToggle
        anonymous={false}
        anonymousDisplayName=""
        onToggle={onToggle}
        onNameChange={onNameChange}
        {...overrides}
      />
    </NextIntlClientProvider>,
  );
  return { ...utils, onToggle, onNameChange };
}

describe('AnonymousToggle — default state (ID-6, FR-010)', () => {
  it('renders the label + an unchecked checkbox', () => {
    renderToggle();
    const cb = screen.getByTestId('anonymous-toggle-checkbox');
    expect(cb).not.toBeChecked();
    expect(
      screen.getByText(
        /Send this thank-you and recognition anonymously/i,
      ),
    ).toBeInTheDocument();
  });

  it('does NOT render the display-name input when unchecked', () => {
    renderToggle();
    expect(screen.queryByTestId('anonymous-name-input')).toBeNull();
  });
});

describe('AnonymousToggle — toggle on/off (ID-41, ID-42)', () => {
  it('fires onToggle when the checkbox is clicked', async () => {
    const user = userEvent.setup();
    const { onToggle } = renderToggle();
    await user.click(screen.getByTestId('anonymous-toggle-checkbox'));
    expect(onToggle).toHaveBeenCalled();
  });

  it('reveals the display-name input when anonymous=true (ID-43)', () => {
    renderToggle({ anonymous: true });
    expect(screen.getByTestId('anonymous-name-input')).toBeInTheDocument();
  });

  it('hides the display-name input when anonymous=false (ID-44 — after toggle-off)', () => {
    renderToggle({ anonymous: false });
    expect(screen.queryByTestId('anonymous-name-input')).toBeNull();
  });
});

describe('AnonymousToggle — display-name input', () => {
  it('fires onNameChange with the typed value', async () => {
    const user = userEvent.setup();
    const { onNameChange } = renderToggle({ anonymous: true });
    const input = screen.getByTestId('anonymous-name-input');
    await user.type(input, 'A');
    expect(onNameChange).toHaveBeenCalled();
    const calls = onNameChange.mock.calls;
    expect(calls[calls.length - 1][0]).toBe('A');
  });

  it('reflects the current controlled value', () => {
    renderToggle({
      anonymous: true,
      anonymousDisplayName: 'Người ẩn danh',
    });
    expect(screen.getByTestId('anonymous-name-input')).toHaveValue(
      'Người ẩn danh',
    );
  });

  it('enforces maxLength=50 via the native attribute', () => {
    renderToggle({ anonymous: true, anonymousDisplayName: 'x' });
    expect(screen.getByTestId('anonymous-name-input')).toHaveAttribute(
      'maxLength',
      '50',
    );
  });
});

describe('AnonymousToggle — required-error state', () => {
  it('renders the inline error when anonymous=true + empty name + showRequiredError=true', () => {
    renderToggle({
      anonymous: true,
      anonymousDisplayName: '',
      showRequiredError: true,
    });
    expect(
      screen.getByTestId('anonymous-name-error'),
    ).toBeInTheDocument();
    // aria-invalid wired
    expect(screen.getByTestId('anonymous-name-input')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('does NOT render the inline error when the name is filled', () => {
    renderToggle({
      anonymous: true,
      anonymousDisplayName: 'A',
      showRequiredError: true,
    });
    expect(screen.queryByTestId('anonymous-name-error')).toBeNull();
  });

  it('does NOT render the inline error before the user attempts to submit', () => {
    renderToggle({
      anonymous: true,
      anonymousDisplayName: '',
      showRequiredError: false,
    });
    expect(screen.queryByTestId('anonymous-name-error')).toBeNull();
  });
});

describe('AnonymousToggle — disabled state', () => {
  it('disables both the checkbox and the input when disabled=true', () => {
    renderToggle({
      anonymous: true,
      anonymousDisplayName: 'A',
      disabled: true,
    });
    expect(screen.getByTestId('anonymous-toggle-checkbox')).toBeDisabled();
    expect(screen.getByTestId('anonymous-name-input')).toBeDisabled();
  });
});
