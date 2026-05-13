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
  it('renders the label + required asterisk + chevron + trigger', () => {
    renderField();
    expect(screen.getByText('Recipient')).toBeInTheDocument();
    expect(screen.getByLabelText('bắt buộc')).toBeInTheDocument();
    expect(screen.getByTestId('recipient-chevron')).toBeInTheDocument();
    expect(screen.getByTestId('recipient-trigger')).toBeInTheDocument();
  });

  it('shows the i18n placeholder text on the trigger when no recipient is picked', () => {
    renderField();
    expect(screen.getByTestId('recipient-trigger')).toHaveTextContent('Search');
  });

  it('shows the picked recipient label on the trigger when one is selected', () => {
    renderField({ recipientId: SAMPLE.id, recipientLabel: SAMPLE.fullName });
    expect(screen.getByTestId('recipient-trigger')).toHaveTextContent(
      SAMPLE.fullName,
    );
  });
});

describe('RecipientField — popover opens on trigger click', () => {
  it('renders the inner search input and empty-hint on first open', async () => {
    const user = userEvent.setup();
    renderField();
    await user.click(screen.getByTestId('recipient-trigger'));
    expect(screen.getByTestId('recipient-popover')).toBeInTheDocument();
    expect(screen.getByTestId('recipient-search')).toBeInTheDocument();
    expect(screen.getByText('Type to search')).toBeInTheDocument();
  });
});

describe('RecipientField — typing inside the popover triggers fetch', () => {
  it('fires fetch after the debounce window with the trimmed query', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [SAMPLE] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderField();
    await user.click(screen.getByTestId('recipient-trigger'));
    await user.type(screen.getByTestId('recipient-search'), 'Hiệp');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    const call = fetchMock.mock.calls[0][0] as string;
    expect(call).toContain('q=H');
    expect(call).toContain('/api/users/search');
  });

  it('renders results from the API response inside the popover', async () => {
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
    await user.click(screen.getByTestId('recipient-trigger'));
    await user.type(screen.getByTestId('recipient-search'), 'Hiệp');
    expect(await screen.findByText('Đỗ Hoàng Hiệp')).toBeInTheDocument();
  });

  it('dispatches onSelect with the picked UserSummary and closes the popover', async () => {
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
    await user.click(screen.getByTestId('recipient-trigger'));
    await user.type(screen.getByTestId('recipient-search'), 'Hiệp');
    const row = await screen.findByText('Đỗ Hoàng Hiệp');
    await user.click(row);

    expect(onSelect).toHaveBeenCalledWith(SAMPLE);
    // Popover should be closed after picking.
    expect(screen.queryByTestId('recipient-popover')).toBeNull();
  });
});

describe('RecipientField — clearing the picked recipient', () => {
  it('renders a clear button only when a recipient is picked', () => {
    const { rerender } = renderField();
    expect(screen.queryByTestId('recipient-clear')).toBeNull();
    rerender(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <RecipientField
          recipientId={SAMPLE.id}
          recipientLabel={SAMPLE.fullName}
          onSelect={vi.fn()}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('recipient-clear')).toBeInTheDocument();
  });

  it('dispatches onSelect(null) when the clear button is clicked', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderField({
      recipientId: SAMPLE.id,
      recipientLabel: SAMPLE.fullName,
    });
    await user.click(screen.getByTestId('recipient-clear'));
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});

describe('RecipientField — required error state', () => {
  it('renders the inline error when showRequiredError is true', () => {
    renderField({ showRequiredError: true });
    expect(screen.getByText('Required field')).toBeInTheDocument();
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
