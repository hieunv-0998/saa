import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './badge';

describe('Badge', () => {
  it('renders children and applies the variant className', () => {
    render(
      <Badge variant="hashtag" data-testid="b">
        #Dedicated
      </Badge>,
    );
    const el = screen.getByTestId('b');
    expect(el).toHaveTextContent('#Dedicated');
    expect(el.className).toMatch(/hashtag/i);
  });

  it('falls back to neutral when no variant is set', () => {
    render(<Badge data-testid="b">x</Badge>);
    expect(screen.getByTestId('b').className).not.toMatch(/hashtag-bg|primary/i);
  });
});
