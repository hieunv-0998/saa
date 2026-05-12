import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/toast';
import { HashtagField } from './hashtag-field';
import en from '@/lib/i18n/messages/en.json';
import type { Hashtag } from '@/types/kudos';

const HASHTAGS: Hashtag[] = [
  { id: 'h-1', name: '#TeamPlayer', slug: 'team-player' },
  { id: 'h-2', name: '#Dedicated', slug: 'dedicated' },
  { id: 'h-3', name: '#Inspiring', slug: 'inspiring' },
  { id: 'h-4', name: '#Mentor', slug: 'mentor' },
  { id: 'h-5', name: '#Creative', slug: 'creative' },
  { id: 'h-6', name: '#Reliable', slug: 'reliable' },
];

function renderField(
  overrides: Partial<React.ComponentProps<typeof HashtagField>> = {},
) {
  const onAdd = overrides.onAdd ?? vi.fn();
  const onRemove = overrides.onRemove ?? vi.fn();
  const utils = render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <HashtagField
          hashtagIds={[]}
          onAdd={onAdd}
          onRemove={onRemove}
          {...overrides}
        />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
  return { ...utils, onAdd, onRemove };
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: HASHTAGS }),
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('HashtagField — initial render', () => {
  it('shows the `+ Hashtag / Max 5` chip when zero hashtags are picked', async () => {
    renderField();
    expect(screen.getByTestId('hashtag-add')).toBeInTheDocument();
    expect(screen.getByText('Hashtag')).toBeInTheDocument();
    // Wait for the fetch to settle so the dropdown can be opened.
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
  });

  it('renders each picked chip with a remove button (spec ID-35)', () => {
    renderField({ hashtagIds: ['h-1', 'h-2'] });
    // Chips render even before /api/hashtags resolves — they look up
    // the name from the fetched list when it lands.
    waitFor(() => {
      expect(screen.getByTestId('hashtag-chip-team-player')).toBeInTheDocument();
      expect(screen.getByTestId('hashtag-chip-dedicated')).toBeInTheDocument();
      expect(
        screen.getByTestId('hashtag-remove-team-player'),
      ).toBeInTheDocument();
    });
  });
});

describe('HashtagField — add flow (spec ID-34, ID-15)', () => {
  it('opens the dropdown on `+ Hashtag` click', async () => {
    const user = userEvent.setup();
    renderField();
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    await user.click(screen.getByTestId('hashtag-add'));
    expect(screen.getByTestId('hashtag-dropdown')).toBeInTheDocument();
  });

  it('fires onAdd when an option is picked', async () => {
    const user = userEvent.setup();
    const { onAdd } = renderField();
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    await user.click(screen.getByTestId('hashtag-add'));
    await user.click(
      await screen.findByTestId('hashtag-option-team-player'),
    );
    expect(onAdd).toHaveBeenCalledWith('h-1');
  });

  it('hides already-picked hashtags from the dropdown (no duplicate selection)', async () => {
    const user = userEvent.setup();
    renderField({ hashtagIds: ['h-1'] });
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    await user.click(screen.getByTestId('hashtag-add'));
    // `#TeamPlayer` (h-1) is already picked — its option should be filtered out.
    expect(
      screen.queryByTestId('hashtag-option-team-player'),
    ).toBeNull();
    expect(
      screen.getByTestId('hashtag-option-dedicated'),
    ).toBeInTheDocument();
  });
});

describe('HashtagField — remove flow (spec ID-36)', () => {
  it('fires onRemove when the chip "x" is clicked', async () => {
    const user = userEvent.setup();
    const { onRemove } = renderField({ hashtagIds: ['h-1'] });
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    await user.click(
      await screen.findByTestId('hashtag-remove-team-player'),
    );
    expect(onRemove).toHaveBeenCalledWith('h-1');
  });
});

describe('HashtagField — 5-cap behaviour (spec ID-16, ID-17, ID-53)', () => {
  it('hides the `+ Hashtag` chip when 5 hashtags are picked', async () => {
    renderField({ hashtagIds: ['h-1', 'h-2', 'h-3', 'h-4', 'h-5'] });
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(screen.queryByTestId('hashtag-add')).toBeNull();
  });
});

describe('HashtagField — required-error state', () => {
  it('renders the inline error when hashtagIds is empty + showRequiredError=true', async () => {
    renderField({ showRequiredError: true });
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(
      screen.getByText('Required field'),
    ).toBeInTheDocument();
  });

  it('does NOT render the error when at least one hashtag is picked', async () => {
    renderField({ hashtagIds: ['h-1'], showRequiredError: true });
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(screen.queryByText('Required field')).toBeNull();
  });
});
