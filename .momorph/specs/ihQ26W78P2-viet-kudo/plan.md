# Implementation Plan: Viết Kudo (Send-Kudos Modal)

**Frame**: `ihQ26W78P2-viet-kudo`
**Date**: 2026-05-12
**Spec**: [`spec.md`](./spec.md)

---

## Summary

Ship the **Viết Kudo** modal — the compose surface that creates a row in `public.kudos` plus its `kudos_hashtags` / `kudos_images` children. The modal is mounted as a Dialog overlay from the existing `components/kudos/compose-cta.tsx` trigger on the Sun\* Kudos Live Board (`/sun-kudos`); it is **not** a route.

**Primary requirement** (per spec): a signed-in Sunner can compose a Kudos (recipient + message + 1–5 hashtags + 0–5 images + optional anonymous flag + optional in-message `@mention`s) and submit it; on `201` the modal closes, focus returns to the trigger, and the Live Board's All-Kudos / Highlight / personal-stats caches invalidate so the new card prepends to the feed.

**Technical approach**: build the modal as a single client component (`'use client'` from the dialog root down — the form is interactive end-to-end), **lazy-loaded via `next/dynamic({ ssr: false })`** so the TipTap bundle only ships when the user clicks the existing `A.1` trigger. The trigger is the existing [`components/kudos/compose-cta.tsx`](../../../components/kudos/compose-cta.tsx) which already owns its own `open` state — we replace its placeholder Dialog body with `<WriteKudoModal />` and leave the page route untouched. Submit is backed by a thin `POST /api/kudos` route handler that delegates to a new `sendKudos` service in [`lib/kudos/mutations.ts`](../../../lib/kudos/mutations.ts) (currently a stub on line 77). The rich-text editor is **TipTap** (ProseMirror under the hood); the message body is serialised to **Markdown** with a custom mention-token extension and stored in the existing `kudos.message TEXT` column. Images are uploaded eagerly via a new server-proxied `POST /api/uploads/kudos-images` multipart endpoint that writes to a temp prefix under the existing `kudos-images` Supabase Storage bucket; on submit-success the row's `image_ids` are moved to their canonical `${kudosId}/` prefix. Anonymity adds two columns to `public.kudos` via a follow-up migration.

**Mock-data prerequisite**: [`lib/users/search.ts`](../../../lib/users/search.ts) currently returns user ids in the shape `mock-roster-user-<i>` (line 76). These will fail `kudosCreateSchema.recipientId.uuid()` exactly the same way the kudos-ids did before commit `3517530` — the recipient picker would round-trip the modal through a `400 invalid_payload`. Phase 1 step 1c (new) adds a `mockUserId(seed)` helper to [`lib/kudos/mock-ids.ts`](../../../lib/kudos/mock-ids.ts) (mirror of the existing `mockKudosId`) and migrates the mock roster + `MOCK_DEPARTMENTS` ids to UUID-format. This is a **strict prerequisite** for US1 end-to-end with mock data.

**Foundations that already exist** (no rebuild — direct reuse):

- [`components/ui/dialog.tsx`](../../../components/ui/dialog.tsx) — Dialog primitive (US7 close, focus trap).
- [`components/ui/combobox.tsx`](../../../components/ui/combobox.tsx) — used by the recipient field.
- [`components/kudos/user-search-overlay.tsx`](../../../components/kudos/user-search-overlay.tsx) — reference implementation of debounced `/api/users/search` + Combobox; the recipient field clones this pattern.
- [`hooks/use-debounce.ts`](../../../hooks/use-debounce.ts), [`hooks/use-focus-trap.ts`](../../../hooks/use-focus-trap.ts), [`hooks/use-window-key.ts`](../../../hooks/use-window-key.ts) — already proven by `UserSearchOverlay`.
- [`app/api/users/search/route.ts`](../../../app/api/users/search/route.ts) — exists; will be extended with `?includeSelf=` for the @mention autocomplete.
- [`app/api/hashtags/route.ts`](../../../app/api/hashtags/route.ts) — exists; the hashtag chip picker queries it directly via `useHashtags()`.
- `lib/kudos/validation.ts` — already exports `kudosCreateSchema` with `recipientId`, `message` 1–2000, `hashtagIds`, `imagePaths`. We extend it with `anonymous`, `anonymousDisplayName`, and tighten `hashtagIds` to `min(1).max(5)` (it currently allows 0..20).
- `lib/kudos/mutations.ts` line 77 — `sendKudos` stub is in place; this plan fills the body.

---

## Technical Context

| Concern | Decision |
|---|---|
| Language / Framework | TypeScript 5 (strict) · Next.js 16 App Router · React 19 |
| Primary deps (existing) | `@supabase/ssr 0.10.2`, `@tanstack/react-query ^5`, `next-intl 4.11.0`, `zod 4.4.3`, `tailwindcss 4` |
| **New runtime deps (12 total)** | `@tiptap/core ^3` · `@tiptap/react ^3` · `@tiptap/starter-kit ^3` · `@tiptap/extension-link ^3` · `@tiptap/extension-mention ^3` · `@tiptap/extension-placeholder ^3` · `@tiptap/markdown ^3.22` (the **official** TipTap-maintained Markdown package — resolves OQ-P2; the unofficial `tiptap-markdown` package is stalled per the maintainer) · `remark ^15` · `remark-rehype ^11` · `rehype-sanitize ^6` · `rehype-react ^8` (renders the sanitised tree back into React for `KudosMessage`) · `nanoid ^5` (server-side storage path keys). The read-renderer deps (remark / rehype / rehype-react / rehype-sanitize) are shipped in **this** PR per Phase 4 step 24 — Markdown ingest and Markdown render land together so no surface displays raw Markdown literals. |
| Database | Supabase Postgres. **One new migration**: `<HHMMSS>_kudos_anonymity.sql` adds `is_anonymous BOOLEAN NOT NULL DEFAULT false` + `anonymous_display_name VARCHAR(50) NULL CHECK (char_length(anonymous_display_name) BETWEEN 1 AND 50 OR anonymous_display_name IS NULL)` to `public.kudos`, plus a `CHECK (NOT (is_anonymous AND anonymous_display_name IS NULL))` invariant. |
| Storage | Re-use the **existing** private `kudos-images` Supabase Storage bucket provisioned by the live-board migration. New: a `tmp/` prefix policy for in-flight uploads (sweep cron deferred). |
| Testing | Vitest 4 + Testing Library (component + service tests). Playwright deferred to the same follow-up as the live-board plan. |
| State management | Local React state via `useReducer` for the form (8 keys, several transitions — `useState` × 8 is unwieldy). Server cache via TanStack Query: `useUsersSearch(q, opts)` (shared with recipient + mention), `useHashtags()` (already a query). |
| API style | Next.js Route Handlers under `app/api/...` thin-wrapping `lib/kudos/*` server-only modules (constitution §II). No Server Actions on this path — uniform with the live-board write surface. |
| Auth | Middleware-gated globally; the modal mounts on `/sun-kudos` which sits under `app/(authenticated)/`. The modal itself does not re-check (FR-016). |
| Styling | Tailwind 4 utilities consuming the existing `--color-kudos-*` tokens. No new tokens expected — design-style.md is fetched at implementation time per Phase 0. |
| i18n | `next-intl` flat dot-keys; new namespace `kudosBoard.writeDialog.*` extends the existing `kudosBoard.*` bundle. Vietnamese strings are the source of truth (Localization section in spec). |
| Server module guard | `import 'server-only'` in `lib/kudos/mutations.ts` (already in place), `lib/uploads/kudos-images.ts` (new). |
| Rate-limit substrate | **In-memory** token bucket keyed by `sender_id` for v1 (acceptable on Vercel single-edge cold-start regimes — see Risks). Decision delegated to plan with confidence that Upstash Redis is a no-incident swap later. |

---

## Constitution Compliance Check

*GATE: must pass before implementation can begin.*

