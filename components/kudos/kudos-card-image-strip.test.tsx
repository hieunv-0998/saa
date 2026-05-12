import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { KudosCardImageStrip } from './kudos-card-image-strip';
import { createKudosImage } from '@/tests/factories/kudos';

const IMAGES = [
  createKudosImage({ position: 0 }),
  createKudosImage({ position: 1 }),
  createKudosImage({ position: 2 }),
];

describe('KudosCardImageStrip', () => {
  it('renders nothing when there are no images', () => {
    const { container } = render(<KudosCardImageStrip images={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders one thumbnail per image as a focusable button', () => {
    render(<KudosCardImageStrip images={IMAGES} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    buttons.forEach((btn, i) => {
      expect(btn).toHaveAttribute(
        'aria-label',
        `Open image ${i + 1} of 3`,
      );
    });
  });

  it('opens the lightbox at the clicked index', async () => {
    const user = userEvent.setup();
    render(<KudosCardImageStrip images={IMAGES} />);
    await user.click(
      screen.getByRole('button', { name: 'Open image 2 of 3' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
  });

  it('closes the lightbox on Esc', async () => {
    const user = userEvent.setup();
    render(<KudosCardImageStrip images={IMAGES} />);
    await user.click(
      screen.getByRole('button', { name: 'Open image 1 of 3' }),
    );
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
