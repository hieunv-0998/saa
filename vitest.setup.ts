import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// ---------------------------------------------------------------------------
// jsdom polyfills for ProseMirror (used by TipTap in `RichTextEditor`).
//
// ProseMirror's `coordsAtPos` calls `getClientRects()` on text nodes and
// `getBoundingClientRect()` on Range objects to position the cursor on
// scroll. jsdom does NOT implement either, so any test that types into
// a TipTap editor crashes with `target.getClientRects is not a function`.
//
// These stubs return zero-sized DOMRects at the origin — enough to keep
// ProseMirror's scroll-into-view logic happy in tests. The values are
// not meaningful (jsdom has no layout) but they make the call sites
// stop throwing.
// ---------------------------------------------------------------------------

if (typeof window !== 'undefined') {
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = function () {
      return [] as unknown as DOMRectList;
    };
  }
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = function () {
      return {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        toJSON: () => ({}),
      } as DOMRect;
    };
  }
  // Text nodes need getClientRects too — patch Element as a catch-all.
  if (!Element.prototype.getClientRects) {
    Element.prototype.getClientRects = function () {
      return [] as unknown as DOMRectList;
    };
  }
}