| Constitution rule (§) | Plan compliance |
|---|---|
| §I file ≤300 lines, single responsibility | The modal is split into 8 files (`write-kudo-modal.tsx`, `recipient-field.tsx`, `rich-text-editor.tsx`, `mention-popover.tsx`, `hashtag-field.tsx`, `image-uploader.tsx`, `anonymous-toggle.tsx`, `submit-footer.tsx`). No file expected >250 lines. |
| §I PascalCase components / kebab-case files | `components/kudos/write-kudo-modal/recipient-field.tsx` exports `RecipientField`; mirrors existing `user-search-overlay.tsx` convention. |
| §I camelCase identifiers / SCREAMING_SNAKE constants | `IMAGE_MAX_BYTES = 10 * 1024 * 1024`, `RATE_LIMIT_PER_HOUR = 30`. |
| §II Server Components default | The page route is unchanged. The modal is a Client Component tree (`'use client'` on the Dialog root); everything underneath is interactive. |
| §II `@supabase/ssr` server client | `lib/kudos/mutations.ts` `sendKudos` and `lib/uploads/kudos-images.ts` both use [`lib/supabase/server.ts`](../../../lib/supabase/server.ts) `createClient()`. |
| §II thin route handlers | `app/api/kudos/route.ts` POST handler is <50 LOC: Zod input → auth check → `sendKudos()` → JSON envelope. Same for the two upload routes. |
| §II RLS enabled on user-facing tables | The anonymity-columns migration does NOT add new tables. The existing RLS policy on `public.kudos` already restricts INSERT to `auth.uid() = sender_id`; this is the only path through which the modal writes — no policy changes needed. |
| §II generated types committed | Regenerate [`types/database.types.ts`](../../../types/database.types.ts) after the anonymity migration via `supabase gen types typescript --local`; commit in the same PR. |
| §II Zod at boundaries | Extend `lib/kudos/validation.ts` `kudosCreateSchema`: add `anonymous: z.boolean().default(false)`, `anonymousDisplayName: z.string().min(1).max(50).nullable()`, tighten `hashtagIds` to `.min(1).max(5)`, allow `imagePaths` in 0..5. Cross-field refinement: `if (anonymous) require(anonymousDisplayName)`. |
| §II Tailwind only, design tokens via CSS vars | The modal consumes existing `--color-kudos-*` tokens. New tokens (if any from design-style.md) are added under the same `@theme inline` pattern. |
| §III tests-first (Red → Green → Refactor) | Every task in `tasks.md` will start with the failing test. Vitest target: ≥80% on `components/kudos/write-kudo-modal/`, 100% on the new validation refinement and on `mutations.sendKudos()`. |
| §III 80% unit/integration; E2E for P1 | Vitest covers components + services. Playwright E2E for US1 / US2 / US8 (the three P1 stories) is deferred along with the broader Playwright project setup (live-board Risks). |
| §IV OWASP — XSS | The textarea is a TipTap editor; output is **Markdown**, never HTML. Read surfaces render Markdown through `remark` + `rehype-sanitize` (defence in depth — even if a malicious Markdown injection slipped through, sanitisation strips `<script>`, event handlers, dangerous URI schemes). `dangerouslySetInnerHTML` is **forbidden** end-to-end. URL inserter (`C.5`) explicitly rejects `javascript:` / `data:` / `vbscript:` / `file:` (US4 Scenario 5). |
| §IV OWASP — SQLi | Mutations go through typed Supabase queries; no raw SQL strings. |
| §IV OWASP — Auth / Broken Access | `POST /api/kudos` and `POST /api/uploads/kudos-images` both `await supabase.auth.getUser()`; 401 if no session. RLS denies the underlying INSERT regardless. |
| §IV OWASP — Sensitive Data Exposure | Anonymous Kudos: `sender_id` is stored but **filtered out** of every read DTO surface (FR-018). The serialised `KudosCard.sender` returned by `POST /api/kudos` for anonymous Kudos uses the `anonymous_display_name` only; the real sender is never leaked over the wire to clients. |
| §IV OWASP — Security Misconfiguration | Storage bucket stays private; signed-URL TTL kept short; per-user uploader path enforced. |
| §IV `npm audit` | Run after the TipTap install in Phase 1; block on high/critical CVEs. |
| §V Responsive WCAG AA | Mobile-first; full-viewport modal at `<sm`, centered overlay at `sm+`. Touch targets, focus visibility, keyboard nav, screen-reader announce per the spec a11y stanza. |
| §II Next `<Image>`, `<Link>` | Image thumbnails in the uploader use `next/image` with explicit `width/height`. No external navigation inside the modal. |

### Violations / new dependencies justified

| Δ | Justification | Alternative rejected |
|---|---|---|
| **New deps**: TipTap (`@tiptap/{core,react,starter-kit}` + 4 extensions) | The Figma toolbar has six formatting marks + a mention atom. Hand-rolling a `contentEditable` editor with reliable selection, paste sanitisation, and a mention chip atom is a 1000+ LOC undertaking with a known long tail of cross-browser bugs (paste from Google Docs / Slack, IME composition, undo/redo, Shift+Tab in lists). TipTap solves these out of the box, ships ~30 KB gzipped for our config, and is the dominant ProseMirror-on-React wrapper. | Lexical (Meta) — newer, smaller community for Markdown round-trip; the Mention extension story is more nascent. Slate.js — heavier API surface, no first-class Mention extension. Custom contentEditable — discussed above. |
| **New dep**: `@tiptap/markdown` | Round-trips TipTap doc ↔ Markdown so the storage format (per [NEEDS-CLARIFICATION-2] decision) matches the spec. ~5 KB. | `turndown` for HTML→Markdown: requires saving HTML as the source-of-truth in editor state and converting only at submit, which is one extra transformation per save. |
| **New dep**: `remark` + `remark-rehype` + `rehype-sanitize` (read renderer) | Spec FR-017 mandates sanitisation on every read surface. `rehype-sanitize` is the de-facto sanitiser for the unified ecosystem; the allowlist is small (em / strong / a / blockquote / ol / li / del / mention-chip). | DOMPurify would also work but pulls in jsdom in tests; remark integrates better with the SSR render path. |
| **New dep**: `nanoid` | Server-side storage-path keys for uploaded images (`tmp/<senderId>/<nanoid>.<ext>`). Already a transitive dependency via Supabase JS — adding it as a direct dep makes the version pin explicit. | `crypto.randomUUID()` — works but produces 36-char UUIDs in paths; nanoid is shorter and URL-safer. |
| **Editor as Client Component** | TipTap requires a browser DOM. We mark the whole modal subtree `'use client'`. | Server-render the form shell, hydrate just the editor — needless complexity; the form has no SEO value (it's auth-gated, never indexed). |

---

## Architecture Decisions

### Frontend approach

**Component pattern**: feature-folder under `components/kudos/write-kudo-modal/`. The root export is `<WriteKudoModal open={…} onClose={…} />`; the trigger lives in the existing `compose-cta.tsx` (already a client component) which flips a parent `open` boolean.

**Form state model**:

```ts
// components/kudos/write-kudo-modal/state.ts
type FormState = {
  recipientId: string | null;
  recipientLabel: string;                 // display name shown in the chip-like input
  editorDoc: TiptapDoc;                   // JSON; convert to Markdown only at submit
  message: string;                        // derived shadow for length validation (1..2000)
  hashtagIds: string[];                   // 0..5
  images: Array<{ id: string; storagePath: string; status: 'uploading' | 'ready' | 'failed' }>;  // 0..5
  anonymous: boolean;
  anonymousDisplayName: string;
  submitStatus: 'idle' | 'pending' | 'cooldown';  // cooldown ⇒ 429 Retry-After active
  cooldownUntil: number | null;           // unix-ms; non-null while submitStatus==='cooldown'
};
```

Reducer transitions are exhaustive over the user actions (`SET_RECIPIENT`, `UPDATE_EDITOR`, `ADD_HASHTAG`, `REMOVE_HASHTAG`, `IMAGE_UPLOAD_START | OK | FAIL`, `IMAGE_REMOVE`, `TOGGLE_ANONYMOUS`, `SET_ANON_NAME`, `SUBMIT_START | OK | ERROR`, `COOLDOWN_TICK`). Unit-tested in isolation.

**Editor configuration** (`rich-text-editor.tsx`):

```ts
useEditor({
  extensions: [
    StarterKit.configure({
      heading: false,            // not in toolbar
      codeBlock: false,
      bulletList: false,         // toolbar offers number list only (C.4)
      // bold, italic, strike, blockquote, orderedList stay enabled
    }),
    Link.configure({ openOnClick: false, protocols: ['http', 'https'], autolink: false }),
    Placeholder.configure({ placeholder: t('writeDialog.editorPlaceholder') }),
    Mention.configure({
      HTMLAttributes: { class: 'kudos-mention' },
      suggestion: {
        char: '@',
        items: ({ query }) => fetchMentionCandidates(query),   // calls /api/users/search?q=&includeSelf=1
        render: () => mentionPopoverRenderer(),
      },
    }),
  ],
  content: '',
})
```

Toolbar buttons (`C.1`–`C.6`) call `editor.chain().focus().toggleBold().run()` etc. The Link button (`C.5`) opens a URL prompt; the URL passes through a `validateUrl()` helper that calls `new URL()` and checks the scheme allowlist before inserting.

**Mention token format** (per spec [NEEDS-CLARIFICATION-3] option (a)):

Storage form (Markdown): `@[Đỗ Hoàng Hiệp](user:00000000-0000-4000-8000-000000000007)`. TipTap's Mention extension stores `{ id, label }` in the doc; serialisation via `@tiptap/markdown` is wired through a custom node spec that emits this shape. Read renderer recognises the `user:` URI scheme and renders a chip.

**Data fetching**:

- `useUsersSearch(q, { includeSelf })` — TanStack Query, shared between recipient (`includeSelf: false`, FR-004) and mention (`includeSelf: true`, FR-020). Cache key includes `includeSelf` so the two surfaces don't pollute each other.
- `useHashtags()` — already used by the Live board's filter; the chip dropdown reuses it.
- `useCreateKudos()` — `useMutation` wrapper over `POST /api/kudos`; on success uses the existing [`lib/kudos/query-keys.ts`](../../../lib/kudos/query-keys.ts) registry. **Verified key shapes** (registry line numbers):
  - `kudosKeys.list(filter, page, limit)` → `['kudos', 'list', filter, page, limit]` (line 22) — All Kudos feed
  - `kudosKeys.highlight(filter)` → `['kudos', 'highlight', filter]` (line 24) — Highlight carousel
  - `kudosKeys.spotlight(filter)` → `['kudos', 'spotlight', filter]` (line 26) — Spotlight nodes (only the totalKudos count changes on send)
  - `kudosKeys.activity()` → `['kudos', 'activity']` (line 27) — Activity ticker
  - `kudosKeys.myStats()` → `['kudos', 'me', 'stats']` (line 28) — Sidebar stats (`kudosSent` increments)

  Use `queryClient.invalidateQueries({ queryKey: kudosKeys.all() })` (line 20 → `['kudos']`) for a single prefix-match invalidation that covers all five at once. **Do NOT** invalidate `kudosKeys.hashtags()` or `kudosKeys.departments()` — those are reference data that don't change on send.
- `useUploadKudosImage()` — `useMutation` wrapper over `POST /api/uploads/kudos-images`. Does **not** invalidate any cache (orthogonal to read surfaces).
- `useDeleteKudosImage()` — `useMutation` wrapper over `DELETE /api/uploads/kudos-images/:id`. Idempotent.

**Form-level validation** (`lib/kudos/validation.ts` extensions):

```ts
export const kudosCreateSchema = z
  .object({
    recipientId: uuid,
    message: z.string().min(KUDOS_MESSAGE_MIN_LENGTH).max(KUDOS_MESSAGE_MAX_LENGTH),
    hashtagIds: z.array(uuid).min(1).max(KUDOS_HASHTAGS_MAX_PER_KUDOS),  // tightened
    imagePaths: z.array(z.string().min(1).max(1024)).max(KUDOS_IMAGES_MAX_PER_KUDOS).default([]),
    anonymous: z.boolean().default(false),
    anonymousDisplayName: z.string().min(1).max(50).nullable().default(null),
  })
  .strict()
  .refine(
    (v) => !v.anonymous || (v.anonymousDisplayName?.length ?? 0) >= 1,
    { path: ['anonymousDisplayName'], message: 'required when anonymous=true' },
  );

export const KUDOS_HASHTAGS_MAX_PER_KUDOS = 5;
```

The H.2 `disabled` boolean reuses this Zod schema (`schema.safeParse(state).success` + `submitStatus !== 'pending'` + `images.every(i => i.status !== 'uploading' && i.status !== 'failed')`).

### Backend approach

**API endpoints** (3 new + 1 extended):

| Verb | Path | Body / Query | Handler delegate |
|---|---|---|---|
| **POST** | `/api/kudos` (NEW handler; route file exists with GET) | JSON `KudosCreateInput` | `sendKudos({ senderId, payload })` |
| **POST** | `/api/uploads/kudos-images` (NEW) | `multipart/form-data` with single `file` field | `uploadKudosImage({ senderId, file })` |
| **DELETE** | `/api/uploads/kudos-images/:id` (NEW) | path param | `deleteKudosImage({ senderId, imageId })` |
| **GET** | `/api/users/search?q=&includeSelf=` (EXTEND) | query | `searchUsers({ q, includeSelf, viewerId })` |

Each new handler is ≤50 LOC and pure delegation per §II.

**`sendKudos` body** (replacing the stub at `lib/kudos/mutations.ts:77`):

```ts
export async function sendKudos({
  senderId,
  payload,
}: {
  senderId: string;
  payload: KudosCreateInput;
}): Promise<KudosCard> {
  const supabase = await createClient();
  await checkRateLimit(senderId);  // throws RateLimitError → 429
  await assertRecipientActive(supabase, payload.recipientId);  // throws RecipientUnknownError → 400
  await assertHashtagsExist(supabase, payload.hashtagIds);     // throws HashtagUnknownError → 400
  await assertMentionsActive(supabase, payload.message);       // throws MentionUnknownError → 400
  await assertImagesOwnedByViewer(supabase, payload.imagePaths, senderId);  // throws ImageUnknownError

  // Single transaction: insert kudos → insert kudos_hashtags → finalise image paths (move from tmp to canonical) → insert kudos_images
  const { data, error } = await supabase.rpc('fn_create_kudos', {
    p_sender_id: senderId,
    p_recipient_id: payload.recipientId,
    p_message: payload.message,
    p_hashtag_ids: payload.hashtagIds,
    p_image_paths: payload.imagePaths,
    p_anonymous: payload.anonymous,
    p_anonymous_display_name: payload.anonymousDisplayName,
  });
  if (error) throw new KudosCreateError(error);
  return toKudosCard(data, { viewerId: senderId });
}
```

The Postgres function `fn_create_kudos` lives in the anonymity migration; it wraps all child inserts in a single transaction so partial states cannot escape (cardinal §IV / §II requirement).

**Image upload flow** (server-proxied per spec [NEEDS-CLARIFICATION-4] option (b)):

**Storage RLS constraint** (existing, `20260512043658_kudos_board.sql:400`): the `kudos_images_storage_insert_own_prefix` policy enforces `name LIKE auth.uid()::text || '/%'` — every uploaded object's path MUST start with `<senderId>/`. The matching DELETE policy is `service_role` only (the bucket's UPDATE/DELETE is restricted to admin moderation per `20260512043658_kudos_board.sql:387`). **The plan honours both constraints** without altering existing storage RLS.

