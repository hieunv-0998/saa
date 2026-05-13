/**
 * Deterministic UUID-format ids derived from numeric seeds.
 *
 * `likeToggleParamsSchema`, `kudosCreateSchema.recipientId`, and other
 * id validators enforce `z.string().uuid()`, so even the mock corpus
 * MUST emit canonical 8-4-4-4-12 hex ids — otherwise downstream API
 * calls (`POST /api/kudos/:id/like`, `POST /api/kudos`) reject the
 * request with a 400 and the optimistic UI rolls back.
 *
 * Each helper emits a valid v4 UUID (version nibble `4`, variant
 * nibble `8`) with a kind-discriminator prefix so a stray
 * `mockKudosId(7)` and `mockUserId(7)` never collide:
 *
 *   - kudos id      → `00000000-0000-4000-8000-<seed>`
 *   - user id       → `00000001-0000-4000-8000-<seed>`
 *   - image id      → `00000002-0000-4000-8000-<a*1000+b>`
 *   - hashtag id    → `00000003-0000-4000-8000-<seed>`
 *   - department id → `00000004-0000-4000-8000-<seed>`
 *
 * Lives in its own module (no `'server-only'`) so vitest + browser-side
 * helpers can import it freely; the server-only mock-data corpus
 * re-exports it transitively.
 */

function uuid(prefix: string, tailSource: number): string {
  const tail = tailSource.toString(16).padStart(12, '0').slice(-12);
  return `${prefix}-0000-4000-8000-${tail}`;
}

export function mockKudosId(seed: number): string {
  return uuid('00000000', seed);
}

export function mockUserId(seed: number): string {
  return uuid('00000001', seed);
}

/**
 * Pack two seeds into a single id-slot so `mockImageId(seed, i)` (kudos
 * index + image position) generates distinct ids across the whole
 * mock-data corpus. `mock-data.ts` uses `mockImageId(seed, i)` for each
 * of up to 5 images attached to kudos `seed`.
 */
export function mockImageId(seedA: number, seedB: number): string {
  return uuid('00000002', seedA * 1000 + seedB);
}

export function mockHashtagId(seed: number): string {
  return uuid('00000003', seed);
}

export function mockDepartmentId(seed: number): string {
  return uuid('00000004', seed);
}
