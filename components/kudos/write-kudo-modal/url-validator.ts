/**
 * URL validator for the toolbar's `C.5_link` prompt (US4 Scenario 5).
 *
 * **Allowlist** — `http:` / `https:` ONLY. Every other scheme falls
 * through to `{ ok: false }` so the prompt keeps an inline error
 * rather than inserting a smuggled URL. Constitution §IV XSS:
 *
 *   - `javascript:alert(1)`  → rejected (XSS classic)
 *   - `data:text/html,...`   → rejected (rendered-as-HTML smuggle)
 *   - `vbscript:msgbox(1)`   → rejected (legacy IE vector)
 *   - `file:///etc/passwd`   → rejected (local-resource exfiltration)
 *   - `mailto:` / `tel:`     → rejected (out of scope for v1; a Kudos
 *                              shouldn't initiate native protocol
 *                              handlers without explicit product sign-off)
 *
 * Malformed inputs (`new URL()` throws) are also rejected. The
 * `reason` discriminator is the i18n key the prompt's inline error
 * looks up (`kudosBoard.writeDialog.errors.urlInvalid`).
 *
 * Pure module — safe to import from both server and client. The
 * `tiptapDocToMarkdown` serializer in `lib/kudos/markdown.ts` shares
 * the same allowlist for the read-side guarantee.
 */

export type ValidateUrlResult =
  | { ok: true; url: string }
  | { ok: false; reason: 'missing_scheme' | 'banned_scheme' | 'malformed' };

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

export function validateUrl(input: unknown): ValidateUrlResult {
  if (typeof input !== 'string') {
    return { ok: false, reason: 'malformed' };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: 'malformed' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'malformed' };
  }

  // `new URL("//example.com")` throws TypeError without a base — good.
  // `new URL("example.com")` also throws — also good, that's an
  // unprefixed bare hostname which the spec wants rejected so the user
  // explicitly types https://.

  if (!parsed.protocol) {
    return { ok: false, reason: 'missing_scheme' };
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return { ok: false, reason: 'banned_scheme' };
  }
  return { ok: true, url: parsed.toString() };
}