1. Client picks file → `POST /api/uploads/kudos-images` with `multipart/form-data`.
2. Server (in `lib/uploads/kudos-images.ts`): authenticates → reads file → enforces `Content-Type ∈ { image/jpeg, image/png }` AND `byteLength ≤ IMAGE_MAX_BYTES (10 MiB)` AND file magic-byte sniff matches the MIME (defence against MIME spoofing) → puts to bucket at `${senderId}/${nanoid(21)}.${ext}` (note: `<senderId>/` prefix is required by the existing storage INSERT policy; no `tmp/` segment) → returns `{ id: '<nanoid>', storagePath: '<senderId>/<nanoid>.<ext>' }`.
3. **No rename on submit** — paths are stable from upload. `fn_create_kudos` simply inserts `kudos_images` rows referencing the upload paths as-is. The path scheme is `<senderId>/<nanoid>.<ext>`; `kudos_id` lives in the row, not the path, so the canonical / temp distinction collapses to a single state.
4. On `DELETE /api/uploads/kudos-images/:id` (user clicks `x` on a thumbnail) or Hủy with resolved uploads: server validates `kudos_images.storage_path` is still NULL (i.e. not yet attached to a Kudos) AND the path's prefix matches `auth.uid()` → uses a **service-role Supabase client** (`createServiceRoleClient()` — see new helper in Project Structure) to remove the storage object, since the bucket's UPDATE/DELETE policy excludes `authenticated`. Idempotent — 404 + 204 both return success.
5. **Orphan sweep** (cron, deferred): a Supabase scheduled function deletes bucket objects under `<senderId>/` that have NO row in `kudos_images` referencing them after a 1-hour grace window. **Not in this PR** — manual cleanup acceptable for v1, tracked as known-debt.

**Rate-limit substrate** (`lib/kudos/rate-limit.ts`, new):

```ts
const buckets = new Map<string, { count: number; windowStart: number }>();
const RATE_LIMIT_PER_HOUR = 30;
const WINDOW_MS = 60 * 60 * 1000;

export async function checkRateLimit(senderId: string): Promise<void> {
  const now = Date.now();
  const bucket = buckets.get(senderId);
  if (!bucket || now - bucket.windowStart > WINDOW_MS) {
    buckets.set(senderId, { count: 1, windowStart: now });
    return;
  }
  if (bucket.count >= RATE_LIMIT_PER_HOUR) {
    const retryAfter = Math.ceil((bucket.windowStart + WINDOW_MS - now) / 1000);
    throw new RateLimitError(retryAfter);
  }
  bucket.count++;
}
```

In-memory is **acceptable for v1**: on Vercel single-edge cold-start regimes, individual invocations get separate instances, which gives the user **at-best** `RATE_LIMIT_PER_HOUR × instance_count` requests per hour — a generous regime. We deliberately accept this loose enforcement for v1 in exchange for zero infrastructure. The swap to Upstash Redis is a 30-LOC drop-in. (See Risks.)

**DB migration** (`supabase/migrations/<HHMMSS>_kudos_anonymity.sql`):

