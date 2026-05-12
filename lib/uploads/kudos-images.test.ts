import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  ACCEPTED_MIME_TYPES,
  IMAGE_MAX_BYTES,
  detectImageFormat,
} from './kudos-images';

const JPEG_SIG = new Uint8Array([0xff, 0xd8, 0xff]);
const PNG_SIG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const NOT_AN_IMAGE = new Uint8Array([0x4d, 0x5a]); // MZ — PE/.exe header

describe('ACCEPTED_MIME_TYPES', () => {
  it('only allows image/jpeg and image/png (spec FR-009)', () => {
    expect([...ACCEPTED_MIME_TYPES]).toEqual(['image/jpeg', 'image/png']);
  });
});

describe('IMAGE_MAX_BYTES', () => {
  it('is 10 MiB (plan.md OQ-P5)', () => {
    expect(IMAGE_MAX_BYTES).toBe(10 * 1024 * 1024);
  });
});

describe('detectImageFormat — magic-byte sniff', () => {
  it('accepts a real JPEG signature for image/jpeg', () => {
    expect(detectImageFormat('image/jpeg', JPEG_SIG)).toBe('jpg');
  });

  it('accepts a real PNG signature for image/png', () => {
    expect(detectImageFormat('image/png', PNG_SIG)).toBe('png');
  });

  it('rejects an MZ-prefixed .exe pretending to be a PNG (MIME spoof)', () => {
    expect(detectImageFormat('image/png', NOT_AN_IMAGE)).toBeNull();
  });

  it('rejects a JPEG signature for image/png (cross-type smuggle)', () => {
    expect(detectImageFormat('image/png', JPEG_SIG)).toBeNull();
  });

  it('rejects a PNG signature for image/jpeg (cross-type smuggle)', () => {
    expect(detectImageFormat('image/jpeg', PNG_SIG)).toBeNull();
  });

  it('rejects unknown MIME types regardless of signature', () => {
    expect(detectImageFormat('application/pdf', JPEG_SIG)).toBeNull();
    expect(detectImageFormat('video/mp4', PNG_SIG)).toBeNull();
    expect(detectImageFormat('text/plain', PNG_SIG)).toBeNull();
  });

  it('rejects empty buffers', () => {
    expect(detectImageFormat('image/png', new Uint8Array(0))).toBeNull();
  });

  it('rejects buffers shorter than the signature length', () => {
    expect(
      detectImageFormat('image/png', new Uint8Array([0x89, 0x50])),
    ).toBeNull();
  });
});
