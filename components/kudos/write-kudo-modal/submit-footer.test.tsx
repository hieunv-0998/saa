import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SubmitFooter } from './submit-footer';
import { initialFormState, type FormState } from './state';
import en from '@/lib/i18n/messages/en.json';

const RECIPIENT_ID = '11111111-1111-4111-9111-111111111111';
const TAG = '22222222-2222-4222-9222-222222222222';

/** Helper — full-valid state. */
const validState = (overrides: Partial<FormState> = {}): FormState => ({
  ...initialFormState,
  recipientId: RECIPIENT_ID,
  recipientLabel: 'Đỗ Hoàng Hiệp',
  message: 'Thanks!',
  hashtagIds: [TAG],
  ...overrides,
});

function renderFooter(
  state: FormState,
  overrides: Partial<React.ComponentProps<typeof SubmitFooter>> = {},
) {
  const onCancel = overrides.onCancel ?? vi.fn();
  const onSubmit = overrides.onSubmit ?? vi.fn();
  const utils = render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <SubmitFooter state={state} onCancel={onCancel} onSubmit={onSubmit} />
    </NextIntlClientProvider>,
  );
  return { ...utils, onCancel, onSubmit };
}

describe('SubmitFooter — disabled-state ladder (T034)', () => {
  it('Gửi disabled when the form just opened (ID-48)', () => {
    renderFooter(initialFormState);
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('Gửi enabled when every required field is valid (ID-49)', () => {
    renderFooter(validState());
    expect(screen.getByTestId('submit-footer-submit')).not.toBeDisabled();
  });

  it('Gửi disabled with empty recipient (ID-50)', () => {
    renderFooter({ ...validState(), recipientId: null });
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('Gửi disabled with empty message (ID-51)', () => {
    renderFooter({ ...validState(), message: '' });
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('Gửi disabled with zero hashtags (ID-52)', () => {
    renderFooter({ ...validState(), hashtagIds: [] });
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('Gửi disabled with all required fields empty (ID-56)', () => {
    renderFooter(initialFormState);
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('Gửi disabled when an image upload is still in flight', () => {
    const ctrl = new AbortController();
    renderFooter({
      ...validState(),
      images: [{ id: 'a', storagePath: '', status: 'uploading', controller: ctrl }],
    });
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });

  it('Gửi disabled when anonymous=true but display name is empty', () => {
    renderFooter({
      ...validState(),
      anonymous: true,
      anonymousDisplayName: '',
    });
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });
});

describe('SubmitFooter — Hủy always enabled', () => {
  it('Hủy enabled even when Gửi is disabled', () => {
    renderFooter(initialFormState);
    expect(screen.getByTestId('submit-footer-cancel')).not.toBeDisabled();
  });

  it('Hủy enabled even while submit is pending', () => {
    renderFooter({ ...validState(), submitStatus: 'pending' });
    expect(screen.getByTestId('submit-footer-cancel')).not.toBeDisabled();
  });
});

describe('SubmitFooter — click dispatch', () => {
  it('fires onCancel when Hủy is clicked', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderFooter(initialFormState);
    await user.click(screen.getByTestId('submit-footer-cancel'));
    expect(onCancel).toHaveBeenCalled();
  });

  it('fires onSubmit when Gửi is clicked + form is valid', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderFooter(validState());
    await user.click(screen.getByTestId('submit-footer-submit'));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('does NOT fire onSubmit when Gửi is disabled', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderFooter(initialFormState);
    await user.click(screen.getByTestId('submit-footer-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('SubmitFooter — pending state (TR-001)', () => {
  it('switches the label to "Sending…" + sets aria-busy while pending', () => {
    renderFooter({ ...validState(), submitStatus: 'pending' });
    const btn = screen.getByTestId('submit-footer-submit');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(btn).toHaveTextContent('Sending…');
  });
});

describe('SubmitFooter — cooldown UI (spec edge 25i, FR-019)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-12T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('shows the remaining seconds in the label when in cooldown', () => {
    renderFooter({
      ...validState(),
      submitStatus: 'cooldown',
      cooldownUntil: Date.now() + 45_000,
    });
    expect(screen.getByTestId('submit-footer-submit')).toHaveTextContent(
      'Send (45s)',
    );
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });
});

describe('SubmitFooter — length counter (spec edge 25c)', () => {
  it('is hidden when message length is well below the cap', () => {
    renderFooter(validState({ message: 'Thanks!' }));
    expect(screen.queryByTestId('submit-footer-counter')).toBeNull();
  });

  it('is hidden at exactly the reveal threshold (1900)', () => {
    renderFooter(validState({ message: 'a'.repeat(1900) }));
    expect(screen.queryByTestId('submit-footer-counter')).toBeNull();
  });

  it('appears once the length crosses the reveal threshold (>1900)', () => {
    renderFooter(validState({ message: 'a'.repeat(1901) }));
    const counter = screen.getByTestId('submit-footer-counter');
    expect(counter).toBeInTheDocument();
    expect(counter.textContent).toContain('1901');
    expect(counter.textContent).toContain('2000');
  });

  it('switches to the over-cap color when length > 2000', () => {
    renderFooter(validState({ message: 'a'.repeat(2001) }));
    const counter = screen.getByTestId('submit-footer-counter');
    expect(counter.className).toContain('CF1322');
    // Gửi must also be disabled because isSubmitDisabled rejects > max.
    expect(screen.getByTestId('submit-footer-submit')).toBeDisabled();
  });
});

describe('SubmitFooter — upload hint (a11y live region)', () => {
  it('announces in-progress upload to AT', () => {
    const ctrl = new AbortController();
    renderFooter({
      ...validState(),
      images: [{ id: 'a', storagePath: '', status: 'uploading', controller: ctrl }],
    });
    expect(
      screen.getByTestId('submit-footer-upload-hint'),
    ).toHaveTextContent('Image upload in progress');
  });

  it('announces failed upload to AT', () => {
    renderFooter({
      ...validState(),
      images: [{ id: 'a', storagePath: 'sender/a.png', status: 'failed' }],
    });
    expect(
      screen.getByTestId('submit-footer-upload-hint'),
    ).toHaveTextContent('Image upload failed');
  });
});
