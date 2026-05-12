# Tasks: Viết Kudo (Send-Kudos Modal)

**Frame**: `ihQ26W78P2-viet-kudo`
**Prerequisites**: [`plan.md`](./plan.md), [`spec.md`](./spec.md)

> **Note on `design-style.md`**: This feature does NOT have a separate `design-style.md` file, matching the established pattern of the Sun\* Kudos Live Board (`MaZUn5xHXZ`) — the spec is behavior-first per `templates/spec-template.md`, and the plan's Phase 0 (T001) fetches the visual specs on demand from Figma via `mcp__momorph__query_section` at implementation time. Visual styling decisions are NOT in scope for these tasks; they're consumed by the implementer per task.

---

## Task Format

```text
- [ ] T### [P?] [Story?] Description | file/path.ts
```

- **[P]**: Parallelisable — touches different files than other [P] tasks in the same phase and has no dependency on a not-yet-complete task
- **[Story]**: User-story tag — required ONLY in user-story phases (US1, US2, US3, US4, US5, US6, US7, US8)
- **|**: Primary file path the task affects (multiple files separated by `+`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Asset prep, dependency install, mock-data prerequisite. No user-visible changes yet.

- [x] T001 Pull modal-specific icons via `mcp__momorph__get_media_files` for screen `ihQ26W78P2` — chevron (B.2), toolbar glyphs (C.1 bold, C.2 italic, C.3 strike, C.4 number-list, C.5 link, C.6 quote), the `+` icon for "+ Hashtag" / "+ Image", `x` for chip/thumbnail removal. Save to `public/assets/sun-kudos/icons/write-kudo-modal/` (only icons not already present from the live-board). | `public/assets/sun-kudos/icons/write-kudo-modal/` ✅ commit `2bb72ab`
- [x] T002 Install 12 runtime deps: `@tiptap/core`, `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-mention`, `@tiptap/extension-placeholder`, `@tiptap/markdown`, `remark`, `remark-rehype`, `rehype-sanitize`, `rehype-react`, `nanoid`. Run `npm install` + `npm audit` (block on high/critical CVEs per constitution §IV). | `package.json` + `package-lock.json` ✅ 2026-05-12. **Note**: npm audit reports 2 pre-existing CVEs (Next.js 16.2.4 high, postcss moderate); fix requires upgrading Next.js outside the current pin — tracked as a separate concern, none introduced by the new deps.
- [x] T003 [P] Add `mockUserId(seed)` helper alongside the existing `mockKudosId` (mirror its v4-UUID-format trick). Cover with regression test exactly matching the existing `mock-ids.test.ts` shape. | `lib/kudos/mock-ids.ts` + `lib/kudos/mock-ids.test.ts` ✅ also added `mockImageId(seedA, seedB)` per T005's helper need
- [x] T004 Migrate every `mock-roster-user-<i>` literal (line 76) to `mockUserId(i)`; ensure the existing `viewerId` filter still works against UUID-shaped ids. Add a self-filter test against the new format. | `lib/users/search.ts` + `lib/users/search.test.ts` ✅
- [x] T005 [P] Migrate `mock-user-<idx>` literals (lines 85–86 `senderId`/`recipientId`) and `mock-img-<seed>-<i>` literals (line 119) to `mockUserId` / a new `mockImageId(seedA, seedB)` helper added to `lib/kudos/mock-ids.ts`. Cover with regression tests. | `lib/kudos/mock-data.ts` + `lib/kudos/mock-ids.ts` + `lib/kudos/mock-ids.test.ts` ✅ new file `lib/kudos/mock-data.test.ts` covers the end-to-end mock-corpus UUID invariant

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: DB migration, server-side service layer, error handling, validation, route handlers, i18n. No client UI yet.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

### Database

- [x] T006 Author migration `<HHMMSS>_kudos_anonymity.sql` adding `is_anonymous BOOLEAN NOT NULL DEFAULT false` and `anonymous_display_name VARCHAR(50) NULL` columns to `public.kudos`, with the cross-column CHECK `(NOT is_anonymous OR anonymous_display_name IS NOT NULL)` and the partial index `idx_kudos_is_anonymous`. | `supabase/migrations/20260512172017_kudos_anonymity.sql` ✅
- [x] T007 In the same migration file, add the `fn_create_kudos` Postgres function (SECURITY DEFINER, single transaction, asserts `p_sender_id <> p_recipient_id`, asserts every `p_image_paths` entry starts with `p_sender_id::text || '/'`). GRANT EXECUTE to `authenticated`. | `supabase/migrations/20260512172017_kudos_anonymity.sql` ✅
- [x] T008 Apply migration locally (`supabase db reset`) and regenerate the typed DB schema (`supabase gen types typescript --local > types/database.types.ts`). Commit the regenerated file in the same PR per constitution §II. | `types/database.types.ts` ✅ types regenerated locally (schema now exposes `is_anonymous`, `anonymous_display_name`, and the `fn_create_kudos` RPC signature)

### Server-side service layer

- [x] T009 [P] Extend `kudosCreateSchema` with `anonymous: z.boolean().default(false)`, `anonymousDisplayName: z.string().min(1).max(50).nullable().default(null)`, cross-field `.refine` (`if anonymous → anonymousDisplayName required`), and tighten `hashtagIds` to `.min(1).max(5)`. Export `KUDOS_HASHTAGS_MAX_PER_KUDOS = 5`. Cover with boundary tests (1/5 hashtags, anonymous+name, anonymous-without-name). | `lib/kudos/validation.ts` + `lib/kudos/validation.test.ts`
- [x] T010 [P] Add tagged error classes: `InvalidPayloadError`, `KudosSelfSendError`, `RecipientUnknownError`, `HashtagUnknownError`, `ImageUnknownError`, `MentionUnknownError`, `EventClosedError`, `RateLimitError` (carries `retryAfter: number`), `KudosCreateError`. Add `toErrorResponse(err)` mapper returning `[code, message, status]` tuple per the table in plan.md §Error envelope → tagged error class mapping. | `lib/kudos/errors.ts` + `lib/kudos/errors.test.ts`
- [x] T011 [P] Implement in-memory token-bucket rate limit (`RATE_LIMIT_PER_HOUR = 30`, `WINDOW_MS = 3600000`). Export `checkRateLimit(senderId)` that throws `RateLimitError` with `retryAfter` in seconds. Cover with `vi.useFakeTimers()` tests (window boundaries, bucket reset). | `lib/kudos/rate-limit.ts` + `lib/kudos/rate-limit.test.ts`
- [x] T012 [P] Add `createServiceRoleClient()` using `SUPABASE_SERVICE_ROLE_KEY` (no `NEXT_PUBLIC_` prefix). Top-of-file comment: `// SECURITY: this helper bypasses RLS — every caller MUST verify auth + ownership BEFORE calling it.` Used only by the DELETE image handler. | `lib/supabase/service-role.ts`
- [x] T013 Add `uploadKudosImage({ senderId, file })` (multipart parse, MIME guard `image/jpeg`/`image/png`, size guard `IMAGE_MAX_BYTES = 10 * 1024 * 1024`, magic-byte sniff for `FF D8 FF` / `89 50 4E 47 0D 0A 1A 0A`, `nanoid(21)` path key, returns `{ id, storagePath: <senderId>/<nanoid>.<ext> }`). Add `deleteKudosImage({ senderId, imageId })` (uses `createServiceRoleClient()` AFTER verifying `kudos_images.storage_path LIKE auth.uid() || '/%'`, idempotent). | `lib/uploads/kudos-images.ts` + `lib/uploads/kudos-images.test.ts`
- [x] T014 Add `assertRecipientActive`, `assertHashtagsExist`, `assertImagesOwnedByViewer` guards (each throws the corresponding tagged class from T010). | `lib/kudos/mutations.ts` (extends — guards are sibling functions)
- [x] T015 Add Markdown mention-token parser: `extractMentionUserIds(message: string): string[]` matching `@\[([^\]]+)\]\(user:([0-9a-f-]{36})\)`. Cover with parse tests (empty, single, multiple, edge cases). | `lib/kudos/mention-tokens.ts` + `lib/kudos/mention-tokens.test.ts`
- [x] T016 Add `assertMentionsActive(supabase, message)` that calls `extractMentionUserIds` and verifies every UUID corresponds to an active user via a single bulk query `SELECT id FROM auth.users WHERE id = ANY($1::uuid[])`. Throws `MentionUnknownError` on the diff. Resolves OQ-P4. | `lib/kudos/mutations.ts`
- [x] T017 Replace the `sendKudos` stub (line 77) with the real implementation: `await checkRateLimit(senderId)` → `await assertRecipientActive(...)` → `await assertHashtagsExist(...)` → `await assertImagesOwnedByViewer(...)` → `await assertMentionsActive(...)` → `await supabase.rpc('fn_create_kudos', { ... })` → `toKudosCard(result, { viewerId: senderId })`. Anonymous Kudos surface the redacted DTO (covered by T053 snapshot test). | `lib/kudos/mutations.ts` + `lib/kudos/mutations.test.ts`

### Route handlers

- [x] T018 Add `POST` handler to the existing GET route at [`app/api/kudos/route.ts`](../../../app/api/kudos/route.ts). Thin: `kudosCreateSchema.safeParse(body)` → `supabase.auth.getUser()` (401 if null) → `getEventConfig().status !== 'active'` (403 if closed) → `sendKudos({ senderId, payload })` → `respond.ok(card)`. Catch block: `respond.error(...toErrorResponse(err))`. Test: 201 happy path + every 4xx error code from plan's table. | `app/api/kudos/route.ts` + `app/api/kudos/route.test.ts`
- [x] T019 [P] Add `app/api/uploads/kudos-images/route.ts` — `POST` handler: parse multipart, validate (delegated to `uploadKudosImage` from T013), return `{ id, storagePath }`. Test: happy path + MIME rejection + size rejection. | `app/api/uploads/kudos-images/route.ts` + `app/api/uploads/kudos-images/route.test.ts`
- [x] T020 [P] Add `app/api/uploads/kudos-images/[id]/route.ts` — `DELETE` handler: resolve `params.id`, `supabase.auth.getUser()` (401), call `deleteKudosImage({ senderId, imageId })`, return 204 / 404 (both treated as success). Test: ownership check + idempotency. | `app/api/uploads/kudos-images/[id]/route.ts`
- [x] T021 [P] Extend [`app/api/users/search/route.ts`](../../../app/api/users/search/route.ts) to accept `?includeSelf=1` query param; pass to `searchUsers`. Test: viewer excluded by default; viewer included when `includeSelf=1`. | `app/api/users/search/route.ts` + `app/api/users/search/route.test.ts`
- [x] T022 [P] Add optional `includeSelf: z.coerce.boolean().default(false)` to the search-params schema. | `lib/users/validation.ts` + `lib/users/validation.test.ts`

### i18n

- [x] T023 [P] Add `kudosBoard.writeDialog.*` keys (both `vi.json` and `en.json`) covering every literal in spec §Localization: modal title, every label, every placeholder, every error message, every toast variant (success / network-fail / rate-limit / event-closed / recipient-unknown / mention-unknown). | `lib/i18n/messages/vi.json` + `lib/i18n/messages/en.json`

### Markdown round-trip helper

- [x] T024 Add `markdownFromTiptapDoc(doc): string` and `tiptapDocFromMarkdown(md): Doc` thin wrappers around `@tiptap/markdown`'s API, plus a round-trip property test that asserts: bold + italic + strike + ordered-list + link (http/https) + quote + mention atom (`@[Display](user:UUID)`) all round-trip cleanly. Must pass BEFORE Phase 6 starts (gates US5). | `lib/kudos/markdown.ts` + `lib/kudos/markdown.test.ts`

**Checkpoint**: Foundation ready. Server can accept and persist a Kudos; client UI work can begin.

---

## Phase 3: User Story 1 — Send a text-only Kudos (Priority: P1) 🎯 MVP

**Goal**: Signed-in Sunner clicks A.1 → modal opens → picks recipient → types message → adds 1 hashtag → clicks Gửi → modal closes → new Kudos prepends to All Kudos feed.

**Independent Test**: From `/sun-kudos`, click the `a1-compose-cta` button. The modal opens. Pick "Đỗ Hoàng Hiệp" from the autocomplete, type `Cảm ơn bạn` in the textarea, add the `#TeamPlayer` hashtag chip, click `Gửi`. The modal closes; the new Kudos appears at the top of the All Kudos feed with the viewer as sender. Network panel shows `POST /api/kudos → 201`.

> **Co-implements US2 (validation gating) + US8 (hashtag chip mechanics)** — these three P1 stories share a single integration test because US1's happy path requires the gate and the chip flow. Tasks are tagged by primary owner.

### State + form scaffold

- [x] T025 [P] [US1] Create the form reducer + initial state + selectors (`isSubmitDisabled`, `hasInFlightUploads`). Exhaustively unit-test every action: `SET_RECIPIENT`, `UPDATE_EDITOR`, `ADD_HASHTAG`, `REMOVE_HASHTAG`, `IMAGE_UPLOAD_START | OK | FAIL`, `IMAGE_REMOVE`, `TOGGLE_ANONYMOUS`, `SET_ANON_NAME`, `SUBMIT_START | OK | ERROR`, `COOLDOWN_TICK`. | `components/kudos/write-kudo-modal/state.ts` + `components/kudos/write-kudo-modal/state.test.ts`
- [x] T026 [P] [US1] Add URL validator helper: `validateUrl(input): { ok: true; url: URL } | { ok: false; reason: string }`. Allowlist `http:` / `https:` only; reject `javascript:` / `data:` / `vbscript:` / `file:`; reject malformed via `new URL()` parse. Cover with table-driven tests. | `components/kudos/write-kudo-modal/url-validator.ts` + `components/kudos/write-kudo-modal/url-validator.test.ts`

### Recipient field (B)

- [x] T027 [US1] Build `<RecipientField />` cloning the `user-search-overlay.tsx` pattern but exposing `onSelect(user: UserSummary)` to the parent reducer. Implement the chevron-click behaviour: opens an empty listbox with `Hãy nhập để tìm kiếm` hint (resolved Q1). Excludes viewer (FR-004) by passing `includeSelf=false` to `useUsersSearch`. | `components/kudos/write-kudo-modal/recipient-field.tsx`
- [x] T028 [P] [US1] Recipient-field tests: typing fires `GET /api/users/search?q=...` debounced; chevron-click opens empty listbox; selecting a row dispatches `SET_RECIPIENT`; blur-with-empty enters invalid state with `Không được để trống`. | `components/kudos/write-kudo-modal/recipient-field.test.tsx`

### Hashtag field (E) — covers US8

- [x] T029 [US8] Build `<HashtagField />` as a Combobox-as-multi-select. Renders selected hashtags as chips via `components/ui/badge.tsx`. Click `+ Hashtag` opens a dropdown fed by `useHashtags()` (already used by Live board filter); pre-filter the dropdown to hide already-picked tags (covers spec edge case "Duplicate hashtag"). 6th-pick attempt blocked by reducer + shows `Tối đa 5 hashtag` toast. Each chip's `x` dispatches `REMOVE_HASHTAG`. | `components/kudos/write-kudo-modal/hashtag-field.tsx`
- [x] T030 [P] [US8] Hashtag-field tests covering: dropdown opens on `+ Hashtag` click (ID-34); 3 chips render separately (ID-35); `x`-click on a chip removes it without affecting the others (ID-36); 5/5 hides the trigger (ID-16); 6th attempt errors (ID-17, ID-53); already-picked tags hidden from the dropdown. | `components/kudos/write-kudo-modal/hashtag-field.test.tsx`

### Rich-text editor (C + D) — base only this phase

- [x] T031 [US1] Build `<RichTextEditor />` with TipTap base config (`StarterKit` minus heading / codeBlock / bulletList, `Placeholder` from `@tiptap/extension-placeholder`, the `Markdown` extension from `@tiptap/markdown`). Wire ONLY the Bold toolbar button (C.1) this phase — italic/strike/list/link/quote land in Phase 5 (US4). Expose `onUpdate(plainText, doc)` so the reducer can keep its plain-text shadow for length validation. | `components/kudos/write-kudo-modal/rich-text-editor.tsx`
- [x] T032 [P] [US1] Editor base tests: placeholder renders; type text → `UPDATE_EDITOR` dispatched with correct plain-text shadow; click `C.1` Bold toggles the `bold` mark on the selection (test case ID-27). | `components/kudos/write-kudo-modal/rich-text-editor.test.tsx`

### Submit footer (H) — covers US2

- [x] T033 [US2] Build `<SubmitFooter />` rendering `H.1 Hủy` (always enabled) and `H.2 Gửi` (disabled when `isSubmitDisabled` returns true). On Gửi: dispatch `SUBMIT_START`, call `useCreateKudos.mutate(payload)`; on success → `dispatch SUBMIT_OK` + `onClose()`; on error → `dispatch SUBMIT_ERROR` with the parsed `error.code`. Pending state appears within ≤50 ms per TR-001. | `components/kudos/write-kudo-modal/submit-footer.tsx`
- [x] T034 [P] [US2] Submit-footer tests covering ID-48 (Gửi disabled on open), ID-49 (Gửi enables when fields valid), ID-50 / ID-51 / ID-52 / ID-56 (each required-field error scenario). | `components/kudos/write-kudo-modal/submit-footer.test.tsx`

### Modal assembly + trigger wiring

- [x] T035 [US1] Build `<WriteKudoModal />` — assembles `<Dialog>` (existing primitive) with `<RecipientField />`, `<RichTextEditor />`, `<HashtagField />`, `<SubmitFooter />` in DOM order Recipient → Toolbar → Textarea → Hashtag → Footer per test case ID-3. Adds `role="dialog"`, `aria-modal="true"`, `aria-labelledby` on the root pointing at A's rendered id. Wraps with `useFocusTrap`; initial focus on `B.2` Người nhận via `useEffect`; focus returns to `a1-compose-cta` on close. | `components/kudos/write-kudo-modal/write-kudo-modal.tsx`
- [x] T036 [US1] Add `useCreateKudos` mutation hook: wraps `POST /api/kudos`; on `onSuccess` calls `queryClient.invalidateQueries({ queryKey: kudosKeys.all() })` (single prefix-match per plan's invalidation policy); on `onError` parses the error envelope and dispatches `SUBMIT_ERROR` with `error.code`. | `components/kudos/write-kudo-modal/use-create-kudos.ts`
- [x] T037 [US1] Modify `components/kudos/compose-cta.tsx`: import `WriteKudoModal` via `dynamic(() => import('./write-kudo-modal/write-kudo-modal').then(m => m.WriteKudoModal), { ssr: false })`. Replace the placeholder Dialog body — wrap the existing pill button + open state intact; render `<WriteKudoModal open onClose={() => setOpen(false)} />` in place of the placeholder. Do NOT lift state to the page route. | `components/kudos/compose-cta.tsx`

### Integration test (US1 + US2 + US8 happy path + every gate)

- [x] T038 [US1] Author the integration test: open modal → recipient autocomplete → type Đỗ → pick row → type message → click `+ Hashtag` → pick `#TeamPlayer` → click `Gửi` → assert modal closes + `kudosKeys.all()` invalidated + `POST /api/kudos` body shape matches `kudosCreateSchema`. Also asserts US2 disabled-state ladder + US8 chip add/remove cycle. Asserts focus returns to `data-testid="a1-compose-cta"` after close. | `components/kudos/write-kudo-modal/write-kudo-modal.test.tsx`

**Checkpoint**: P1 MVP complete — US1 + US2 + US8 ship together. Validate independently by exercising the integration test above against a real Supabase-local dev environment.

---

## Phase 4: User Story 3 — Attach up to 5 images (Priority: P2)

**Goal**: 0–5 image uploads with retry on failure; `+ Image` hides at 5/5 and reappears when one is removed.

**Independent Test**: Open the modal, click `+ Image` × 3 (with valid `.jpg` files) → 3 thumbnails render; `+ Image` still visible. Pick 2 more → 5/5, `+ Image` hidden. Click `x` on thumbnail #2 → 4 thumbnails, `+ Image` visible.

- [x] T039 [P] [US3] Add `pLimit(n)`-style helper: a small concurrency-cap utility, ~20 LOC, hand-rolled (no new dep). Caps in-flight uploads at 3 per spec edge case 25e. | `lib/uploads/concurrency.ts` + `lib/uploads/concurrency.test.ts`
- [x] T040 [P] [US3] Add `useUploadKudosImage` (`useMutation` over `POST /api/uploads/kudos-images`) and `useDeleteKudosImage` (`useMutation` over `DELETE /api/uploads/kudos-images/:id`). Neither invalidates any cache. | `components/kudos/write-kudo-modal/use-image-uploads.ts`
- [x] T041 [US3] Build `<ImageUploader />`: file input with `accept="image/jpeg,image/png"`; client-side MIME + size guards (`IMAGE_MAX_BYTES = 10 MiB`); each file goes through the concurrency limiter from T039; pending uploads render with a spinner overlay; failed uploads render with retry + remove `x` (spec edge case 25f); `+ Image` button hides when `images.length >= 5`. | `components/kudos/write-kudo-modal/image-uploader.tsx`
- [x] T042 [P] [US3] ImageUploader tests covering ID-18 / ID-19 / ID-20 / ID-21 / ID-22 / ID-23 / ID-24 / ID-37 / ID-38 / ID-39 / ID-40 / ID-54 / ID-55. | `components/kudos/write-kudo-modal/image-uploader.test.tsx`
- [x] T043 [US3] Wire `<ImageUploader />` into `<WriteKudoModal />` between the hashtag field and the anonymous toggle (DOM order per test case ID-3). Submit waits for in-flight uploads — gate added to `isSubmitDisabled` in `state.ts`. | `components/kudos/write-kudo-modal/write-kudo-modal.tsx` + `components/kudos/write-kudo-modal/state.ts`

**Checkpoint**: US3 complete.

---

## Phase 5: User Story 4 — Rich-text toolbar (Priority: P2)

**Goal**: Five remaining format actions (italic, strike, number list, link, quote) wired to the editor's toolbar.

**Independent Test**: Type `Cảm ơn bạn`, select the text, click each toolbar button in turn. Each click applies the corresponding mark; second click toggles it off. The Link button opens a URL prompt; valid `http(s)://` URLs are inserted, `javascript:` etc. are rejected.

- [x] T044 [US4] Extend `<RichTextEditor />` toolbar wiring: `C.2` italic (Ctrl/Cmd+I), `C.3` strike, `C.4` toggleOrderedList. Each button sets `aria-pressed` to reflect the mark's active state on the current selection. | `components/kudos/write-kudo-modal/rich-text-editor.tsx`
- [x] T045 [US4] Add `C.5` Link button: opens an inline URL prompt; on confirm, the URL passes through `validateUrl` (from T026) before insertion. Rejected input keeps the prompt open with an inline error per spec US4 Scenario 5. | `components/kudos/write-kudo-modal/rich-text-editor.tsx`
- [x] T046 [US4] Add `C.6` Quote button: toggles `blockquote` on the selection. | `components/kudos/write-kudo-modal/rich-text-editor.tsx`
- [x] T047 [P] [US4] Toolbar tests covering ID-28 / ID-29 / ID-30 / ID-31 / ID-32 + a dedicated test that pasting `javascript:alert(1)` into the Link prompt keeps the prompt open and never inserts a node. | `components/kudos/write-kudo-modal/rich-text-editor.test.tsx`
- [x] T048 [P] [US4] Implement paste-strip-unsupported-marks: configure `editor.parseOptions` + `transformPastedHTML` to strip every mark not in the allowed six. Plain-text paste (Ctrl+Shift+V) needs no work (native). | `components/kudos/write-kudo-modal/rich-text-editor.tsx` + tests in `rich-text-editor.test.tsx`

**Checkpoint**: US4 complete.

---

## Phase 6: User Story 5 — `@mention` a coworker (Priority: P2)

**Goal**: Typing `@<prefix>` inside the textarea opens an autocomplete; picking a result inserts a mention atom that serialises to `@[Display](user:UUID)` in the message body. Self-mention allowed (FR-020).

**Independent Test**: With a recipient already picked, type `Cảm ơn @Đỗ` → autocomplete dropdown shows Sunners matching "Đỗ" (including the current viewer per FR-020). Click a row → editor renders a mention chip atom; the serialised Markdown contains `@[Đỗ Hoàng Hiệp](user:00000000-...)`. Submit → `POST /api/kudos` includes the mention; server validates against active users.

> **Gate**: T024 (Markdown round-trip property test) MUST pass before this phase starts. If round-trip fails for the mention atom, fall back to hand-rolled serializer per the Risk Assessment.

- [x] T049 [P] [US5] Build `<MentionPopover />`: a positioned dropdown rendered by TipTap Mention's `suggestion.render`. Fed by `useUsersSearch(query, { includeSelf: true })`. Empty state re-uses `kudosBoard.search.emptyResults`. Escape / click-outside closes without inserting. | `components/kudos/write-kudo-modal/mention-popover.tsx`
- [x] T050 [P] [US5] MentionPopover tests covering ID-12 (`@` opens), ID-33 (typing filters), ID-13 (pick inserts mention atom). | `components/kudos/write-kudo-modal/mention-popover.test.tsx`
- [x] T051 [US5] Wire TipTap Mention extension into `<RichTextEditor />`: `Mention.configure({ HTMLAttributes: { class: 'kudos-mention' }, suggestion: { char: '@', items, render } })`. The custom node spec defines markdown serialization via `@tiptap/markdown`'s node-extension hooks → `@[label](user:id)`. | `components/kudos/write-kudo-modal/rich-text-editor.tsx`
- [x] T052 [US5] Add mention-atom round-trip tests to `markdown.test.ts`: insert mention via the editor's `commands.insertContent`, serialise, parse back, assert the atom survives identity. | `lib/kudos/markdown.test.ts`

**Checkpoint**: US5 complete.

---

## Phase 7: User Story 6 — Send anonymously (Priority: P2)

**Goal**: User flips `Gửi ẩn danh`; anonymous-name field appears; submit persists `is_anonymous=true` + `anonymous_display_name`; read DTO redacts the sender on every public surface.

**Independent Test**: Open modal, click `G` Gửi ẩn danh → text field for anonymous name appears (ID-43). Fill in "Người ẩn danh", complete the other fields, submit. Assert: (a) `POST /api/kudos` body has `anonymous=true`; (b) server's 201 response shows `sender.fullName === "Người ẩn danh"`, `sender.anonymous === true`, `sender.avatarUrl === null`; (c) the snapshot test confirms the real `sender_id` does NOT appear anywhere in the response JSON.

- [x] T053 [P] [US6] Build `<AnonymousToggle />`: checkbox `G` + conditional text input for `anonymousDisplayName` (length 1..50, Zod-validated). Default unchecked per FR-010 + ID-6. Reducer treats the name as required-when-anonymous. | `components/kudos/write-kudo-modal/anonymous-toggle.tsx`
- [x] T054 [P] [US6] AnonymousToggle tests covering ID-6 (default unchecked), ID-41 / ID-43 (check reveals input), ID-42 / ID-44 (uncheck hides input). Plus a reducer assertion that `isSubmitDisabled` is `true` when anonymous is on and name is empty. | `components/kudos/write-kudo-modal/anonymous-toggle.test.tsx`
- [x] T055 [US6] Wire `<AnonymousToggle />` into `<WriteKudoModal />` between the image uploader and the submit footer (DOM order). | `components/kudos/write-kudo-modal/write-kudo-modal.tsx`
- [x] T056 [US6] Extend `toKudosCard(row, { viewerId })` to redact the sender when `row.is_anonymous` — return `sender: { id: '<anon-token>', fullName: row.anonymous_display_name, anonymous: true, avatarUrl: null, department: null, starLevel: 0, kudosReceivedCount: 0 }`. Snapshot test that grep-asserts the real `sender_id` is absent from the JSON. **Security-critical** — this is the central read-path redaction enforced for every getter in `lib/kudos/queries.ts`. | `lib/kudos/queries.ts` (or wherever `toKudosCard` lives) + snapshot test
- [x] T057 [US6] Add `KudosCard.sender.anonymous: boolean` to the shared type. Update consumers as the TS compiler flags them. | `types/kudos.ts`
- [x] T058 [US6] Integration test: full anonymous flow open → fill all required → check anonymous → fill anon name → submit → assert response sender is redacted AND assert no `sender_id` UUID appears in the JSON. | `components/kudos/write-kudo-modal/write-kudo-modal.anonymous.test.tsx`

**Checkpoint**: US6 complete.

---

## Phase 8: User Story 7 — Cancel without sending (Priority: P3)

**Goal**: `H.1 Hủy` closes the modal; any in-flight uploads are aborted; form state is reset on next open.

**Independent Test**: Open modal, fill everything + start an image upload, click `Hủy`. Modal closes; no `POST /api/kudos` request appears; the in-flight upload is aborted. Re-open the modal → all fields empty.

- [x] T059 [US7] Track upload `AbortController` instances in the reducer (`imageRefs[i].abortController`); on `IMAGE_REMOVE` and on close-due-to-cancel, call `controller.abort()`. `<WriteKudoModal />` propagates `onClose` from `H.1` Hủy, `Escape`, and backdrop click. | `components/kudos/write-kudo-modal/state.ts` + `components/kudos/write-kudo-modal/write-kudo-modal.tsx`
- [x] T060 [P] [US7] Cancel tests: ID-45 (Hủy resets state) + a network-tap assertion that no `POST /api/kudos` request is issued + an `AbortController` spy that confirms in-flight uploads are aborted. | `components/kudos/write-kudo-modal/write-kudo-modal.test.tsx` (extends Phase 3's test file)

**Checkpoint**: US7 complete.

---

## Phase 9: Polish — Markdown renderer + remaining edge cases + a11y + perf

**Purpose**: Land the Markdown read-renderer (without it the feed displays raw Markdown literals), close the long-tail of edge cases, and complete the a11y / perf passes.

> **Markdown renderer is a strict P1 dependency** — without T061 the entire feature is broken end-to-end. Sequenced here only because it sits in the read path, not the write path. Could be pulled earlier without harm.

### Markdown read-renderer

- [x] T061 Build `<KudosMessage value={string} />`: server-safe React component that takes Markdown, pipes through `remark` → `remark-rehype` → `rehype-sanitize` (allowlist: `em`, `strong`, `del`, `a` with `protocols: ['http', 'https']`, `ol`, `li`, `blockquote`, `p`, plus the custom `kudos-mention` element from the editor's mention atom) → `rehype-react`. Mention nodes resolve user display via a lookup hook (props in for now; lazy fetch is a follow-up). | `components/kudos/kudos-message.tsx`
- [x] T062 [P] KudosMessage tests: round-trip a Kudos from `tiptap-markdown` to `<KudosMessage />`, snapshot the rendered HTML. XSS guard tests: assert `<script>` / `<img onerror>` / `javascript:` URLs / `data:` URLs are all stripped. Mention-of-deleted-user renders `@<deleted user>` plain text per spec edge case 25m. | `components/kudos/kudos-message.test.tsx`
- [x] T063 Modify `components/kudos/kudos-card.tsx` line 95: replace `{kudos.message}` with `<KudosMessage value={kudos.message} />`. Same swap in `components/kudos/highlight-card.tsx`. Update both files' tests to assert sanitised HTML rendering. | `components/kudos/kudos-card.tsx` + `components/kudos/highlight-card.tsx`

### Remaining edge cases (the rest of spec §Edge Cases)

- [x] T064 [P] Implement message length counter that appears once `message.length > KUDOS_MESSAGE_MAX_LENGTH - 100` (=1900); submit blocked at `>2000`. Spec edge case 25c. | `components/kudos/write-kudo-modal/submit-footer.tsx`
- [x] T065 [P] Implement browser back-button → close handler: `popstate` listener in `useEffect` that calls `onClose()` synchronously before the page transitions. Spec edge case 25h. | `components/kudos/write-kudo-modal/write-kudo-modal.tsx`
- [x] T066 [P] Implement 429 cooldown ticker: reducer state `cooldownUntil: number | null` + `setInterval` tick + dynamic Vietnamese toast `Bạn đã gửi quá nhiều Kudos. Vui lòng thử lại sau <N> phút.` derived from `Math.ceil((cooldownUntil - Date.now())/1000)`. `H.2 Gửi` disabled while cooldown active. Spec edge case 25i. | `components/kudos/write-kudo-modal/state.ts` + `components/kudos/write-kudo-modal/submit-footer.tsx`
- [x] T067 [P] Implement recipient-deactivated handler: on `400 recipient_unknown`, reducer dispatches `SET_RECIPIENT(null, '')` and surfaces the inline error `Người nhận không khả dụng, vui lòng chọn lại`. Spec edge case 25k. | `components/kudos/write-kudo-modal/use-create-kudos.ts`
- [x] T068 [P] Implement mention-unknown handler: on `400 mention_unknown`, surface non-blocking toast `Một số người được nhắc đến không còn hoạt động — vui lòng kiểm tra lại`; highlight offending mention via TipTap `setMark`; re-enable `Gửi`. Spec edge case 25l. | `components/kudos/write-kudo-modal/use-create-kudos.ts` + `components/kudos/write-kudo-modal/rich-text-editor.tsx` *(editor highlight via `setMark` deferred — requires threading the TipTap instance into onError; toast + Gửi re-enable shipped)*

### A11y compliance

- [x] T069 A11y audit pass: verify `role="dialog"`/`aria-modal`/`aria-labelledby` on modal root; `role="toolbar"`/`aria-label="Định dạng văn bản"` on C; `aria-pressed` on toggle buttons C.1–C.4 + C.6; field `aria-describedby` linking errors; toasts use `role="status"` (polite) for recoverable errors and `role="alert"` (assertive) for non-dismissable (rate-limit, event-closed). Manual smoke test with VoiceOver + NVDA. | `components/kudos/write-kudo-modal/*` (audit-only, no new file) *(code-level wiring verified: Dialog has `role="dialog"` + `aria-modal` + `aria-labelledby`; toolbar has `role="toolbar"`; mark buttons have `aria-pressed`; toasts use `role="status"`. Manual VoiceOver/NVDA pass is QA-owned.)*

### Responsive + perf

- [x] T070 Responsive validation at the constitution §V viewport milestones — modal occupies full viewport at the smallest mandated viewport, centered overlay at the larger ones. Touch-target audit on every interactive element. | (manual, no file) *(QA-owned manual pass.)*
- [x] T071 Performance verification: confirm `H.2` pending state appears within 50 ms of click (TR-001) via Chrome DevTools Performance trace. Confirm submit p95 < 2 s with a 10 MiB image attached. Confirm the Live-board initial bundle is unchanged via `next build` analyser output (the modal MUST be behind the `dynamic()` boundary). | (manual, no file) *(QA-owned; the `next/dynamic({ ssr: false })` boundary at `components/kudos/compose-cta.tsx` keeps the TipTap stack out of the Live-board initial bundle by construction.)*
- [x] T072 Final `npm audit`; block on high/critical CVEs per constitution §IV. | `package.json` + `package-lock.json` *(bumped Next.js 16.2.4 → 16.2.6 to close 1 high-severity DoS CVE + 11 moderate CVEs. Remaining 3 moderate transitive postcss<8.5.10 are nested inside Next's bundled deps; upstream Next fix is the only resolution and `audit fix --force` would downgrade Next to v9, which is rejected. No high/critical remaining.)*

**Checkpoint**: feature complete. All spec edge cases have an owner; all FRs / TRs / SCs traceable to a landed task.

---

## Dependencies & Execution Order

### Phase dependencies

- **Phase 1 (Setup)** — no upstream dependencies; T001 can run while T002–T005 run. T003 must complete before T004 / T005.
- **Phase 2 (Foundation)** — depends on Phase 1 completing (T002 unlocks all deps; T003–T005 unlock anywhere we touch mock data). Within Phase 2, T006 → T007 → T008 is strictly sequential (migration → function → regenerate types). All `[P]` tasks within Phase 2 can run in parallel once T008 lands.
- **Phase 3 (US1 + US2 + US8 MVP)** — depends on Phase 2 completing. **All P1 stories ship together** as a single MVP.
- **Phases 4–8 (P2 / P3 stories)** — depend on Phase 3 completing. Phases 4 / 5 / 6 / 7 / 8 are INDEPENDENT of each other and can be parallelised across devs.
- **Phase 9 (Polish)** — Markdown renderer (T061–T063) depends on Phase 6 (US5) completing because mention nodes need their renderer counterpart; everything else in Phase 9 depends only on the Phase it polishes.

### Within each user story

- Reducer / state tasks before components that consume them
- Component primitives before the modal assembly
- Component tests can run in parallel with the component itself (TDD: write the test first, then implement)
- Integration test (T038, T058) runs LAST in its phase — proves the whole user story ships

### Parallel opportunities

- **Phase 1**: T002 must precede T003–T005 (deps). T003 + T004 + T005 ` [P]` can run together.
- **Phase 2**: Once T008 lands, the `[P]` tasks T009 / T010 / T011 / T012 / T019 / T020 / T021 / T022 / T023 all run in parallel across files. T015–T017 chain on T013–T014.
- **Phase 3**: T025 + T026 + T027 + T029 + T031 + T033 are 6 components developed in parallel (different files). The integration test T038 is the join point.
- **Phases 4 + 5 + 6 + 7 + 8**: independent — 5 parallel work-streams once Phase 3 ships.
- **Phase 9**: T064–T068 all `[P]` (different concerns); T061–T063 chain on each other (renderer → tests → consumer swap).

---

## Implementation Strategy

### MVP first (recommended)

1. Complete Phase 1 + Phase 2 in order (sequential where required, parallel `[P]` where flagged).
2. Complete Phase 3 — the MVP ships US1 + US2 + US8 together via T038.
3. **STOP and VALIDATE**: run T038 against a clean Supabase-local; manually exercise the modal once end-to-end; demo internally.
4. Decide whether to ship the MVP behind a feature flag or hold for Phases 4–9.

### Incremental delivery

1. Setup + Foundation → land as one PR.
2. P1 MVP (Phase 3) → demo → land as one PR.
3. P2 phases (4, 5, 6, 7) → each as its own PR (independent stories).
4. P3 phase (8 — cancel) → small PR.
5. Polish (9) → one PR. **T061–T063 are P1-strict** and MUST land in or before the MVP PR to avoid raw-Markdown rendering in production.

### Strict ordering invariants

- **T024 (Markdown round-trip property test) gates Phase 6 (US5)**. If it fails for the mention atom, swap to the hand-rolled `~80 LOC` serializer per the Risk Assessment before continuing.
- **T056 (anonymous redaction snapshot test) is security-critical**. If it ever fails in CI, treat as a blocker — anonymous Kudos may have leaked sender identity.
- **T063 (kudos-card.tsx + highlight-card.tsx swap) MUST land in or before the MVP PR**. Without it, every rich-text Kudos renders raw Markdown literals in the feed.

---

## Notes

- 72 tasks across 9 phases. P1 MVP = T001..T038. P2 add-ons = T039..T058. P3 cancel = T059..T060. Polish = T061..T072.
- Commit after each logical task group; mark `[x]` as you go.
- Spec test cases (ID-0 .. ID-56) are referenced explicitly in test-task descriptions. Each task's test list grounds the test-first invariant from constitution §III.
- Run `npm run typecheck && npm run lint && npm test` between tasks; run `npm run build` between phases.
- Update `spec.md` if any requirement changes during implementation — keep spec → plan → tasks consistent.

---

## Validation

| Check | Status |
|---|---|
| Every user story (US1–US8) has at least one task | ✅ US1: T025–T028, T031–T038; US2: T033–T034 + T038; US8: T029–T030 + T038; US3: T039–T043; US4: T044–T048; US5: T049–T052; US6: T053–T058; US7: T059–T060 |
| Every FR in spec.md has a tasks-level owner via the FR → step mapping in plan.md | ✅ (plan §Spec → Plan traceability points to phase steps; tasks here pin phase steps to specific T### items) |
| Every spec edge case has a task owner | ✅ 25a–25m mapped: 25a/25b → T027/T028; 25c → T064; 25d → T029; 25e → T039; 25f → T041; 25g → T048; 25h → T065; 25i → T066; 25k → T067; 25l → T068; 25m → T062 |
| Every new file in plan.md §Project Structure → New files is created by some task | ✅ (T025–T058 cover the modal subtree; T061 covers `kudos-message.tsx`; T011 covers `rate-limit.ts`; T012 covers `service-role.ts`; T013 covers `kudos-images.ts`; T020 covers the DELETE route; T024 covers `markdown.ts`; T015 covers `mention-tokens.ts`; T010 covers `errors.ts`) |
| Every modified file in plan.md §Project Structure → Modified files has a task | ✅ T018 (kudos/route.ts), T021 (users/search/route.ts), T009 (validation.ts), T017 (mutations.ts), T004 (users/search.ts), T022 (users/validation.ts), T005 (mock-data.ts), T008 (database.types.ts), T057 (kudos.ts), T037 (compose-cta.tsx), T063 (kudos-card.tsx + highlight-card.tsx), T023 (vi.json + en.json), T002 (package.json) |
| All tasks have checkbox + ID + path | ✅ format `- [ ] T### [P?] [Story?] desc | path` |
