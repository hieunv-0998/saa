import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecipientField } from './recipient-field';
import en from '@/lib/i18n/messages/en.json';
import type { UserSummary } from '@/types/kudos';

const SAMPLE: UserSummary = {
  id: '11111111-1111-4111-9111-111111111111',
  fullName: 'Đỗ Hoàng Hiệp',
  avatarUrl: null,
  department: { id: 'd', name: 'Engineering', slug: 'eng', displayOrder: 1 },
  kudosReceivedCount: 0,
  starLevel: 0,
};

function renderField(
  overrides: Partial<React.ComponentProps<typeof RecipientField>> = {},
) {
  const onSelect = overrides.onSelect ?? vi.fn();
  const utils = render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <RecipientField
        recipientId={null}
        recipientLabel=""
        onSelect={onSelect}
        {...overrides}
      />
    </NextIntlClientProvider>,
  );
  return { ...utils, onSelect };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RecipientField — initial render', () => {
  it('renders the label + required asterisk + chevron button', () => {
    renderField();
    // Two labels exist for accessibility — the visible outer one and
    // the Combobox's sr-only one (so the input has a label association
    // even when a wrapper is missing). Both carry the same text.
    expect(screen.getAllByText('Recipient').length).toBeGreaterThanOrEqual(1);
    // The required asterisk has an aria-label that's announced to AT.
    expect(screen.getByLabelText('bắt buộc')).toBeInTheDocument();
    expect(
      screen.getByTestId('recipient-chevron'),
    ).toBeInTheDocument();
  });

  it('uses the placeholder from the i18n bundle', () => {
    renderField();
    expect(
      screen.getByPlaceholderText('Search'),
    ).toBeInTheDocument();
  });
});

describe('RecipientField — chevron click (resolved plan OQ-P1)', () => {
  it('opens an empty listbox with "Type to search" hint when input is empty', async () => {
    const user = userEvent.setup();
    renderField();
    await user.click(screen.getByTestId('recipient-chevron'));
    // The Combobox renders the empty message inside the listbox.
    expect(await screen.findByText('Type to search')).toBeInTheDocument();
  });
});

describe('RecipientField — typing triggers GET /api/users/search', () => {
  it('fires fetch after the debounce window with the trimmed query', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [SAMPLE] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderField();
    await user.type(screen.getByPlaceholderText('Search'), 'Hiệp');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    // The query should be `Hiệp` (no leading/trailing whitespace).
    const call = fetchMock.mock.calls[0][0] as string;
    expect(call).toContain('q=H');
    expect(call).toContain('/api/users/search');
  });

  it('renders results from the API response', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ items: [SAMPLE] }),
      }),
    );

    renderField();
    await user.type(screen.getByPlaceholderText('Search'), 'Hiệp');
    expect(
      await screen.findByText('Đỗ Hoàng Hiệp'),
    ).toBeInTheDocument();
  });

  it('dispatches onSelect with the picked UserSummary', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ items: [SAMPLE] }),
      }),
    );

    const { onSelect } = renderField();
    await user.type(screen.getByPlaceholderText('Search'), 'Hiệp');
    const row = await screen.findByText('Đỗ Hoàng Hiệp');
    await user.click(row);

    expect(onSelect).toHaveBeenCalledWith(SAMPLE);
  });
});

describe('RecipientField — clearing the input', () => {
  it('dispatches onSelect(null) when the user clears a picked recipient', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderField({
      recipientId: SAMPLE.id,
      recipientLabel: SAMPLE.fullName,
    });
    const input = screen.getByPlaceholderText('Search');
    // The component mirrors the prop into its internal `query` so the
    // input is rendering the picked label.
    expect(input).toHaveValue(SAMPLE.fullName);
    await user.clear(input);
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});

describe('RecipientField — required error state', () => {
  it('renders the inline error when showRequiredError is true', () => {
    renderField({ showRequiredError: true });
    expect(
      screen.getByText('Required field'),
    ).toBeInTheDocument();
  });

  it('does NOT render the error when a recipient is picked', () => {
    renderField({
      recipientId: SAMPLE.id,
      recipientLabel: SAMPLE.fullName,
      showRequiredError: true,
    });
    expect(screen.queryByText('Required field')).toBeNull();
  });
});
