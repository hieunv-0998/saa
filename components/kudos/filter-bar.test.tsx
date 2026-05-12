import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { FilterBar } from './filter-bar';
import { ToastProvider } from '@/components/ui/toast';
import en from '@/lib/i18n/messages/en.json';
import type { Department, Hashtag } from '@/types/kudos';

const pushMock = vi.fn();
const searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => searchParams,
}));

const HASHTAGS: Hashtag[] = [
  { id: 't1', name: '#Dedicated', slug: 'dedicated' },
  { id: 't2', name: '#Creative', slug: 'creative' },
];
const DEPARTMENTS: Department[] = [
  { id: 'd1', name: 'Engineering', slug: 'engineering', displayOrder: 20 },
  { id: 'd2', name: 'Design', slug: 'design', displayOrder: 30 },
];

function renderBar() {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ToastProvider>
        <FilterBar hashtags={HASHTAGS} departments={DEPARTMENTS} />
      </ToastProvider>
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  pushMock.mockClear();
  for (const key of Array.from(searchParams.keys())) {
    searchParams.delete(key);
  }
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('FilterBar', () => {
  it('renders both filter comboboxes', () => {
    renderBar();
    expect(screen.getByRole('combobox', { name: 'Hashtag' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Department' })).toBeInTheDocument();
  });

  it('pushes ?hashtag=<id> on hashtag selection', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('combobox', { name: 'Hashtag' }));
    await user.click(screen.getByText('#Dedicated'));
    expect(pushMock).toHaveBeenCalledWith('/sun-kudos?hashtag=t1', {
      scroll: true,
    });
  });

  it('pushes ?department=<id> on department selection', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('combobox', { name: 'Department' }));
    await user.click(screen.getByText('Engineering'));
    expect(pushMock).toHaveBeenCalledWith('/sun-kudos?department=d1', {
      scroll: true,
    });
  });

  it('clears the hashtag filter via the Clear option', async () => {
    searchParams.set('hashtag', 't1');
    searchParams.set('department', 'd1');
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('combobox', { name: 'Hashtag' }));
    await user.click(screen.getByText('Clear filter'));
    // hashtag cleared; department preserved
    expect(pushMock).toHaveBeenCalledWith('/sun-kudos?department=d1', {
      scroll: true,
    });
  });
});