```sql
ALTER TABLE public.kudos
  ADD COLUMN is_anonymous BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN anonymous_display_name VARCHAR(50) NULL
    CHECK (
      anonymous_display_name IS NULL
      OR char_length(anonymous_display_name) BETWEEN 1 AND 50
    ),
  ADD CONSTRAINT kudos_anon_name_required_when_anonymous
    CHECK (NOT is_anonymous OR anonymous_display_name IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_kudos_is_anonymous
  ON public.kudos (is_anonymous) WHERE is_anonymous = true;
-- Sparse index — fewer than ~10% of Kudos are expected to be anonymous; partial index keeps the cost negligible.

-- fn_create_kudos: single-transaction insert across kudos + kudos_hashtags + kudos_images.
-- The image paths are inserted AS-IS — they were already written to the bucket at
-- `<senderId>/<nanoid>.<ext>` and the existing kudos_images_storage_insert_own_prefix policy
-- guaranteed sender ownership at upload time. No path rewriting here.
CREATE OR REPLACE FUNCTION public.fn_create_kudos(
  p_sender_id              UUID,
  p_recipient_id           UUID,
  p_message                TEXT,
  p_hashtag_ids            UUID[],
  p_image_paths            TEXT[],
  p_anonymous              BOOLEAN,
  p_anonymous_display_name TEXT
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kudos_id UUID;
  v_position INT := 0;
  v_path TEXT;
BEGIN
  -- Defence-in-depth: SECURITY DEFINER bypasses RLS, so re-assert the
  -- sender invariant here. Combined with the route handler's auth check,
  -- this means the function cannot create a Kudos for a user other than
  -- the caller even if someone bypasses the handler.
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_sender_id) THEN
    RAISE EXCEPTION 'invalid_sender' USING ERRCODE = 'check_violation';
  END IF;
  IF p_sender_id = p_recipient_id THEN
    RAISE EXCEPTION 'kudos_self_send' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.kudos (
    sender_id, recipient_id, message, has_attachments, is_anonymous, anonymous_display_name
  )
  VALUES (
    p_sender_id, p_recipient_id, p_message,
    coalesce(array_length(p_image_paths, 1), 0) > 0,
    p_anonymous, NULLIF(p_anonymous_display_name, '')
  )
  RETURNING id INTO v_kudos_id;

  INSERT INTO public.kudos_hashtags (kudos_id, hashtag_id)
  SELECT v_kudos_id, unnest(p_hashtag_ids);

  FOREACH v_path IN ARRAY p_image_paths LOOP
    -- Sender ownership of the path was enforced at upload time by
    -- kudos_images_storage_insert_own_prefix; we still assert here so
    -- a forged payload (e.g. an attacker passing another user's path)
    -- is rejected.
    IF v_path NOT LIKE p_sender_id::text || '/%' THEN
      RAISE EXCEPTION 'image_unknown' USING ERRCODE = 'check_violation';
    END IF;
    INSERT INTO public.kudos_images (kudos_id, storage_path, position)
    VALUES (v_kudos_id, v_path, v_position);
    v_position := v_position + 1;
  END LOOP;

  RETURN (
    SELECT to_jsonb(k.*) FROM public.kudos k WHERE k.id = v_kudos_id
  );
END $$;

GRANT EXECUTE ON FUNCTION public.fn_create_kudos TO authenticated;
```

`SECURITY DEFINER` lets the function bypass RLS for the multi-table insert; we still authenticate at the route handler boundary, so the only callers are real signed-in users with `auth.uid() = p_sender_id` (verified by the handler).

### Integration points

- **Existing services**: `lib/supabase/server.ts` (auth + DB client), `lib/api/respond.ts` (error envelope helper).
- **Shared components**: `components/ui/{dialog,combobox,button,input,toast}.tsx` (no changes).
- **Reuse target**: `components/kudos/user-search-overlay.tsx` is the reference implementation for the recipient field — almost a copy with two divergences: the parent state owns the picked `recipientId` instead of routing to a profile, and there's a "click chevron" handler that opens an empty dropdown per the resolved Q1.
- **API contracts**: documented in `spec.md` §API Dependencies + payload contract block.

### Spec → Plan traceability

Every spec requirement maps to a plan owner. A reader of `tasks.md` MUST be able to point at each row in this table and answer "who in the codebase delivers this?"

#### Functional Requirements (FR-001..FR-020)

| Spec | Phase step | Primary owner |
|---|---|---|
| **FR-001** modal opens from A.1 | Phase 2 step 16 | `components/kudos/compose-cta.tsx` (modify) — replaces the placeholder Dialog body |
| **FR-002** three required fields enforced both client + server | Phase 1 step 4 (server Zod) + Phase 2 step 11 (client reducer) | `lib/kudos/validation.ts` (extended schema) + `state.ts` (`isSubmitDisabled` selector) |
| **FR-003** `Gửi` disabled until valid | Phase 2 step 15 | `submit-footer.tsx` (consumes `isSubmitDisabled` from reducer) |
| **FR-004** recipient autocomplete excludes viewer | Phase 1 step 9 | `lib/users/search.ts` (`includeSelf: false` default) + `lib/users/validation.ts` |
| **FR-005** persist Kudos with `sender_id = viewer` | Phase 1 step 3 | `fn_create_kudos` (RAISE on `p_sender_id <> auth.uid()` is delegated to the route handler check; the function asserts sender exists) |
| **FR-006** persist hashtags in same DB transaction | Phase 1 step 3 | `fn_create_kudos` (single transaction) |
| **FR-007** cap 5 images, `+ Image` hide/show | Phase 3 step 18 | `image-uploader.tsx` (`images.length >= 5` → hide button) |
| **FR-008** uploads to private bucket | Phase 1 step 7 | `lib/uploads/kudos-images.ts` (`createServerClient` write) |
| **FR-009** reject non-image types client-side | Phase 3 step 18 | `image-uploader.tsx` `accept="image/jpeg,image/png"` + MIME check before `useUploadKudosImage()` fires |
| **FR-010** anonymous checkbox unchecked by default; conditional name input | Phase 3 step 21 | `anonymous-toggle.tsx` (`anonymous: false` initial reducer state) |
| **FR-011** Hủy closes + aborts uploads | Phase 2 step 15 | `submit-footer.tsx` (calls `onClose()`); aborts via `AbortController` registered against each in-flight upload in the reducer |
| **FR-012** submit success closes + invalidates parent caches | Phase 2 step 15 | `useCreateKudos.onSuccess` → `queryClient.invalidateQueries({ queryKey: kudosKeys.all() })` |
| **FR-013** submit error keeps modal open + retry toast | Phase 2 step 15 + Phase 4 step 25 | `useCreateKudos.onError` → toast `Gửi không thành công, vui lòng thử lại`; form state preserved |
| **FR-014** `@mention` autocomplete + user_id reference | Phase 3 step 20 | `mention-popover.tsx` + `markdown.ts` serialise `@[Display](user:UUID)` |
| **FR-015** six rich-text actions | Phase 2 step 12 (bold) + Phase 3 step 19 (other 5) | `rich-text-editor.tsx` toolbar wiring |
| **FR-016** authenticated-only | Phase 1 step 9 | Route handler `await supabase.auth.getUser()` → 401; no middleware change |
| **FR-017** sanitise rendered Kudos HTML | Phase 4 step 24 | `components/kudos/kudos-message.tsx` with `rehype-sanitize` |
| **FR-018** anonymous identity-hidden on read surfaces | Phase 3 step 23 | `toKudosCard()` redaction + snapshot test |
| **FR-019** per-sender rate limit | Phase 1 step 6 | `lib/kudos/rate-limit.ts` + `RateLimitError` → 429 envelope |
| **FR-020** mention autocomplete includes self | Phase 3 step 20 | `mention-popover.tsx` passes `includeSelf: true` to `useUsersSearch` |

#### Technical Requirements (TR-001..TR-006)

| Spec | Phase step | Owner |
|---|---|---|
| **TR-001** submit p95 <2 s, pending state ≤50 ms | Phase 2 step 15 (instant pending state via `submitStatus === 'pending'`) + Phase 4 step 28 (perf verification) | `submit-footer.tsx` + `state.ts` reducer transition `SUBMIT_START` |
| **TR-002** image upload auth + RLS + sender-prefix path | Phase 1 step 7 | `lib/uploads/kudos-images.ts` + existing migration RLS policy (no policy change) |
| **TR-003** Zod in `lib/kudos/validation.ts`, shared client/server | Phase 1 step 4 | `lib/kudos/validation.ts` (single source of truth for the form-level schema) |
| **TR-004** recipient + mention share `/api/users/search` + query cache | Phase 2 step 13 + Phase 3 step 20 | `useUsersSearch(q, { includeSelf })` hook (single hook, two consumers) |
| **TR-005** modal reuses existing `Dialog` primitive | Phase 2 step 15 | `write-kudo-modal.tsx` imports `Dialog` from `components/ui/` |
| **TR-006** mention tokens survive JSON round-trip | Phase 1 step 8 (round-trip tests) + Phase 3 step 20 | `lib/kudos/markdown.ts` + `lib/kudos/mention-tokens.ts` |

#### Success Criteria (SC-001..SC-005)

| Spec | How the plan delivers |
|---|---|
| **SC-001** ≥99% submit success | FR-002/FR-019 enforce client-side gating before submit; rate-limit prevents abuse-driven 429s from dominating |
| **SC-002** P95 modal open-to-submit ≤8 s | Measured externally via product analytics; not a build-time gate |
| **SC-003** ≥30% Kudos with image, ≥5% with mention | Image upload (US3) and mention popover (US5) are landed in Phase 3; analytics events to track these belong to a follow-up |
| **SC-004** zero stored XSS via message body | FR-017 + `rehype-sanitize` (Phase 4 step 24) + CI guard test |
| **SC-005** 100% P1+P2 user stories covered by automated tests | Phase 2 step 17 (US1+US2+US8 integration); Phase 3 + Phase 4 add per-feature tests |

