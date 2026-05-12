import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Input } from './input';

describe('Input', () => {
  it('renders a labelled input wired by htmlFor/id', () => {
    render(<Input label="Search Sunner" placeholder="Tìm kiếm" />);
    const input = screen.getByLabelText('Search Sunner');
    expect(input).toHaveAttribute('placeholder', 'Tìm kiếm');
  });

  it('exposes the error message via aria-describedby and role="alert"', () => {
    render(<Input label="Q" error="Required" />);
    const input = screen.getByLabelText('Q');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Required');
    expect(input.getAttribute('aria-describedby')).toBe(alert.id);
  });

  it('accepts user typing', async () => {
    const user = userEvent.setup();
    render(<Input label="Q" defaultValue="" />);
    const input = screen.getByLabelText('Q');
    await user.type(input, 'hi');
    expect((input as HTMLInputElement).value).toBe('hi');
  });

  it('renders left + right icons only on the pill variant', () => {
    const { rerender } = render(
      <Input
        label="Q"
        variant="pill"
        leftIcon={<span data-testid="lead">L</span>}
        rightIcon={<span data-testid="trail">R</span>}
      />,
    );
    expect(screen.getByTestId('lead')).toBeInTheDocument();
    expect(screen.getByTestId('trail')).toBeInTheDocument();

    rerender(
      <Input
        label="Q"
        leftIcon={<span data-testid="lead">L</span>}
        rightIcon={<span data-testid="trail">R</span>}
      />,
    );
    expect(screen.queryByTestId('lead')).toBeNull();
    expect(screen.queryByTestId('trail')).toBeNull();
  });
});
