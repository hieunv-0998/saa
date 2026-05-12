import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Combobox, type ComboboxOption } from './combobox';

const OPTIONS: ComboboxOption<undefined>[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Charlie' },
];

function Harness({ onSelect }: { onSelect: (v: string) => void }) {
  const [q, setQ] = useState('');
  return (
    <Combobox<undefined>
      label="Pick one"
      query={q}
      onQueryChange={setQ}
      options={OPTIONS}
      onSelect={(opt) => onSelect(opt.value)}
      emptyMessage="No results"
    />
  );
}

describe('Combobox', () => {
  it('opens the listbox on focus and shows options', async () => {
    const user = userEvent.setup();
    render(<Harness onSelect={() => {}} />);
    const combo = screen.getByRole('combobox', { name: 'Pick one' });
    await user.click(combo);
    const list = screen.getByRole('listbox');
    expect(within(list).getAllByRole('option')).toHaveLength(3);
    expect(combo).toHaveAttribute('aria-expanded', 'true');
  });

  it('navigates with arrow keys and selects via Enter', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const combo = screen.getByRole('combobox', { name: 'Pick one' });
    await user.click(combo);
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('Esc closes the listbox', async () => {
    const user = userEvent.setup();
    render(<Harness onSelect={() => {}} />);
    const combo = screen.getByRole('combobox', { name: 'Pick one' });
    await user.click(combo);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('renders the empty message when options are empty', async () => {
    const user = userEvent.setup();
    function Empty() {
      const [q, setQ] = useState('');
      return (
        <Combobox
          label="x"
          query={q}
          onQueryChange={setQ}
          options={[]}
          onSelect={() => {}}
          emptyMessage="No results"
        />
      );
    }
    render(<Empty />);
    await user.click(screen.getByRole('combobox', { name: 'x' }));
    expect(screen.getByText('No results')).toBeInTheDocument();
  });
});
