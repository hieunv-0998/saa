import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Lightbox, type LightboxImage } from './lightbox';

const IMAGES: LightboxImage[] = [
  { src: '/one.png', alt: 'one' },
  { src: '/two.png', alt: 'two' },
  { src: '/three.png', alt: 'three' },
];

describe('Lightbox', () => {
  it('renders nothing when closed or empty', () => {
    const { rerender, container } = render(
      <Lightbox open={false} onClose={() => {}} images={IMAGES} />,
    );
    expect(container.firstChild).toBeNull();
    rerender(<Lightbox open onClose={() => {}} images={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('starts on the initialIndex and labels itself with the image alt', () => {
    render(
      <Lightbox open initialIndex={1} onClose={() => {}} images={IMAGES} />,
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-label', 'two');
  });

  it('navigates with arrow keys', async () => {
    const user = userEvent.setup();
    render(<Lightbox open onClose={() => {}} images={IMAGES} />);
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-label', 'two');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-label', 'one');
  });

  it('closes on Esc', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Lightbox open onClose={onClose} images={IMAGES} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('disables Prev on first image', () => {
    render(
      <Lightbox open initialIndex={0} onClose={() => {}} images={IMAGES} />,
    );
    expect(screen.getByLabelText('Previous image')).toBeDisabled();
  });

  it('disables Next on last image', () => {
    render(
      <Lightbox open initialIndex={2} onClose={() => {}} images={IMAGES} />,
    );
    expect(screen.getByLabelText('Next image')).toBeDisabled();
  });
});
