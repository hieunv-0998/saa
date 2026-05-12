import { describe, expect, it } from 'vitest';
import { validateUrl } from './url-validator';

describe('validateUrl — allowed (http/https)', () => {
  it('accepts https://', () => {
    const r = validateUrl('https://sun-asterisk.com');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.url).toBe('https://sun-asterisk.com/');
  });

  it('accepts http://', () => {
    const r = validateUrl('http://example.com/path?q=1');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.url).toBe('http://example.com/path?q=1');
  });

  it('trims leading/trailing whitespace before parsing', () => {
    const r = validateUrl('   https://example.com   ');
    expect(r.ok).toBe(true);
  });
});

describe('validateUrl — XSS banned schemes (constitution §IV)', () => {
  // Each case is a real-world XSS / smuggle vector. If `validateUrl`
  // ever accepts one of these, an attacker can inject a working
  // exploit through the toolbar's Link prompt.
  const cases: Array<[string, string]> = [
    ['javascript:alert(1)', 'javascript scheme'],
    ['JavaScript:alert(1)', 'mixed-case javascript scheme'],
    ['  JAVASCRIPT:alert(1)  ', 'uppercase + whitespace'],
    ['data:text/html,<script>alert(1)</script>', 'data: HTML'],
    ['vbscript:msgbox(1)', 'vbscript'],
    ['file:///etc/passwd', 'file:// local exfiltration'],
    ['mailto:user@example.com', 'mailto (out of scope v1)'],
    ['tel:+84-90-000-0000', 'tel (out of scope v1)'],
  ];
  for (const [input, label] of cases) {
    it(`rejects ${label}`, () => {
      const r = validateUrl(input);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toBe('banned_scheme');
    });
  }
});

describe('validateUrl — malformed inputs', () => {
  it('rejects the empty string', () => {
    const r = validateUrl('');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('malformed');
  });

  it('rejects whitespace-only', () => {
    const r = validateUrl('   ');
    expect(r.ok).toBe(false);
  });

  it('rejects a bare hostname (forces explicit scheme)', () => {
    // `new URL("example.com")` throws — good. The spec wants users to
    // explicitly type https:// rather than guessing the protocol.
    const r = validateUrl('example.com');
    expect(r.ok).toBe(false);
  });

  it('rejects protocol-relative `//example.com`', () => {
    const r = validateUrl('//example.com');
    expect(r.ok).toBe(false);
  });

  it('rejects non-string inputs', () => {
    expect(validateUrl(null).ok).toBe(false);
    expect(validateUrl(undefined).ok).toBe(false);
    expect(validateUrl(42).ok).toBe(false);
    expect(validateUrl({}).ok).toBe(false);
  });
});
