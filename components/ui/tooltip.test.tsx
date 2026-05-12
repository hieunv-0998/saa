import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tooltip } from './tooltip';

describe('Tooltip', () => {
  it('shows on focus and exposes role="tooltip" + aria-describedby', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Tier 1 explainer">
        <button type="button">trigger</button>
      </Tooltip>,
    );
    await user.tab();
    const tip = await screen.findByRole('tooltip');
    expect(tip).toHaveTextContent('Tier 1 explainer');
    expect(screen.getByRole('button')).toHaveAttribute(
      'aria-describedby',
      tip.id,
    );
  });

  it('hides on Esc', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="x">
        <button type="button">trigger</button>
      </Tooltip>,
    );
    await user.tab();
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('hides on blur', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="x">
          <button type="button">trigger</button>
        </Tooltip>
        <button type="button">other</button>
      </>,
    );
    await user.tab();
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