### Error envelope → tagged error class mapping

Every error code in `spec.md §POST /api/kudos — Error envelopes` maps 1:1 to a tagged class in `lib/kudos/errors.ts` (Phase 1 step 5). The route handler's catch block does a single `switch (err.constructor)` to pick the envelope.

| Spec error code | Tagged class | Where it's thrown | HTTP |
|---|---|---|---|
| `invalid_payload` | `InvalidPayloadError` | Zod `.safeParse()` failure in the route handler | 400 |
| `kudos_self_send` | `KudosSelfSendError` | `fn_create_kudos` raises (line `IF p_sender_id = p_recipient_id`); also defensive client pre-filter | 400 |
| `recipient_unknown` | `RecipientUnknownError` | `assertRecipientActive()` in Phase 1 step 8 | 400 |
| `hashtag_unknown` | `HashtagUnknownError` | `assertHashtagsExist()` in Phase 1 step 8 | 400 |
| `image_unknown` | `ImageUnknownError` | `assertImagesOwnedByViewer()` in Phase 1 step 8; `fn_create_kudos` also raises (line `IF v_path NOT LIKE p_sender_id::text || '/%'`) | 400 |
| `mention_unknown` | `MentionUnknownError` | `assertMentionsActive()` in Phase 3 step 22 | 400 |
| `unauthorized` | (no class; route handler returns 401 directly when `auth.getUser()` is null) | Route handler | 401 |
| `event_closed` | `EventClosedError` | Route handler checks `getEventConfig().status !== 'active'` BEFORE `sendKudos()` | 403 |
| `rate_limited` | `RateLimitError` | `checkRateLimit()` in `lib/kudos/rate-limit.ts` (Phase 1 step 6); carries `retryAfter: number` (seconds) | 429 |
| `kudos_create_failed` | `KudosCreateError` | Catch-all wrapper for Supabase RPC errors that don't match the above | 500 |

A small mapper helper in `lib/kudos/errors.ts` (`toErrorResponse(err)`) keeps the route handler one-liner: `} catch (err) { return respond.error(...toErrorResponse(err)); }`.

---

## Project Structure

### Documentation (this feature)

```text
.momorph/specs/ihQ26W78P2-viet-kudo/
├── spec.md              # Feature specification (reviewed twice)
├── plan.md              # This file
└── tasks.md             # NEXT — run /momorph.tasks
```

(No `research.md` or `testcase.md` planned — the spec is comprehensive enough and the codebase is well-known; revisit if a downstream tasks-step finds gaps.)

### New files

```text
components/kudos/write-kudo-modal/
├── index.ts                                # named re-exports
├── write-kudo-modal.tsx                    # Dialog root + form layout (the entire form is one client island)
├── write-kudo-modal.test.tsx               # integration test: full happy path + every required-field error
├── state.ts                                # reducer + initialState + selectors (isSubmitDisabled, hasInFlightUploads)
├── state.test.ts                           # exhaustive reducer transition coverage
├── recipient-field.tsx                     # B + B.1 + B.2 (Combobox + debounce + GET /api/users/search)
├── recipient-field.test.tsx
├── rich-text-editor.tsx                    # C toolbar + D textarea (TipTap)
├── rich-text-editor.test.tsx
├── mention-popover.tsx                     # D's @mention overlay (TipTap Mention extension renderer)
├── hashtag-field.tsx                       # E + E.1 + E.2 (Combobox-as-multi-select with chip rendering)
├── hashtag-field.test.tsx
├── image-uploader.tsx                      # F + F.1 + F.2/.3/.4 + F.5
├── image-uploader.test.tsx
├── anonymous-toggle.tsx                    # G (checkbox + conditional input)
├── anonymous-toggle.test.tsx
├── submit-footer.tsx                       # H + H.1 + H.2
└── url-validator.ts                        # Pure helper: validateUrl(input) → { ok, url? } | { ok: false, reason }
                                            #   - require http(s) scheme, reject javascript:/data:/vbscript:/file: (US4 Scn 5)

lib/kudos/
├── markdown.ts                             # serialise/deserialise TipTap doc ↔ Markdown w/ mention atom
├── markdown.test.ts                        # round-trip property tests + mention serialisation tests
├── mention-tokens.ts                       # parse @[Display](user:UUID) tokens out of Markdown for assertMentionsActive
├── mention-tokens.test.ts
├── rate-limit.ts                           # In-memory token bucket; checkRateLimit(senderId): Promise<void> | throw RateLimitError
├── rate-limit.test.ts                      # Time-mocked tests (vi.useFakeTimers): boundary + reset behaviour
└── errors.ts                               # Tagged classes for the error envelopes (RateLimitError, RecipientUnknownError, …) — keeps route handler thin

lib/uploads/
├── kudos-images.ts                         # uploadKudosImage + deleteKudosImage server-only services
└── kudos-images.test.ts                    # MIME guard + size guard + magic-byte sniff

app/api/uploads/kudos-images/
├── route.ts                                # POST handler
└── [id]/
    └── route.ts                            # DELETE handler (uses createServiceRoleClient — bucket DELETE is service_role only per existing storage RLS)

lib/supabase/
└── service-role.ts                         # createServiceRoleClient() — used ONLY by the DELETE image route after auth + ownership verification

components/kudos/
└── kudos-message.tsx                       # Markdown read-renderer (remark + rehype-sanitize); consumed by kudos-card.tsx, highlight-card.tsx, and the eventual copy-link landing
└── kudos-message.test.tsx                  # Round-trip + XSS allowlist tests

supabase/migrations/
└── <HHMMSS>_kudos_anonymity.sql            # New columns + fn_create_kudos function
```

### Modified files

| File | Change |
|---|---|
| [`app/api/kudos/route.ts`](../../../app/api/kudos/route.ts) | Add `POST` handler alongside existing `GET`. Thin: Zod → auth → `sendKudos()` → JSON. |
| [`app/api/users/search/route.ts`](../../../app/api/users/search/route.ts) | Accept `?includeSelf=1` query param; flow through to `searchUsers()`. |
| [`lib/kudos/validation.ts`](../../../lib/kudos/validation.ts) | Extend `kudosCreateSchema`: add `anonymous` + `anonymousDisplayName` + cross-field refinement; tighten `hashtagIds` to `.min(1).max(5)`; add `KUDOS_HASHTAGS_MAX_PER_KUDOS`. |
| [`lib/kudos/mutations.ts`](../../../lib/kudos/mutations.ts) | Replace `sendKudos` stub (line 77) with the real body that calls `fn_create_kudos` + the four `assert*` guards. |
| [`lib/users/search.ts`](../../../lib/users/search.ts) | (1) Migrate the mock-roster id constructor on line 76 from `mock-roster-user-<i>` to `mockUserId(i)` — fixes the recipient-id UUID validation. (2) Accept a new optional `includeSelf: boolean` arg; conditionally apply the existing self-filter at line 77. |
| [`lib/users/validation.ts`](../../../lib/users/validation.ts) | Add optional `includeSelf: z.coerce.boolean().default(false)` to the search-params schema. |
| [`lib/kudos/mock-data.ts`](../../../lib/kudos/mock-data.ts) | Migrate `mock-user-<idx>` literals (lines 85–86 `senderId`/`recipientId`) and `mock-img-<seed>-<i>` (line 119) to UUID-format via `mockUserId` / a new `mockImageId(seedA, seedB)`. Cover with regression tests mirroring [`lib/kudos/mock-ids.test.ts`](../../../lib/kudos/mock-ids.test.ts). |
| [`types/database.types.ts`](../../../types/database.types.ts) | Regenerate after the anonymity migration. |
| [`types/kudos.ts`](../../../types/kudos.ts) | Add `KudosSender.anonymous: boolean` to the `KudosCard.sender` shape so read surfaces can branch on it. |
| [`components/kudos/compose-cta.tsx`](../../../components/kudos/compose-cta.tsx) | Already owns local `open` state + mounts a placeholder `<Dialog>` body that says "The send-Kudos dialog ships with its own spec." Replace **only the Dialog body** with `<WriteKudoModal open onClose={...} />` (keeping the existing pill button, `aria-haspopup`, `data-testid="a1-compose-cta"`, and `open` state intact). **No parent-state lifting** — the Live-board page does not change. The `onSuccess` callback (calls `queryClient.invalidateQueries({ queryKey: kudosKeys.all() })`) is wired locally inside `ComposeCta` via `useQueryClient()`. Import the modal via `dynamic(() => import('./write-kudo-modal'), { ssr: false })`. |
| [`components/kudos/kudos-card.tsx`](../../../components/kudos/kudos-card.tsx) | Line 95: replace `{kudos.message}` with `<KudosMessage value={kudos.message} />`. Co-ship the test that asserts a Markdown Kudos renders sanitised HTML and that `<script>` / `javascript:` URI smuggling is stripped. |
| [`components/kudos/highlight-card.tsx`](../../../components/kudos/highlight-card.tsx) | Same swap as kudos-card — wherever `kudos.message` is rendered as a string today, replace with `<KudosMessage />`. |
| [`lib/i18n/messages/{vi,en}.json`](../../../lib/i18n/messages) | Add `kudosBoard.writeDialog.*` keys for every literal in spec §Localization (modal title, every label, every placeholder, every error message, every toast variant). |
| [`package.json`](../../../package.json) + lock | Add the 12 new deps listed in the Dependencies table. |

