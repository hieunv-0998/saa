import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePanZoom, type PanZoomApi } from './use-pan-zoom';

function Surface({ collect }: { collect: (api: PanZoomApi) => void }) {
  const api = usePanZoom();
  collect(api);
  return (
    <div
      data-testid="surface"
      style={{ width: 200, height: 200 }}
      {...api.bind}
    >
      <div style={{ transform: api.transform }}>nodes</div>
    </div>
  );
}

describe('usePanZoom', () => {
  it('starts at the identity transform in pan mode', () => {
    let captured: PanZoomApi | null = null;
    render(<Surface collect={(api) => (captured = api)} />);
    expect(captured!.state).toEqual({ x: 0, y: 0, scale: 1, mode: 'pan' });
    expect(captured!.transform).toBe('translate(0px, 0px) scale(1)');
  });

  it('toggleMode flips between pan and zoom', () => {
    let captured: PanZoomApi | null = null;
    render(<Surface collect={(api) => (captured = api)} />);
    act(() => captured!.toggleMode());
    expect(captured!.state.mode).toBe('zoom');
    act(() => captured!.toggleMode());
    expect(captured!.state.mode).toBe('pan');
  });

  it('setMode sets the mode explicitly', () => {
    let captured: PanZoomApi | null = null;
    render(<Surface collect={(api) => (captured = api)} />);
    act(() => captured!.setMode('zoom'));
    expect(captured!.state.mode).toBe('zoom');
  });

  it('reset restores defaults', () => {
    let captured: PanZoomApi | null = null;
    render(<Surface collect={(api) => (captured = api)} />);
    act(() => captured!.setMode('zoom'));
    act(() => captured!.reset());
    expect(captured!.state).toEqual({ x: 0, y: 0, scale: 1, mode: 'pan' });
  });
});
