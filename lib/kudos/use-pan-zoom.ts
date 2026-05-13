'use client';

import { useCallback, useReducer, useRef } from 'react';

export type PanZoomMode = 'pan' | 'zoom';

export interface PanZoomState {
  x: number;
  y: number;
  scale: number;
  mode: PanZoomMode;
}

const DEFAULT_STATE: PanZoomState = { x: 0, y: 0, scale: 1, mode: 'pan' };
const SCALE_MIN = 0.4;
const SCALE_MAX = 3;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

type Action =
  | { type: 'pan'; dx: number; dy: number }
  | { type: 'zoom'; delta: number; cx: number; cy: number }
  | { type: 'reset' }
  | { type: 'setMode'; mode: PanZoomMode };

function reducer(state: PanZoomState, action: Action): PanZoomState {
  switch (action.type) {
    case 'pan':
      return { ...state, x: state.x + action.dx, y: state.y + action.dy };
    case 'zoom': {
      const nextScale = clamp(state.scale + action.delta, SCALE_MIN, SCALE_MAX);
      if (nextScale === state.scale) return state;
      // Keep the cursor (cx, cy) anchored — adjust translation so the
      // visible point under the cursor stays put after scaling.
      const factor = nextScale / state.scale;
      return {
        ...state,
        scale: nextScale,
        x: action.cx - (action.cx - state.x) * factor,
        y: action.cy - (action.cy - state.y) * factor,
      };
    }
    case 'reset':
      return DEFAULT_STATE;
    case 'setMode':
      return { ...state, mode: action.mode };
  }
}

export interface PanZoomApi {
  state: PanZoomState;
  /** Inline `style.transform` to apply to the canvas. */
  transform: string;
  setMode: (mode: PanZoomMode) => void;
  toggleMode: () => void;
  reset: () => void;
  /** Button-driven zoom — scales by `delta` around the canvas origin
   *  (i.e. the center of the SVG viewBox). Use positive deltas for
   *  zoom-in, negative for zoom-out. Result is clamped to [0.4, 3]. */
  zoomBy: (delta: number) => void;
  /** Pointer handlers — spread onto the surface element. */
  bind: {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => void;
    onWheel: (event: React.WheelEvent<HTMLElement>) => void;
  };
}

/**
 * Minimal pan + zoom controller for the Spotlight canvas. Returns
 * an inline transform string and pointer handlers; the consumer
 * mounts them on the surface element (via `bind`) and renders nodes
 * inside a positioned child that consumes the transform. Pointer
 * coordinates are taken from `event.currentTarget.getBoundingClientRect`
 * so the consumer does NOT need to pass a ref.
 *
 * Design intent (per plan §Phase 3 step 16):
 *   - Pan mode: dragging translates the canvas.
 *   - Zoom mode: dragging vertically zooms in/out (mouse wheel zooms in either mode).
 */
export function usePanZoom(): PanZoomApi {
  const [state, dispatch] = useReducer(reducer, DEFAULT_STATE);
  const pointerOrigin = useRef<{
    x: number;
    y: number;
    captured: boolean;
  } | null>(null);

  const transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      pointerOrigin.current = {
        x: event.clientX,
        y: event.clientY,
        captured: false,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!pointerOrigin.current) return;
      const dx = event.clientX - pointerOrigin.current.x;
      const dy = event.clientY - pointerOrigin.current.y;
      pointerOrigin.current = {
        x: event.clientX,
        y: event.clientY,
        captured: true,
      };
      if (state.mode === 'pan') {
        dispatch({ type: 'pan', dx, dy });
      } else {
        // Zoom mode: vertical drag adjusts scale (down = zoom in)
        const delta = -dy * 0.01;
        const rect = event.currentTarget.getBoundingClientRect();
        dispatch({
          type: 'zoom',
          delta,
          cx: event.clientX - rect.left,
          cy: event.clientY - rect.top,
        });
      }
    },
    [state.mode],
  );

  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      event.currentTarget.releasePointerCapture(event.pointerId);
      pointerOrigin.current = null;
    },
    [],
  );

  const onWheel = useCallback(
    (event: React.WheelEvent<HTMLElement>) => {
      const delta = -event.deltaY * 0.002;
      const rect = event.currentTarget.getBoundingClientRect();
      dispatch({
        type: 'zoom',
        delta,
        cx: event.clientX - rect.left,
        cy: event.clientY - rect.top,
      });
    },
    [],
  );

  const setMode = useCallback(
    (mode: PanZoomMode) => dispatch({ type: 'setMode', mode }),
    [],
  );
  const toggleMode = useCallback(
    () =>
      dispatch({
        type: 'setMode',
        mode: state.mode === 'pan' ? 'zoom' : 'pan',
      }),
    [state.mode],
  );
  const reset = useCallback(() => dispatch({ type: 'reset' }), []);
  const zoomBy = useCallback(
    (delta: number) => dispatch({ type: 'zoom', delta, cx: 0, cy: 0 }),
    [],
  );

  return {
    state,
    transform,
    setMode,
    toggleMode,
    reset,
    zoomBy,
    bind: { onPointerDown, onPointerMove, onPointerUp, onWheel },
  };
}
