import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MentionPopover } from './mention-popover';
import en from '@/lib/i18n/messages/en.json';
import type { UserSummary } from '@/types/kudos';

const USER_A: UserSummary = {
  id: '11111111-1111-4111-9111-111111111111',
  fullName: 'Đỗ Hoàng Hiệp',
  avatarUrl: null,
  department: { id: 'd1', name: 'Engineering', slug: 'eng', displayOrder: 1 },
  kudosReceivedCount: 0,
  starLevel: 0,
};
const USER_B: UserSummary = {
  id: '22222222-2222-4222-9222-222222222222',
  fullName: 'Mai Phương Thúy',
  avatarUrl: null,
  department: { id: 'd2', name: 'Design', slug: 'design', displayOrder: 2 },
  kudosReceivedCount: 0,
  starLevel: 0,
};
const USER_C: UserSummary = {
  id: '33333333-3333-4333-9333-333333333333',
  fullName: 'Nguyễn Bá Chức',
  avatarUrl: null,
  department: null,
  kudosReceivedCount: 0,
  starLevel: 0,
};

function renderPopover(
  overrides: Partial<React.ComponentProps<typeof MentionPopover>> = {},
) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const utils = render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <MentionPopover
        open
        query=""
        items={[USER_A, USER_B, USER_C]}
        onSelect={onSelect}
        onClose={onClose}
        {...overrides}
      />
    </NextIntlClientProvider>,
  );
  return { ...utils, onSelect, onClose };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MentionPopover — open / closed gate', () => {
  it('renders nothing when open=false', () => {
    renderPopover({ open: false });
    expect(screen.queryByTestId('mention-popover')).toBeNull();
  });

  it('renders the listbox when open=true with results', () => {
    renderPopover();
    expect(screen.getByTestId('mention-popover')).toBeInTheDocument();
    expect(
      screen.getByTestId(`mention-option-${USER_A.id}`),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`mention-option-${USER_B.id}`),
    ).toBeInTheDocument();
  });
});

describe('MentionPopover — loading + empty states', () => {
  it('shows the loading copy while isLoading=true (US5 Scenario 4)', () => {
    renderPopover({ isLoading: true, items: [] });
    expect(
      screen.getByTestId('mention-popover-loading'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('shows the empty-results copy when items is empty (US5 Scenario 4)', () => {
    renderPopover({ isLoading: false, items: [] });
    expect(screen.getByTestId('mention-popover-empty')).toBeInTheDocument();
  });
});

describe('MentionPopover — mouse selection', () => {
  it('fires onSelect with the picked user (US5 Scenario 2)', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderPopover();
    await user.click(screen.getByTestId(`mention-option-${USER_B.id}`));
    expect(onSelect).toHaveBeenCalledWith(USER_B);
  });

  it('highlights the hovered row (aria-selected)', async () => {
    const user = userEvent.setup();
    renderPopover();
    await user.hover(screen.getByTestId(`mention-option-${USER_C.id}`));
    expect(
      screen.getByTestId(`mention-option-${USER_C.id}`),
    ).toHaveAttribute('aria-selected', 'true');
  });
});

describe('MentionPopover — keyboard navigation', () => {
  it('initial highlight on the first row (aria-selected="true")', () => {
    renderPopover();
    expect(
      screen.getByTestId(`mention-option-${USER_A.id}`),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('ArrowDown advances the highlight', () => {
    renderPopover();
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(
      screen.getByTestId(`mention-option-${USER_B.id}`),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('ArrowDown does NOT overshoot the last item', () => {
    renderPopover({ items: [USER_A] });
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(
      screen.getByTestId(`mention-option-${USER_A.id}`),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('ArrowUp retreats but never below 0', () => {
    renderPopover();
    fireEvent.keyDown(document, { key: 'ArrowUp' });
    expect(
      screen.getByTestId(`mention-option-${USER_A.id}`),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('Enter selects the highlighted row (US5 Scenario 2)', () => {
    const { onSelect } = renderPopover();
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(USER_B);
  });

  it('Escape calls onClose (US5 Scenario 3)', () => {
    const { onClose } = renderPopover();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('MentionPopover — click outside dismissal (US5 Scenario 3)', () => {
  it('calls onClose when the user mousedowns outside the popover', () => {
    const { onClose } = renderPopover();
    fireEvent.mouseDown(document.body);
    expect(onClose).toHaveBeenCalled();
  });

  it('does NOT call onClose when clicking INSIDE the popover', async () => {
    const user = userEvent.setup();
    const { onClose } = renderPopover();
    // Hovering doesn't trigger mousedown — click an option which is
    // inside the popover.
    await user.click(screen.getByTestId(`mention-option-${USER_A.id}`));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('MentionPopover — items reset on length change', () => {
  it('resets activeIndex when items list changes', () => {
    const { rerender } = renderPopover();
    // Move highlight to row 2.
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(
      screen.getByTestId(`mention-option-${USER_C.id}`),
    ).toHaveAttribute('aria-selected', 'true');
    // Shrink list — would otherwise leave activeIndex out of bounds.
    rerender(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <MentionPopover
          open
          query=""
          items={[USER_A]}
          onSelect={vi.fn()}
          onClose={vi.fn()}
        />
      </NextIntlClientProvider>,
    );
    expect(
      screen.getByTestId(`mention-option-${USER_A.id}`),
    ).toHaveAttribute('aria-selected', 'true');
  });
});
