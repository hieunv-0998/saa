import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './pagination';

describe('Pagination', () => {
  it('renders nothing when totalPages ≤ 1', () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onPageChange={() => {}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('marks current page with aria-current', () => {
    render(<Pagination page={3} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('disables Prev on first page and Next on last page', () => {
    const { rerender } = render(
      <Pagination page={1} totalPages={5} onPageChange={() => {}} />,
    );
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
    rerender(<Pagination page={5} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByLabelText('Next page')).toBeDisabled();
  });

  it('emits onPageChange when a numbered page is clicked', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    // page=3, siblingCount=1 ⇒ range = [1, 2, 3, 4, 5], so Page 4 is rendered.
    render(
      <Pagination page={3} totalPages={5} onPageChange={onPageChange} />,
    );
    await user.click(screen.getByRole('button', { name: 'Page 4' }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it('renders ellipses for wide ranges', () => {
    render(<Pagination page={5} totalPages={20} onPageChange={() => {}} />);
    expect(screen.getAllByText('…')).not.toHaveLength(0);
  });
});
