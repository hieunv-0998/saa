import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from './toast';

function Trigger({ message = 'hello' }: { message?: string }) {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show(message, { tone: 'success' })}>
      fire
    </button>
  );
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the message in an aria-live region', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await user.click(screen.getByText('fire'));
    expect(screen.getByText('hello')).toBeInTheDocument();
    expect(screen.getByRole('region')).toHaveAttribute('aria-live', 'polite');
  });

  it('auto-dismisses after the TTL elapses', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider defaultTtlMs={1000}>
        <Trigger message="auto" />
      </ToastProvider>,
    );
    await user.click(screen.getByText('fire'));
    expect(screen.getByText('auto')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.queryByText('auto')).toBeNull();
  });

  it('dismisses on the close button', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider>
        <Trigger message="bye" />
      </ToastProvider>,
    );
    await user.click(screen.getByText('fire'));
    await user.click(screen.getByLabelText('Dismiss'));
    expect(screen.queryByText('bye')).toBeNull();
  });

  it('throws when useToast is called outside the provider', () => {
    function Outside() {
      useToast();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Outside />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
