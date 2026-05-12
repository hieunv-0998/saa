import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { useFocusTrap } from './use-focus-trap';

function Trap({ active = true }: { active?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, { active });
  return (
    <div ref={ref} tabIndex={-1}>
      <button type="button">first</button>
      <button type="button">middle</button>
      <button type="button">last</button>
    </div>
  );
}

describe('useFocusTrap', () => {
  it('moves initial focus to the first focusable element', () => {
    render(<Trap />);
    expect(document.activeElement?.textContent).toBe('first');
  });

  it('cycles Tab from last back to first', async () => {
    const user = userEvent.setup();
    render(<Trap />);
    await user.tab();
    expect(document.activeElement?.textContent).toBe('middle');
    await user.tab();
    expect(document.activeElement?.textContent).toBe('last');
    await user.tab();
    expect(document.activeElement?.textContent).toBe('first');
  });

  it('cycles Shift+Tab from first to last', async () => {
    const user = userEvent.setup();
    render(<Trap />);
    await user.tab({ shift: true });
    expect(document.activeElement?.textContent).toBe('last');
  });

  it('is a no-op when active is false', () => {
    render(
      <>
        <button type="button">outside</button>
        <Trap active={false} />
      </>,
    );
    expect(document.activeElement?.textContent).not.toBe('first');
  });
});
