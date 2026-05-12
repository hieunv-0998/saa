import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

function Controlled({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <Dialog
      open={open}
      onClose={() => {
        setOpen(false);
        onClose();
      }}
      title="Send Kudos"
      description="Compose your message and pick a recipient."
    >
      <button type="button">Save</button>
    </Dialog>
  );
}

describe('Dialog', () => {
  it('renders nothing when closed', () => {
    render(
      <Dialog open={false} onClose={() => {}} title="x">
        <div>body</div>
      </Dialog>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders an aria-modal dialog with title + description', () => {
    render(
      <Dialog
        open
        onClose={() => {}}
        title="Send Kudos"
        description="Compose your message."
      >
        <p>body</p>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Send Kudos').tagName).toBe('H2');
    expect(screen.getByText('Compose your message.')).toBeInTheDocument();
  });

  it('closes on Esc', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Controlled onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the close button is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Controlled onClose={onClose} />);
    await user.click(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the user clicks the backdrop', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Controlled onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    await user.pointer({ keys: '[MouseLeft>]', target: dialog });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
