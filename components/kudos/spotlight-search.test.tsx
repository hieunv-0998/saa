import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { SpotlightSearch } from './spotlight-search';
import en from '@/lib/i18n/messages/en.json';

function renderSearch(onQueryChange = vi.fn()) {
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <SpotlightSearch onQueryChange={onQueryChange} debounceMs={50} />
    </NextIntlClientProvider>,
  );
  return onQueryChange;
}

describe('SpotlightSearch', () => {
  it('emits the debounced query upward as the user types', async () => {
    const user = userEvent.setup();
    const onQueryChange = renderSearch();
    const input = screen.getByRole('searchbox', { name: 'Search' });
    await user.type(input, 'hieu');
    await waitFor(() => {
      expect(onQueryChange).toHaveBeenLastCalledWith('hieu');
    });
  });

  it('clears the canvas filter when the input goes empty', async () => {
    const user = userEvent.setup();
    const onQueryChange = renderSearch();
    const input = screen.getByRole('searchbox', { name: 'Search' });
    await user.type(input, 'hi');
    onQueryChange.mockClear();
    await user.clear(input);
    expect(onQueryChange).toHaveBeenCalledWith('');
  });

  it('rejects empty submit with the required-field error', async () => {
    const user = userEvent.setup();
    const onQueryChange = renderSearch();
    const input = screen.getByRole('searchbox', { name: 'Search' });
    await user.type(input, '   ');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('required');
    expect(onQueryChange).not.toHaveBeenCalledWith('   ');
  });
});