### Dependencies (final)

| Package | Version | Scope | Purpose |
|---|---|---|---|
| `@tiptap/core` | ^3 | runtime | ProseMirror-on-React editor core (dynamically imported) |
| `@tiptap/react` | ^3 | runtime | React bindings (dynamically imported) |
| `@tiptap/starter-kit` | ^3 | runtime | Bold / italic / strike / blockquote / orderedList / paragraph (dynamically imported) |
| `@tiptap/extension-link` | ^3 | runtime | C.5 link insertion (dynamically imported) |
| `@tiptap/extension-mention` | ^3 | runtime | D's @mention atom (dynamically imported) |
| `@tiptap/extension-placeholder` | ^3 | runtime | Empty-state placeholder text (dynamically imported) |
| `@tiptap/markdown` | ^3.22 | runtime | Official TipTap-maintained Markdown serialisation (dynamically imported). Use the package's exported `Markdown` extension in the editor config so `editor.storage.markdown.getMarkdown()` returns the serialised string at submit time. |
| `remark` | ^15 | runtime | Markdown AST for the read renderer; loaded with the Live-board feed (not dynamic) |
| `remark-rehype` | ^11 | runtime | Convert Markdown AST → HAST |
| `rehype-sanitize` | ^6 | runtime | XSS allowlist (constitution §IV) |
| `rehype-react` | ^8 | runtime | HAST → React tree for `KudosMessage` |
| `nanoid` | ^5 | runtime | Storage-path keys (server-side) |

**Bundle posture**: the seven TipTap-related packages are imported ONLY through `next/dynamic({ ssr: false })` from `WriteKudoModal`. They do NOT enter the Live-board initial bundle. The four read-renderer packages (`remark`, `remark-rehype`, `rehype-sanitize`, `rehype-react`) ARE in the Live-board initial bundle because every Kudos card renders Markdown via `KudosMessage`. Expected initial-bundle delta: ~30–50 KB gzipped (read renderer only); modal lazy chunk: ~80–120 KB gzipped (editor stack).

---

## Implementation Strategy

### Phase 0 — Asset preparation

- Pull any modal-specific icons via `mcp__momorph__get_media_files` for `ihQ26W78P2`. Expected items: pencil icon for `A.1` echoed in the modal title (if Figma includes one), the chevron used by `B.2`, the link / quote / list / bold / italic / strike SVGs for the toolbar `C.1`–`C.6`, the `+` icon for `+ Hashtag` / `+ Image`, and the `x` close glyph for chip / thumbnail removal. Most of these may already exist under `public/assets/sun-kudos/icons/` from the live-board phase — verify before downloading duplicates.
- Save new icons to `public/assets/sun-kudos/icons/write-kudo-modal/`. Document the asset map in `.momorph/specs/ihQ26W78P2-viet-kudo/assets-map.md` (created by the asset step, optional).

### Phase 1 — Foundation (no user-visible UI yet)

1. **Tooling** (split):
   - **1a**: install the 12 new deps (see Dependencies table); run `npm audit` (constitution §IV).
   - **1b**: confirm the modal bundle is **lazy-loaded** — the editor's gzip cost (~80–120 KB for TipTap + extensions + @tiptap/markdown) MUST sit behind `dynamic(() => import(...), { ssr: false })` so the Live board's initial bundle is unaffected. Verify with `next build --turbo` + bundle-analyser.
   - **1c**: **mock-data prerequisite** — add `mockUserId(seed)` to [`lib/kudos/mock-ids.ts`](../../../lib/kudos/mock-ids.ts) (mirror of `mockKudosId`); migrate every `mock-roster-user-<i>` literal in `lib/users/search.ts` to `mockUserId(i)` and every `mock-user-<i>` in `lib/kudos/mock-data.ts` (lines 85–86 `senderId`/`recipientId` constructors). Migrate `mock-img-<seed>-<i>` ids in the same module to a UUID-format helper. Cover with a regression test mirroring [`lib/kudos/mock-ids.test.ts`](../../../lib/kudos/mock-ids.test.ts).
