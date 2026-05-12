/**
 * Deterministic UUID-format id derived from a numeric seed.
 *
 * `likeToggleParamsSchema` (and other Kudos id validators) enforces
 * `z.string().uuid()`, so even the mock corpus MUST emit canonical
 * 8-4-4-4-12 hex ids — otherwise `POST /api/kudos/:id/like` rejects
 * the toggle with a 400 and the optimistic heart rolls back.
 *
 * Format: `00000000-0000-4000-8000-<seed hex padded to 12>` — a valid
 * v4 UUID (version nibble `4`, variant nibble `8`).
 *
 * Lives in its own module (no `'server-only'`) so vitest + browser-side
 * helpers can import it freely; the server-only mock-data corpus
 * re-exports it transitively.
 */
export function mockKudosId(seed: number): string {
  const tail = seed.toString(16).padStart(12, '0').slice(-12);
  return `00000000-0000-4000-8000-${tail}`;
}
