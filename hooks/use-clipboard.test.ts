import { renderHook, act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useClipboard } from './use-clipboard';

const originalClipboard = navigator.clipboard;

afterEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: originalClipboard,
    configurable: true,
  });
});

describe('useClipboard', () => {
  it('writes text via navigator.clipboard.writeText and reports success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const { result } = renderHook(() => useClipboard());

    let ok = false;
    await act(async () => {
      ok = await result.current.copy('hello');
    });

    expect(writeText).toHaveBeenCalledWith('hello');
    expect(ok).toBe(true);
    expect(result.current.lastError).toBeNull();
  });

  it('reports failure when clipboard API is absent', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });

    const { result } = renderHook(() => useClipboard());
    let ok = true;
    await act(async () => {
      ok = await result.current.copy('hello');
    });

    expect(ok).toBe(false);
    expect(result.current.lastError).toBeInstanceOf(Error);
  });

  it('captures rejected writeText error', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('blocked'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const { result } = renderHook(() => useClipboard());
    let ok = true;
    await act(async () => {
      ok = await result.current.copy('hi');
    });

    expect(ok).toBe(false);
    expect(result.current.lastError?.message).toBe('blocked');
  });
});
