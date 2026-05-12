import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card, CardBody, CardFooter, CardHeader } from './card';

describe('Card', () => {
  it('renders an <article> by default', () => {
    render(<Card data-testid="card">content</Card>);
    expect(screen.getByTestId('card').tagName).toBe('ARTICLE');
  });

  it('supports being rendered as another semantic element', () => {
    render(
      <Card as="section" data-testid="card">
        x
      </Card>,
    );
    expect(screen.getByTestId('card').tagName).toBe('SECTION');
  });

  it('composes header / body / footer slots', () => {
    render(
      <Card>
        <CardHeader>head</CardHeader>
        <CardBody>body</CardBody>
        <CardFooter>foot</CardFooter>
      </Card>,
    );
    expect(screen.getByText('head')).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
    expect(screen.getByText('foot')).toBeInTheDocument();
  });
});
