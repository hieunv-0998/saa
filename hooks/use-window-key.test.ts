import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useWindowKey } from './use-window-key';

function dispatchKey(key: string, target?: EventTarget) {
  const event = new KeyboardEvent('keydown', { key });
  if (target) {
    Object.defineProperty(event, 'target', { value: target });
  }
  window.dispatchEvent(event);
}

describe('useWindowKey', () => {
  it('invokes the handler when the matching key is pressed', () => {
    const handler = vi.fn();
    renderHook(() => useWindowKey('Escape', handler));
    dispatchKey('Escape');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('matches multiple keys when an array is supplied', () => {
    const handler = vi.fn();
    renderHook(() => useWindowKey(['ArrowLeft', 'ArrowRight'], handler));
    dispatchKey('ArrowLeft');
    dispatchKey('ArrowRight');
    dispatchKey('ArrowUp');
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('skips events from form fields when ignoreInTextFields is true', () => {
    const handler = vi.fn();
    renderHook(() =>
      useWindowKey('Escape', handler, { ignoreInTextFields: true }),
    );
    const input = document.createElement('input');
    document.body.appendChild(input);
    dispatchKey('Escape', input);
    expect(handler).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it('does not attach the listener when enabled is false', () => {
    const handler = vi.fn();
    renderHook(() => useWindowKey('Escape', handler, { enabled: false }));
    dispatchKey('Escape');
    expect(handler).not.toHaveBeenCalled();
  });
});
