import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './avatar';

describe('Avatar', () => {
  it('renders an image with the name as alt when src is provided', () => {
    render(<Avatar src="/avatar.png" name="Hieu Nguyen" />);
    expect(screen.getByAltText('Hieu Nguyen')).toBeInTheDocument();
  });

  it('falls back to initials when src is missing', () => {
    render(<Avatar src={null} name="Hieu Nguyen" />);
    expect(screen.getByText('HN')).toBeInTheDocument();
  });

  it('uses a single letter for single-name input', () => {
    render(<Avatar src={null} name="Hieu" />);
    expect(screen.getByText('H')).toBeInTheDocument();
  });

  it('renders a "?" when the name is blank (defensive)', () => {
    render(<Avatar src={null} name="   " />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });
});
