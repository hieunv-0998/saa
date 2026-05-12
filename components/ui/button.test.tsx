import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders children and defaults to type="button"', () => {
    render(<Button>Click</Button>);
    const btn = screen.getByRole('button', { name: 'Click' });
    expect(btn).toHaveAttribute('type', 'button');
  });

  it('applies the requested variant + size className', () => {
    render(
      <Button variant="secondary" size="lg" data-testid="b">
        x
      </Button>,
    );
    const btn = screen.getByTestId('b');
    expect(btn.className).toContain('border');
    expect(btn.className).toMatch(/h-14|text-lg/);
  });

  it('fires onClick and respects disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('exposes an sr-only label for icon-only buttons', () => {
    render(
      <Button srLabel="Next">
        <span aria-hidden="true">›</span>
      </Button>,
    );
    expect(screen.getByText('Next').className).toContain('sr-only');
  });
});