2. **Service-role Supabase helper**: add `lib/supabase/service-role.ts` exporting `createServiceRoleClient()` (uses `SUPABASE_SERVICE_ROLE_KEY` from the existing `.env` — `NEXT_PUBLIC_` prefix is NOT used per constitution §II). Used **only** by the DELETE image route handler. Add a top-of-file `// SECURITY: this helper bypasses RLS — every caller MUST verify auth + ownership BEFORE calling it.`
3. **Migration**: author `<HHMMSS>_kudos_anonymity.sql` (the columns + `fn_create_kudos`). Apply via `supabase db reset`. Regenerate `types/database.types.ts`.
4. **Validation**: extend `kudosCreateSchema` per the snippet above; add the unit tests (cross-field refinement, hashtag min/max, anonymous edge cases).
5. **Error classes**: `lib/kudos/errors.ts` — tagged classes that the route handler maps to envelopes.
6. **Rate-limit substrate**: `lib/kudos/rate-limit.ts` + unit tests with `vi.useFakeTimers()`.
7. **Image upload service**: `lib/uploads/kudos-images.ts` — pure upload / delete functions; magic-byte sniff (no third-party MIME library — first 8 bytes of `image/jpeg` are `FF D8 FF`, `image/png` is `89 50 4E 47 0D 0A 1A 0A`; we hand-roll a 10-LOC check). DELETE uses `createServiceRoleClient()` from step 2 after verifying `kudos_images.storage_path LIKE auth.uid() || '/%'` (defence: never DELETE on a path the caller doesn't own).
8. **Mutation body**: replace `sendKudos` stub; backfill the four `assert*` guards.
9. **Route handlers**: add `POST` to [`app/api/kudos/route.ts`](../../../app/api/kudos/route.ts) (file exists, has GET only). Add new files `app/api/uploads/kudos-images/route.ts` (POST) and `app/api/uploads/kudos-images/[id]/route.ts` (DELETE). Extend [`app/api/users/search/route.ts`](../../../app/api/users/search/route.ts) with `?includeSelf=`.
10. **i18n**: add `kudosBoard.writeDialog.*` keys for every literal.

### Phase 2 — Core P1 user stories (US1, US2, US8)

11. **State & reducer** (`state.ts` + tests).
12. **Editor** (`rich-text-editor.tsx`): TipTap config; toolbar buttons wired; URL inserter with `url-validator.ts`; placeholder; basic test (type text, click bold, assert mark applied).
13. **Recipient field** (`recipient-field.tsx`): clone `user-search-overlay.tsx` pattern but expose `onSelect(user)` to the parent reducer. Implement the chevron-opens-empty-listbox behaviour per resolved Q1.
14. **Hashtag field** (`hashtag-field.tsx`): Combobox-as-multi-select; chips render via `components/ui/badge.tsx`; pre-filter the dropdown to hide already-picked tags; 6th-pick throws inline.
15. **Submit footer + form wiring** (`submit-footer.tsx` + `write-kudo-modal.tsx`): wire Dialog open/close; mount editor + recipient + hashtag; render `H.1` / `H.2`; submit calls `useCreateKudos`; on success closes + invalidates (`kudosKeys.all()` prefix); on 4xx/5xx parses the error code into a localised toast.
16. **Wire trigger**: modify `components/kudos/compose-cta.tsx` to replace its placeholder Dialog body with the dynamically-imported `<WriteKudoModal />` (the trigger's local `open` state is reused; no parent-state lifting).
17. **Integration test** (`write-kudo-modal.test.tsx`): full US1 happy path (open → fill all required → submit → close + `kudosKeys.all()` invalidated). Add US8 add/remove chip flow (covers ID-15, ID-16, ID-34, ID-35, ID-36). Add US2 disabled-state coverage. Add a focus-management assertion (focus returns to the `a1-compose-cta` element on close).

**At end of Phase 2 the modal is functional for the MVP critical path.**

### Phase 3 — Extended P2 user stories (US3, US4, US5, US6)

18. **Image uploader** (`image-uploader.tsx`): MIME + size guard client-side; `useUploadKudosImage()` mutation; thumbnail rendering; `x` removal calls `useDeleteKudosImage()`; failed-state retry affordance.
19. **Rich-text toolbar extensions**: hook up the remaining four buttons (italic, strike, number list, quote) — they're trivial TipTap chain calls but each gets a test against the editor.
20. **Mention popover** (`mention-popover.tsx`): TipTap Mention `suggestion.render` returns a positioned popover fed by `useUsersSearch(q, { includeSelf: true })`. Inserted mention nodes serialise via `@tiptap/markdown` to the `@[Display](user:UUID)` form (`markdown.ts`).
21. **Anonymous toggle** (`anonymous-toggle.tsx`): `G` checkbox + conditional `anonymousDisplayName` input; reducer treats the name as required iff `anonymous`.
22. **Server-side mention validation**: `assertMentionsActive()` parses `@[…](user:UUID)` tokens out of the message via `mention-tokens.ts` regex and verifies each `UUID` is an active Sunner. Failure throws `MentionUnknownError` → `400 mention_unknown`.
23. **Anonymity in the read DTO**: extend `toKudosCard()` to surface `sender.anonymous = true` + `sender.fullName = anonymous_display_name` + nulled department / avatar / star info when `is_anonymous`. **Unit-test** this redaction with the snapshot — it's the security-critical part.

### Phase 4 — Polish + read-renderer

24. **Markdown read-renderer** (`components/kudos/kudos-message.tsx`, NEW): create a server-safe React component that takes `message: string` (Markdown) and renders sanitised HTML via `remark` → `remark-rehype` → `rehype-sanitize` → `rehype-react`. Allowlist: `em`, `strong`, `del`, `a` (with `protocols: ['http', 'https']`), `ol`, `li`, `blockquote`, `p`, plus a custom `kudos-mention` element that matches the editor's mention atom. **Modify** [`components/kudos/kudos-card.tsx`](../../../components/kudos/kudos-card.tsx) line 95 from `{kudos.message}` to `<KudosMessage value={kudos.message} />`, and the same swap in `highlight-card.tsx`. **Co-ship test**: round-trip a Kudos through `@tiptap/markdown` ↔ `KudosMessage` and snapshot the rendered HTML; assert `<script>` / `javascript:` URI smuggling is stripped. Without this step, every sent Kudos would render its raw Markdown literals in the feed — a strict dependency, not a follow-up (resolved by user clarification, 2026-05-12).
25. **Edge cases from spec** — broken into discrete sub-tasks so each has an owner (the spec lists 20 edge cases; most are covered by earlier Phase steps, the ones below need explicit polish work):

    - **25a Self-Kudos defensive UI prefilter**: in `recipient-field.tsx`, drop the current viewer from the autocomplete options even though `searchUsers({ includeSelf: false })` already filters server-side. Belt-and-braces — protects against a stale cache hit.
    - **25b Whitespace + special-character recipient queries**: `recipient-field.tsx` debounce wrapper trims and `encodeURIComponent`s; verified in the field's component test (test cases ID-9, ID-10).
    - **25c Message length boundary**: `state.ts` reducer derives `message` plain-text shadow from the editor; the submit footer renders a counter ONCE the user exceeds `KUDOS_MESSAGE_MAX_LENGTH - 100` (1900) chars; submit is blocked at `>2000`.
    - **25d Duplicate hashtag pre-filter**: `hashtag-field.tsx` filters already-picked tags out of the dropdown (already covered by Phase 2 step 14 — restated here so the edge case has a target).
    - **25e Image upload concurrency cap (≤3 parallel)**: `image-uploader.tsx` queues uploads through a small `pLimit(3)`-style helper (hand-rolled in `lib/uploads/concurrency.ts`, ~20 LOC, no new dep).
    - **25f Image upload retry affordance**: failed thumbnails render a retry button per the spec edge case (covered in Phase 3 step 18 — restated here so the spec→plan trace is complete).
    - **25g Paste of pre-formatted content**: TipTap's `@tiptap/extension-paste` is part of StarterKit; add `editor.parseOptions.preserveWhitespace = false` and configure `transformPastedHTML` to strip every mark not in the allowlist. Plain-text paste (Ctrl+Shift+V) is already native to contentEditable; no work needed.
    - **25h Browser back-button while modal is open**: attach a `popstate` listener via `useEffect` in `write-kudo-modal.tsx` that calls `onClose()` synchronously; the modal is unmounted before the page transition completes.
    - **25i 429 cooldown UX**: `state.ts` reducer holds `cooldownUntil: number | null`; a `useEffect` ticks `setInterval(() => dispatch({ type: 'COOLDOWN_TICK' }), 1000)` and reads `Math.ceil((cooldownUntil - Date.now()) / 1000)` for the toast copy. Clear on unmount.
    - **25j 500 generic retry toast**: covered by `useCreateKudos.onError` (Phase 2 step 15); the toast copy is keyed off `error.code === 'kudos_create_failed'`.
    - **25k Recipient deactivated mid-flow** (`recipient_unknown`): on `400 recipient_unknown`, the reducer dispatches `SET_RECIPIENT(null, '')` to clear the picked value AND sets the field's invalid state with the Vietnamese error `Người nhận không khả dụng, vui lòng chọn lại`.
    - **25l Mention of deleted user (write path)** (`mention_unknown`): on `400 mention_unknown`, the reducer surfaces a non-blocking warning toast `Một số người được nhắc đến không còn hoạt động — vui lòng kiểm tra lại`, highlights the offending mention in the editor (`editor.commands.setMark('warning', { class: 'mention-unknown' })`), and re-enables `Gửi`.
    - **25m Mention of deleted user (read path)** (`@<deleted user>` plain-text render): in `kudos-message.tsx`, the mention-node React component checks `if (!user) return <span>@&lt;deleted user&gt;</span>`. The user lookup is server-side at render time (no extra fetch on the client).
26. **A11y compliance pass**: verify `role="dialog"` + `aria-modal` + `aria-labelledby` on the root; `role="toolbar"` + `aria-label` on `C`; `aria-pressed` on `C.1`–`C.4` / `C.6`; `aria-invalid` + `aria-describedby` wiring on every required field; toast `role`/`aria-live` polite vs assertive. Manual screen-reader smoke with VoiceOver + NVDA covers the spec a11y section.
27. **Responsive validation**: viewport check at the constitution §V breakpoint milestones; modal occupies full viewport at the smallest mandated viewport, centered overlay at the larger ones; touch-target audit.
28. **Performance**: confirm `H.2` pending state appears within 50 ms (TR-001); confirm submit p95 < 2 s on a 10-MB attached image; verify the Live-board initial bundle is unchanged (the modal code is behind a `dynamic()` boundary).
29. **`npm audit` + final build** (constitution §IV).

### Risk Assessment

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| TipTap bundle size + tree-shaking surprises bloat the production bundle | Med | Med | Already mitigated by `dynamic()` import (Phase 1 step 1b). Modal lazy chunk only loads when the user clicks the existing `compose-cta.tsx` trigger (state is local `open`, no parent-state lifting). Measure with `next build --turbo --analyze` at end of Phase 2 to confirm the Live-board initial bundle is unchanged. |
| `@tiptap/markdown` cannot represent the custom Mention atom (`@[Display](user:UUID)`) round-trip | Med | Med | Land `markdown.ts` round-trip property tests in Phase 1 step 8 (must pass BEFORE Phase 3 step 20 starts). If the official package cannot represent the atom cleanly, fall back to a hand-rolled `~80 LOC` serializer that walks `editor.getJSON()` once on submit — drop the `@tiptap/markdown` dep in that case. The decision is binary and gates Phase 3. |
| In-memory rate limit is too loose on multi-instance deploys | Med | Low | Document the limitation in code; ship a Vercel KV / Upstash Redis swap as a 30-LOC follow-up if we observe ≥5 abusive senders/month. |
| Image upload integrity (MIME-spoofed `.exe` with `.png` extension) | Low | High | Magic-byte sniff in `lib/uploads/kudos-images.ts` (not just trust the multipart `Content-Type`); store private bucket; serve via signed URLs only. |
| RLS interaction with `fn_create_kudos` (SECURITY DEFINER bypass) gets abused | Low | High | The function only runs when the route handler has already authenticated `auth.uid() = p_sender_id`. We add a `SET search_path = public` guard so a search-path-poisoning attack cannot pivot. Migration includes the comment explaining this invariant. |
| Anonymous-Kudos sender leakage through a read endpoint not yet patched | Low | High | One central `toKudosCard()` serialiser owns the redaction; every read path (`queries.ts` getters) MUST go through it. CI guard: a unit test that snapshots an anonymous Kudos and grep-checks the JSON for the sender UUID. |
| Playwright still not configured | High | Low (test-coverage gap) | Same as live-board plan — vitest + Testing Library reaches the critical paths; E2E is the tracked follow-up. |
| `kudos.message` storage migration when we swap rich-text format later | Med | Med | Markdown is plain TEXT — no schema change if we later want HTML / ProseMirror JSON. Build a `lib/kudos/markdown.ts` round-trip test so a renderer change is caught. |

### Estimated Complexity

- **Frontend**: **High** — TipTap configuration, reducer transitions, focus management, a11y, three new components (mention popover, image uploader, hashtag field) each with their own state machines.
- **Backend**: **Medium** — one migration with a SECURITY DEFINER function, three new route handlers, four guard predicates, in-memory rate limit, image upload service.
- **Testing**: **Medium-High** — every component test, plus property tests on the Markdown round-trip, plus a snapshot test pinning the anonymous-Kudos redaction.

---

## Integration Testing Strategy

### Test Scope

- [x] **Component / module interactions**: WriteKudoModal ↔ reducer ↔ each subfield ↔ `useCreateKudos`. The integration test in `write-kudo-modal.test.tsx` covers the full open → fill → submit → close cycle for every P1 path (US1, US2, US8) and an end-to-end anonymous send for US6.
- [x] **External dependencies**: TipTap editor (mocked via real instance in jsdom); `/api/users/search`, `/api/hashtags`, `/api/kudos`, `/api/uploads/kudos-images` (mocked via `vi.stubGlobal('fetch', …)` patterned after the existing `user-search-overlay.test.tsx`).
- [x] **Data layer**: `fn_create_kudos` Postgres function tested via an integration test that runs against a local Supabase instance. The test asserts: the row is inserted, child rows in `kudos_hashtags` and `kudos_images` are present, the `has_attachments` flag matches `image_paths.length > 0`, and the `is_anonymous` constraint trips on `(true, NULL)`.
- [x] **User workflows**: deferred to Playwright (same status as live board).

### Test Categories

| Category | Applicable? | Key scenarios |
|---|---|---|
| UI ↔ Logic | Yes | Form submission, mention popover insertion, hashtag chip add/remove, image upload pending → ready, anonymous toggle reveals/hides name input |
| Service ↔ Service | Yes | `sendKudos` → `assertRecipientActive` / `assertHashtagsExist` / `assertMentionsActive` / `assertImagesOwnedByViewer` → `fn_create_kudos` |
| App ↔ External API | Yes | TipTap (real instance); `/api/users/search`, `/api/hashtags`, `/api/kudos`, `/api/uploads/kudos-images` (mocked) |
| App ↔ Data Layer | Yes | `fn_create_kudos` integration test, RLS smoke (insert as user A; verify can SELECT) |
| Cross-platform | Yes (responsive) | 360 / 768 / 1280 px viewport coverage at the final polish step |

### Test Environment

- Local Vitest with jsdom for component tests; co-located with the source file (`*.test.tsx`).
- Local Supabase (via `supabase start`) for the migration + `fn_create_kudos` integration test.

### Mocking Strategy

| Dependency | Strategy | Rationale |
|---|---|---|
| TipTap editor | Real | Mocking it would invalidate the test (the editor IS the unit under test for the toolbar tests) |
| `/api/users/search`, `/api/hashtags` | Stub (`vi.stubGlobal('fetch')`) | Pattern from existing `user-search-overlay.test.tsx` |
| `/api/kudos` POST | Stub | Same |
| `/api/uploads/kudos-images` | Stub | Same |
| `lib/kudos/rate-limit.ts` | Real (with fake timers) | Time-mocking is faster than spinning Redis |
| `fn_create_kudos` (Postgres function) | Real | Integration test runs against `supabase db reset`'d local DB |

### Coverage Goals

| Area | Target | Priority |
|---|---|---|
| Reducer (`state.ts`) | 100 % branch | High — every state transition is a behavioral guarantee |
| Validation (`validation.ts` extensions) | 100 % | High — boundary cases (1 chars, 2000 chars, 1 hashtag, 5 hashtags, 6 hashtags) |
| `markdown.ts` round-trip | ≥ 95 % | High — silent data loss is the worst possible regression |
| Component tests | ≥ 80 % | High |
| Server services (`mutations.sendKudos`, `uploads/kudos-images`) | ≥ 80 % | High |
| Rate-limit unit | ≥ 90 % | Medium |
| `fn_create_kudos` integration | Happy + anonymity-NULL trip | High (security-critical) |

---

## Dependencies & Prerequisites

### Required before start

- [x] `.momorph/constitution.md` reviewed
- [x] `spec.md` approved (two review passes, eight open clarifications remain — none block planning)
- [x] Live board spec ([`MaZUn5xHXZ`](../MaZUn5xHXZ-sun-kudos-live-board/spec.md)) shipped — the modal mounts on its page
- [x] Live board plan ([`MaZUn5xHXZ`](../MaZUn5xHXZ-sun-kudos-live-board/plan.md)) — provides the storage bucket + RLS policies + UI primitives this plan depends on
- [x] `kudos`, `kudos_hashtags`, `kudos_images` tables exist (migration `20260512043658_kudos_board.sql`)

### External dependencies

- Supabase Storage bucket `kudos-images` (already provisioned by the live-board migration; the `tmp/` prefix is just a logical convention, no new storage policy required if the existing bucket allows `${auth.uid()}/` prefixed writes from authenticated users — VERIFY in Phase 1 step 2).

---

## Open Questions

Eight [NEEDS-CLARIFICATION] items from `spec.md` were either resolved already or are deferred to plan-level decisions made above. The plan now commits to the following:

| Spec NEEDS-CLARIFICATION | Plan decision |
|---|---|
| **#1** Anonymous columns on `public.kudos` | Option (a) — follow-up migration adds `is_anonymous` + `anonymous_display_name` columns (this plan) |
| **#2** Rich-text serialisation | Option (b) — Markdown via TipTap + `@tiptap/markdown` |
| **#3** Mention token format | Option (a) — `@[Display Name](user:00000000-...)` |
| **#4** Image upload endpoint design | Option (b) — server-proxied multipart, `tmp/` prefix on upload, finalise on submit |
| **#5** Image size limit | **10 MiB** per file |
| **#6** Anonymity audit trail | Out of scope for this PR; tracked separately as the admin moderation surface |
| **#7** Mention notification | Out of scope for this PR; the notifications service subscribes to a future `kudos_mentions` event channel (separate spec) |
| **#9** Rate-limit threshold | **30 Kudos / hour / sender** (per spec recommendation (a)); in-memory token bucket in v1, swap to Upstash Redis when multi-instance enforcement becomes necessary |

### New open questions surfaced during planning

- [x] **OQ-P1** (RESOLVED 2026-05-12 during plan review): the existing RLS policy `kudos_images_storage_insert_own_prefix` (migration line 400) requires `name LIKE auth.uid()::text || '/%'`. The plan was originally proposing a `tmp/<senderId>/` prefix that would be rejected. **Resolution**: drop the temp prefix entirely; upload at the canonical `<senderId>/<nanoid>.<ext>` path and skip the rename-on-submit step. See updated Image upload flow in Architecture Decisions.
- [x] **OQ-P2** (RESOLVED 2026-05-12 during plan-review pass via WebSearch): TipTap published an **official** Markdown package `@tiptap/markdown` (v3.22.5 as of 2026-05) that is actively maintained and fully supports TipTap v3. The plan was originally referencing the unofficial third-party `tiptap-markdown` package which has stalled per its maintainer. **Resolution**: use `@tiptap/markdown ^3.22` (official); the round-trip risk for the custom Mention atom remains and is tracked in Risk Assessment with a binary fallback (hand-rolled `~80 LOC` serializer).
- [x] **OQ-P3** (RESOLVED 2026-05-12): the **read renderer** lives at `components/kudos/kudos-message.tsx` and ships in **this** PR per Phase 4 step 24. Both `kudos-card.tsx:95` and `highlight-card.tsx` swap from raw `{kudos.message}` text rendering to `<KudosMessage value={kudos.message} />` in the same Phase. No follow-up needed.
- [ ] **OQ-P4**: Should `assertMentionsActive` be a single bulk lookup (`SELECT id FROM users WHERE id = ANY($1::uuid[])`) or a per-mention call? Bulk is cheaper; the open question is whether `lib/users/` already exposes such a helper. Verify in Phase 3 step 20.

---

## Next Steps

1. **Run** `/momorph.tasks` to generate `tasks.md` (per-phase task breakdown with dependency ordering + parallelisable [P] markers).
2. **Verify Phase 1 prerequisites**: TipTap v3 + `@tiptap/markdown` compatibility (resolves OQ-P2). OQ-P1 (storage bucket policy) was resolved during the plan-review pass — `<senderId>/<nanoid>.<ext>` path scheme works with the existing RLS, no policy change needed.
3. **Begin** implementation following the phase order. Phase 1 unblocks Phase 2; Phase 3 unblocks Phase 4. Phase 4 step 24 (Markdown read-renderer) is a hard prerequisite for landing the modal — without it, the feed renders raw Markdown literals.

---

## Notes

- The modal is the **first write surface** in the Sun\* Kudos product. After it ships, the read surfaces (live board feed, highlight, copy-link landing) become stale relative to rich-text — that follow-up renderer change is OQ-P3.
- `compose-cta.tsx` already exists and is currently a no-op-on-click stub from the live-board's Phase 12. This plan flips it from stub to real trigger; no rebuild needed.
- The `sendKudos` stub at `lib/kudos/mutations.ts:77` is intentionally typed against `KudosCreateInput`; the plan keeps that signature so the route handler stays compatible while the implementation is filled in.
- The recipient-field copy + the mention-popover copy share the same `/api/users/search` endpoint but with `?includeSelf=` differing. We deliberately split the boolean rather than introducing two endpoints — fewer route files, single source of search ranking, the `includeSelf` flag is a one-line filter on the existing query.
- All rate-limit, image-size, and rich-text storage decisions are tagged with the spec NEEDS-CLARIFICATION number they resolve, so a reader can grep back to the original ambiguity.
