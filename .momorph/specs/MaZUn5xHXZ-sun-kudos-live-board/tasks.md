# Tasks: Sun* Kudos — Live Board

**Frame**: `MaZUn5xHXZ-sun-kudos-live-board`
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required)
**Note**: `design-style.md` is intentionally omitted per project convention — visual specs are fetched per-component via `query_section` / `get_media_files` at implementation time.

---

## Task Format

```
- [ ] T### [P?] [Story?] Description | file/path.ts
```

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User-story label (US1, US2, …); omitted in Setup / Foundation / Polish phases
- **|**: File path the task touches

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare assets and confirm Figma source-of-truth before touching code.

- [ ] T001 Pull design assets from Figma `MaZUn5xHXZ` (KV background, KUDOS logomark, Spotlight backplate, divider, Mở-quà icon, pencil/magnifier/heart-active/heart-inactive icons) via `mcp__momorph__get_media_files` | public/assets/sun-kudos/
- [ ] T002 [P] Sanity-check the Figma Node IDs from spec.md §Screen Components still resolve via `mcp__momorph__get_node` (skip if assets in T001 already verified the tree) | (read-only; no file output)

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: Install React Query, ship the DB schema + RLS + storage bucket, build the 11 missing UI primitives, hooks, service scaffolds, design tokens, and i18n keys.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

### Tooling (sequential — Toast mount waits on T024)

- [ ] T003 Add `@tanstack/react-query ^5` (runtime) and `@tanstack/react-query-devtools ^5` (devDep); run `npm audit` (fail if high/critical CVEs) | package.json, package-lock.json
- [ ] T004 Create QueryClientProvider factory (default queries: `refetchOnWindowFocus: true`, `staleTime: 30s`, `gcTime: 5m`) | lib/kudos-board/query-client.tsx
- [ ] T005 Mount `<QueryClientProvider>` at the root layout (devtools panel guarded by `NODE_ENV !== 'production'`) | app/layout.tsx

### Database (sequential — migration ordering matters)

- [ ] T006 Author migration: create 8 tables (`departments`, `hashtags`, `kudos`, `kudos_hashtags`, `kudos_images`, `likes`, `secret_boxes`, `special_days`) with all columns, `CHECK` constraints (message 1–2000 chars, `kudos_images` ≤5 per kudos, `likes.credit_amount` ∈ {1,2}), unique `(kudos_id, user_id)` on `likes`, indices per plan §Backend approach | supabase/migrations/20260512<HHMMSS>_kudos_board.sql
- [ ] T007 Append RLS policies to the same migration: `kudos` (SELECT all auth, INSERT sender_id=uid + sender≠recipient, no UPDATE/DELETE); `likes` (SELECT all auth, INSERT user_id=uid + DB trigger blocks self-like, DELETE user_id=uid); `secret_boxes` (SELECT/UPDATE owner only); `special_days`/`departments`/`hashtags` (SELECT all auth, write `service_role` only); `kudos_hashtags`/`kudos_images` inherit through `kudos` | supabase/migrations/20260512<HHMMSS>_kudos_board.sql
- [ ] T008 Append triggers to the same migration: `trg_kudos_like_count` (AFTER INSERT/DELETE ON likes, `SECURITY DEFINER`, COUNT-of-rows semantics — increments by 1, never by credit_amount) + `trg_kudos_no_self_like` (BEFORE INSERT ON likes, rejects user_id = kudos.sender_id) | supabase/migrations/20260512<HHMMSS>_kudos_board.sql
- [ ] T009 Append storage bucket + storage RLS to the same migration: `INSERT INTO storage.buckets (id, name, public) VALUES ('kudos-images', 'kudos-images', false) ON CONFLICT DO NOTHING;` + `storage.objects` policies (SELECT all auth, INSERT path LIKE auth.uid()/%, no UPDATE/DELETE) | supabase/migrations/20260512<HHMMSS>_kudos_board.sql
- [ ] T010 [P] Append idempotent seed rows for `departments` (~10 Sun* departments) and `hashtags` (~15 starter tags incl. `#Dedicated`, `#Inspiring`, `#IDOL GIỚI TRẺ`) using `INSERT … ON CONFLICT DO NOTHING` | supabase/seed.sql
- [ ] T011 Apply migration locally via `supabase db reset` and verify all 8 tables + RLS policies + triggers + storage bucket created | (verification only)
- [ ] T012 Regenerate Supabase types: `supabase gen types typescript --local > types/database.types.ts` | types/database.types.ts
- [ ] T013 Author shared frontend types derived from the generated DB types (`Kudos`, `KudosWithRelations`, `Like`, `Hashtag`, `Department`, `SecretBox`, `Stats`, `LeaderboardEntry`, `SpotlightNode`, `ActivityRow`) | types/kudos.ts

### UI primitives (all [P], each ≤200 LOC, tests colocated)

- [ ] T014 [P] Build Button primitive with variant + size props (primary, secondary, ghost) | components/ui/button.tsx, components/ui/button.test.tsx
- [ ] T015 [P] Build Card primitive (root + header + body slots) | components/ui/card.tsx, components/ui/card.test.tsx
- [ ] T016 [P] Build Input primitive (text/search variants, left-icon slot, error state) | components/ui/input.tsx, components/ui/input.test.tsx
- [ ] T017 [P] Build Avatar primitive (Next.js `<Image fill>`, fallback initials, sizes sm/md/lg) | components/ui/avatar.tsx, components/ui/avatar.test.tsx
- [ ] T018 [P] Build Badge primitive (used for star-count tier badges 1★/2★/3★) | components/ui/badge.tsx, components/ui/badge.test.tsx
- [ ] T019 [P] Build Tooltip primitive (hover-delayed, focus-visible, `role="tooltip"`) | components/ui/tooltip.tsx, components/ui/tooltip.test.tsx
- [ ] T020 [P] Build Dialog primitive (focus-trap, Esc-to-close, `aria-modal`) — used by send-Kudos stub + secret-box stub | components/ui/dialog.tsx, components/ui/dialog.test.tsx
- [ ] T021 [P] Build Combobox primitive (combobox/listbox pattern, arrow-key + Enter, `aria-expanded`/`aria-activedescendant`) — used by filter dropdowns + user-search overlay | components/ui/combobox.tsx, components/ui/combobox.test.tsx
- [ ] T022 [P] Build Pagination primitive (`Prev` / numbered links / `Next`, `aria-disabled` at ends, accepts `page` + `totalPages` props) | components/ui/pagination.tsx, components/ui/pagination.test.tsx
- [ ] T023 [P] Build Lightbox primitive (full-size image overlay, Esc-to-close, prev/next arrows) | components/ui/lightbox.tsx, components/ui/lightbox.test.tsx
- [ ] T024 [P] Build Toast primitive + `ToastProvider` context (queue, auto-dismiss 3s, `aria-live="polite"`) | components/ui/toast.tsx, components/ui/toast.test.tsx
- [ ] T025 Mount `<ToastProvider>` at the root layout (depends on T024) | app/layout.tsx

### Cross-cutting hooks (root `hooks/` per constitution §I; all [P])

- [ ] T026 [P] Build `useClipboard` (`{ copy, supported }`, wraps `navigator.clipboard.writeText` with try/catch) | hooks/use-clipboard.ts, hooks/use-clipboard.test.ts
- [ ] T027 [P] Build `useDebounce` (value debouncer, configurable delay) | hooks/use-debounce.ts, hooks/use-debounce.test.ts
- [ ] T028 [P] Build `useFocusTrap` (focus-cycle within container, restore on close) | hooks/use-focus-trap.ts, hooks/use-focus-trap.test.ts
- [ ] T029 [P] Build `useWindowKey` (key listener that ignores typing in form fields) | hooks/use-window-key.ts, hooks/use-window-key.test.ts

### Spotlight-specific hook (co-located per existing `lib/awards/use-scroll-spy.ts` precedent)

- [ ] T030 Build `usePanZoom` (mouse + touch pan, wheel zoom, programmatic transform setter) | lib/kudos/use-pan-zoom.ts, lib/kudos/use-pan-zoom.test.ts

### Service scaffolds + URL state (mostly [P])

- [ ] T031 [P] Build timestamp formatters (`formatKudosTimestamp` → `HH:mm - MM/DD/YYYY`, `formatTickerTimestamp` → `HH:MMPM`) | lib/kudos/format.ts, lib/kudos/format.test.ts
- [ ] T032 [P] Build pure `getStarLevel(kudosReceivedCount: number): 0|1|2|3` (1★ ≥10, 2★ ≥20, 3★ ≥50; >3 returns 3 per Q5 default) | lib/kudos/star-levels.ts, lib/kudos/star-levels.test.ts
- [ ] T033 [P] Build `rankHighlightTopN` helper (sort by `like_count DESC, created_at DESC`) | lib/kudos/ranking.ts, lib/kudos/ranking.test.ts
- [ ] T034 [P] Author Zod schemas: `kudosCreateSchema`, `likeToggleSchema`, `paginationParamsSchema`, `filterParamsSchema` | lib/kudos/validation.ts
- [ ] T035 [P] Author TanStack Query key registry (`kudosKeys.list(filter, page)`, `kudosKeys.highlight(filter)`, `kudosKeys.spotlight(filter)`, `kudosKeys.activity()`, `kudosKeys.myStats()`, `kudosKeys.leaderboardGifts()`, `usersKeys.search(q)`, etc.) | lib/kudos/query-keys.ts
- [ ] T036 [P] Author Zod schemas for user search (`q: 1..100 chars`) | lib/users/validation.ts
- [ ] T037 [P] Build URL-state parser/serializer (`parseFilterParams`, `serializeFilterParams`; filter change resets `page=1`; single-filter changes preserve the other) | lib/kudos-board/url-state.ts, lib/kudos-board/url-state.test.ts
- [ ] T038 Scaffold `lib/kudos/queries.ts` with `'server-only'` import + typed signatures (`getHighlight`, `getAllKudosPage`, `getSpotlight`, `getActivityTicker`, `getMyStats`, `getGiftLeaderboard`, `getHashtags`, `getDepartments`) — bodies implemented per-story | lib/kudos/queries.ts
- [ ] T039 Scaffold `lib/kudos/mutations.ts` with `'server-only'` import + typed signatures (`toggleLike`, `sendKudos`, `openNextSecretBox`) | lib/kudos/mutations.ts
- [ ] T040 Scaffold `lib/users/search.ts` with `'server-only'` import + `searchUsers(q)` signature | lib/users/search.ts
- [ ] T041 Scaffold `lib/secret-boxes/service.ts` with `'server-only'` import + `openNext(userId)` signature | lib/secret-boxes/service.ts
- [ ] T042 [P] Author API response helper (`respond.ok(data)`, `respond.error(code, message, status)`) that strips internals per constitution §IV | lib/api/respond.ts, lib/api/respond.test.ts

### Test fixtures + factories

- [ ] T043 [P] Author factory helpers (`createUser`, `createKudos`, `createLike`, `createSecretBox`, `createSpecialDay`) | tests/factories/kudos.ts

### i18n + design tokens

- [ ] T044 [P] Add `kudosBoard.*` namespace to Vietnamese bundle (heroTitle, composePlaceholder, searchSunnerCta, spotlightSearchPlaceholder, section titles, filter labels, stats labels, leaderboard titles, empty states, star-level tooltip lines, copy-link toast, clipboard fallback, validation messages) | lib/i18n/messages/vi.json
- [ ] T045 [P] Mirror `kudosBoard.*` namespace in the English bundle (use existing translation conventions) | lib/i18n/messages/en.json
- [ ] T046 [P] Add Kudos design tokens (`--color-kudos-card`, `--color-kudos-bg`, `--color-kudos-heart-active`, `--color-kudos-heart-inactive`, etc.) under `@theme inline` | app/globals.css

**Checkpoint**: Foundation ready — every user story can now start in parallel (subject to staffing). Each subsequent phase ships migration→service→route→component→test as a vertical slice.

---

## Phase 3: User Story 9 — All Kudos feed with `Load more` (Priority: P1) 🎯 MVP

**Goal** *(revamped 2026-05-12 from numbered pagination to manual `Load more` — see Q7 resolution in spec)*: Authenticated user lands on `/sun-kudos` and sees the first batch (20 Kudos). A `Load more` button at the bottom of the list fetches and appends the next batch on click. The button hides when all batches are loaded.

**Independent Test**: With ≥21 Kudos seeded, visit `/sun-kudos` — see Highlight skeleton (built later), the first 20 cards, and a `Load more` button. Click it → 20 more cards append (existing 20 stay in place). Click again until exhausted → button hides. Empty system → shows `Hiện tại chưa có Kudos nào.` and `Load more` is hidden.

### Backend (US9)

- [ ] T047 [US9] Implement `getAllKudosPage({ page, limit, hashtagId, departmentId, viewerId })` returning `{ items, page, limit, total, totalPages }` (joins sender + recipient profiles, hashtags, image strip, `viewerHasLiked` boolean per row) | lib/kudos/queries.ts
- [ ] T048 [US9] Implement `GET /api/kudos` Route Handler (Zod-validate query, auth check, call `getAllKudosPage`, return JSON via `respond.ok`) | app/api/kudos/route.ts
- [ ] T049 [P] [US9] Integration test against real Supabase: paginated response shape, filter-aware results, RLS denies anonymous | app/api/kudos/route.test.ts

### Frontend (US9)

- [ ] T050 [P] [US9] Build `KudosCardImageStrip` (renders up to 5 `<Image>` thumbnails, click opens Lightbox) | components/kudos/kudos-card-image-strip.tsx, components/kudos/kudos-card-image-strip.test.tsx
- [ ] T051 [P] [US9] Build `KudosCardActions` (heart count + heart toggle button — wired in US4 — and `Copy Link` button — wired in US5) | components/kudos/kudos-card-actions.tsx, components/kudos/kudos-card-actions.test.tsx
- [ ] T052 [US9] Build `KudosCard` (composes sender/recipient `Avatar` + name + star `Badge`, `formatKudosTimestamp`, 5-line content clamp, hashtag chip row clamped to 5 + `…`, image strip, actions bar) | components/kudos/kudos-card.tsx, components/kudos/kudos-card.test.tsx
- [ ] T053 [US9] Build `AllKudosFeed` (accepts `initial: PaginatedKudos` from Server Component; accumulates batches in client state; `Load more` button fetches next via `GET /api/kudos?page=N+1`; hides button when `items.length >= total`; renders `Hiện tại chưa có Kudos nào.` empty state when initial batch is empty) | components/kudos/all-kudos-feed.tsx, components/kudos/all-kudos-feed.test.tsx
- [ ] T054 [US9] Create route loading skeleton | app/(authenticated)/sun-kudos/loading.tsx
- [ ] T055 [US9] Create route error boundary (generic error UI with retry) | app/(authenticated)/sun-kudos/error.tsx
- [ ] T056 [US9] Create board client wrapper (`HydrationBoundary` + section layout grid for hero / Highlight / Spotlight / Feed / Sidebar — other regions are placeholders for later stories) | app/(authenticated)/sun-kudos/kudos-board-client.tsx
- [ ] T057 [US9] Create Server Component page (auth check via `createClient`, prefetch `getAllKudosPage` page 1 into the QueryClient, render `KudosBoardClient`) | app/(authenticated)/sun-kudos/page.tsx
- [ ] T058 [P] [US9] Integration test: page renders initial batch + lightbox opens on thumbnail click + 5-line clamp + 5-hashtag clamp visible | components/kudos/all-kudos-feed.test.tsx
- [ ] T059 [P] [US9] Integration test: `Load more` click appends next batch, button hides when all loaded, empty system shows `Hiện tại chưa có Kudos nào.` | components/kudos/all-kudos-feed.test.tsx

**Checkpoint**: User Story 9 complete — feed works end-to-end. Highlight + Spotlight + Sidebar regions render as placeholders.

---

## Phase 4: User Story 2 — Highlight Kudos carousel (Priority: P1)

**Goal**: Top-5 most-liked Kudos render in a carousel above the feed; user navigates with `Prev`/`Next` arrows; indicator `n/5` updates; ends disabled.

**Independent Test**: With ≥5 seeded likes, visit `/sun-kudos`, see Highlight carousel with center card prominent, indicator `1/5`, `Prev` disabled. Click `Next` → indicator `2/5`. Click through to `5/5`, `Next` disabled. <5 entries → indicator `n/n`, both arrows disabled when n=1.

### Backend (US2)

- [ ] T060 [US2] Implement `getHighlight({ hashtagId, departmentId, viewerId })` returning top-5 Kudos by `like_count DESC, created_at DESC` (uses `rankHighlightTopN` helper) | lib/kudos/queries.ts
- [ ] T061 [US2] Implement `GET /api/kudos/highlight` Route Handler | app/api/kudos/highlight/route.ts
- [ ] T062 [P] [US2] Integration test: highlight endpoint returns top-5 ordered + filter-aware | app/api/kudos/highlight/route.test.ts

### Frontend (US2)

- [ ] T063 [P] [US2] Build `HighlightCard` (visually emphasised variant of `KudosCard`; faded when not active) | components/kudos/highlight-card.tsx, components/kudos/highlight-card.test.tsx
- [ ] T064 [US2] Build `HighlightCarousel` (B.2 + B.5 — local slide index state, arrow buttons with `aria-disabled`, indicator `n/N` in a live region, both top arrows and bottom controls bound to the same state) | components/kudos/highlight-carousel.tsx, components/kudos/highlight-carousel.test.tsx
- [ ] T065 [US2] Server-prefetch highlight into the page Server Component; render carousel above feed via `KudosBoardClient` | app/(authenticated)/sun-kudos/page.tsx, app/(authenticated)/sun-kudos/kudos-board-client.tsx
- [ ] T066 [P] [US2] Integration test: arrows navigate, ends disable correctly, indicator updates, <5 entries degrades gracefully | components/kudos/highlight-carousel.test.tsx

**Checkpoint**: Highlight + Feed both render against a shared filter context.

---

## Phase 5: User Story 3 — Filter Highlight + All Kudos by Hashtag / Phòng ban (Priority: P1)

**Goal**: Two dropdown filters above Highlight share state with the feed via URL params; selecting a Hashtag or Phòng ban re-renders both lists; clicking a hashtag chip on a card sets the Hashtag filter.

**Independent Test**: Open Hashtag dropdown → list of hashtags from DB. Select `#Dedicated` → both lists filter, URL gains `?hashtag=…&page=1`. Clear → both lists restore. Repeat for Phòng ban. Click `#Inspiring` chip on a card → URL Hashtag filter set to that tag.

### Backend (US3)

- [ ] T067 [P] [US3] Implement `getHashtags()` returning all hashtags sorted by name | lib/kudos/queries.ts
- [ ] T068 [P] [US3] Implement `getDepartments()` returning all departments sorted by `display_order` | lib/kudos/queries.ts
- [ ] T069 [P] [US3] Implement `GET /api/hashtags` Route Handler | app/api/hashtags/route.ts
- [ ] T070 [P] [US3] Implement `GET /api/departments` Route Handler | app/api/departments/route.ts
- [ ] T071 [P] [US3] Integration tests for hashtags + departments endpoints | app/api/hashtags/route.test.ts, app/api/departments/route.test.ts

### Frontend (US3)

- [ ] T072 [P] [US3] Build `HashtagDropdown` (Combobox primitive consuming `useQuery(kudosKeys.hashtags())`) | components/kudos/hashtag-dropdown.tsx, components/kudos/hashtag-dropdown.test.tsx
- [ ] T073 [P] [US3] Build `DepartmentDropdown` (Combobox + `useQuery(kudosKeys.departments())`) | components/kudos/department-dropdown.tsx, components/kudos/department-dropdown.test.tsx
- [ ] T074 [US3] Build `FilterBar` (composes both dropdowns; reads/writes URL params via `useSearchParams` + `useRouter`; defaults filter intersection = **AND** per Q3 default with TODO comment) | components/kudos/filter-bar.tsx, components/kudos/filter-bar.test.tsx
- [ ] T075 [US3] Pass `hashtagId` + `departmentId` from URL state into Highlight + Feed queries so both filter together | components/kudos/all-kudos-feed.tsx, components/kudos/highlight-carousel.tsx
- [ ] T076 [US3] Make hashtag chip on `KudosCard` / `HighlightCard` clickable: click sets the Hashtag URL param (not toggle, not append) and resets `?page=1` | components/kudos/kudos-card.tsx, components/kudos/highlight-card.tsx
- [ ] T077 [P] [US3] Integration test: filter change re-renders both lists + resets `page=1` + URL reflects selection | components/kudos/filter-bar.test.tsx
- [ ] T078 [P] [US3] Integration test: clicking a hashtag chip on a card sets the Hashtag filter | components/kudos/kudos-card.test.tsx

**Checkpoint**: Both lists are filter-aware and deep-linkable.

---

## Phase 6: User Story 4 — Like / Unlike a Kudos (Priority: P1)

**Goal**: Heart toggle is optimistic; sender-disabled; one-like-per-user-per-kudos; special-day +2 bookkeeping; refund matches on unlike.

**Independent Test**: As user A, find a Kudos sent by user B with grey heart and count `10`. Click → red heart, count `11`, sender B's `hearts_received` +1. Click again → grey, count `10`, sender's balance refunded. Find A's own Kudos → heart disabled. Configure a special_day spanning now → like a Kudos → sender's balance +2; unlike → refund 2. Rapid double-click → 409 ignored or reconciled silently.

### Backend (US4)

- [ ] T079 [US4] Implement `toggleLike(kudosId, viewerId)` in mutations: looks up active special_day, inserts/deletes a `likes` row, returns `{ liked, likeCount, creditAmount }`. Insert is rejected by `trg_kudos_no_self_like` if viewer is sender. | lib/kudos/mutations.ts
- [ ] T080 [US4] Implement `POST /api/kudos/[id]/like` Route Handler (auth, Zod-validate :id, call `toggleLike`, return new state) | app/api/kudos/[id]/like/route.ts
- [ ] T081 [US4] Implement `DELETE /api/kudos/[id]/like` Route Handler (deletes the viewer's like row, returns refunded `creditAmount`) | app/api/kudos/[id]/like/route.ts
- [ ] T082 [P] [US4] Integration test: like increments `like_count` by 1 + writes a row with correct `credit_amount` (1 normal, 2 special-day); SUM(credit_amount) matches sender's hearts_received | app/api/kudos/[id]/like/route.test.ts
- [ ] T083 [P] [US4] Integration test: unlike decrements `like_count` by 1 + refunds the exact `credit_amount` stored on the row | app/api/kudos/[id]/like/route.test.ts
- [ ] T084 [P] [US4] Integration test: sender attempting to like own Kudos gets a 4xx (trigger rejects); RLS confirms `user_id = auth.uid()` enforced | app/api/kudos/[id]/like/route.test.ts
- [ ] T085 [P] [US4] Integration test: duplicate like blocked by unique `(kudos_id, user_id)` constraint (409 handling) | app/api/kudos/[id]/like/route.test.ts

### Frontend (US4)

- [ ] T086 [US4] Wire `useMutation(toggleLike)` into `KudosCardActions`: optimistic toggle of heart icon + count; on 409, reconcile by re-fetching the affected card; on success, invalidate `kudosKeys.highlight()` (may re-rank) | components/kudos/kudos-card-actions.tsx
- [ ] T087 [US4] Render heart disabled (`aria-pressed`, visually distinct) when viewer is sender; pass `isOwn` boolean from page query result | components/kudos/kudos-card-actions.tsx
- [ ] T088 [P] [US4] Component test: optimistic toggle, sender-disabled, 409 rollback, special-day credit reflected in stats invalidation | components/kudos/kudos-card-actions.test.tsx

**Checkpoint**: Like/Unlike works end-to-end with full credit_amount bookkeeping.

---

## Phase 7: User Story 6 — Open Kudos detail navigation (Priority: P1)

**Goal**: Clicking the body of a card, `Xem chi tiết`, or a Spotlight node (US8) routes to `/sun-kudos/[id]`. The detail page itself is out of scope.

**Independent Test**: Click any Highlight card's `Xem chi tiết` → URL `/sun-kudos/<id>`. Click body of any All Kudos card → same. Spotlight node click is covered in US8.

- [ ] T089 [US6] Wrap card body content area in `<Link href={\`/sun-kudos/\${kudos.id}\`}>` in `KudosCard` and `HighlightCard` (avoid wrapping interactive elements — the action bar stays outside the link) | components/kudos/kudos-card.tsx, components/kudos/highlight-card.tsx
- [ ] T090 [US6] Add `Xem chi tiết` `<Link>` in `HighlightCard` (per `B.4.4_Action`) — text button styled via Button primitive variant=`ghost` | components/kudos/highlight-card.tsx
- [ ] T091 [P] [US6] Component test: clicking card body / `Xem chi tiết` triggers `router.push` with the correct `/sun-kudos/<id>` URL | components/kudos/kudos-card.test.tsx

**Checkpoint**: Detail navigation triggers in place (target page lands with its own spec).

---

## Phase 8: User Story 1 — Send a new Kudos (stub) (Priority: P1)

**Goal**: `A.1` pill opens a placeholder send-Kudos dialog (recipient picker + textarea). On submit, calls `POST /api/kudos`; the new Kudos appears at the top of the feed.

**Independent Test**: Click the `A.1` pill → dialog opens. Empty submit → blocked (submit button disabled). Type a valid message + pick a recipient + submit → new Kudos appears as the first card in the All Kudos feed (and possibly in Highlight once it accumulates likes). Closing the dialog without submitting → no DB write.

### Backend (US1)

- [ ] T092 [US1] Implement `sendKudos({ senderId, recipientId, message, hashtagIds, imagePaths })` in mutations: validates senderId ≠ recipientId, INSERTs `kudos` + `kudos_hashtags` + `kudos_images` in a single transaction, returns the created Kudos | lib/kudos/mutations.ts
- [ ] T093 [US1] Implement `POST /api/kudos` Route Handler (Zod-validate body, auth, call `sendKudos`, return created Kudos) | app/api/kudos/route.ts
- [ ] T094 [P] [US1] Integration test: POST creates the row with sender_id = auth.uid() + sender ≠ recipient enforced by RLS | app/api/kudos/route.test.ts
- [ ] T095 [P] [US1] Integration test: hashtag links + image rows persisted within the transaction; rollback on hashtag validation failure | app/api/kudos/route.test.ts

### Frontend (US1)

- [ ] T096 [P] [US1] Build `ComposeCta` (`A.1` pill — Input primitive `readOnly` with pencil icon + opens dialog on click) | components/kudos/compose-cta.tsx, components/kudos/compose-cta.test.tsx
- [ ] T097 [US1] Build minimal `SendKudosDialog` stub (Dialog primitive + recipient combobox bound to `/api/users/search` + textarea + submit; full composer UX is a separate spec) | components/kudos/send-kudos-dialog.tsx, components/kudos/send-kudos-dialog.test.tsx
- [ ] T098 [US1] Wire submit: `useMutation(sendKudos)` → on success invalidate `kudosKeys.list()` + `kudosKeys.myStats()` + `kudosKeys.activity()` so feed/stats/ticker refresh | components/kudos/send-kudos-dialog.tsx
- [ ] T099 [P] [US1] Integration test: happy path submission shows new Kudos on top of the feed; empty submit blocked; auth gate enforced upstream | components/kudos/send-kudos-dialog.test.tsx

**Checkpoint**: All P1 stories shipped. MVP is functionally complete.

---

## Phase 9: User Story 12 — Header / footer active nav (Priority: P2)

**Goal**: `Sun* Kudos` nav item shows as active state on `/sun-kudos`. Header / footer behaviour matches Homepage SAA and Awards Information.

**Independent Test**: Navigate to `/sun-kudos` → verify `Sun* Kudos` is rendered in selected state in both desktop header and mobile nav. Other nav links route to Homepage / Awards.

- [ ] T100 [US12] Verify `SiteHeader` already highlights `Sun* Kudos` as active on `/sun-kudos` (already wired in `components/layout/site-header.tsx`); if not, extend the active-state logic | components/layout/site-header.tsx
- [ ] T101 [P] [US12] Integration test: visiting `/sun-kudos` renders the `Sun* Kudos` nav item with the selected variant | components/layout/site-header.test.tsx

**Checkpoint**: Shared chrome verified on the new route.

---

## Phase 10: User Story 5 — Copy a Kudos share link (Priority: P2)

**Goal**: `Copy Link` button on any card writes the canonical URL to the clipboard and shows the toast `Link copied — ready to share!`. Clipboard-unavailable case shows a localised fallback toast.

**Independent Test**: Click `Copy Link` on any Kudos card → paste from clipboard → URL is `/sun-kudos/<id>`. Toast appears + auto-dismisses ~3 s.

- [ ] T102 [US5] Wire `useClipboard` + `useToast` into `KudosCardActions.copyLink` handler; success path shows the localised "Link copied — ready to share!" toast | components/kudos/kudos-card-actions.tsx
- [ ] T103 [US5] Implement clipboard-unavailable fallback path: show the `kudosBoard.clipboardFallback` localised toast (placeholder copy pending Q4) | components/kudos/kudos-card-actions.tsx
- [ ] T104 [P] [US5] Component test: `Copy Link` happy path writes the correct URL and surfaces toast | components/kudos/kudos-card-actions.test.tsx
- [ ] T105 [P] [US5] Component test: clipboard API unavailable → fallback toast (mock `navigator.clipboard = undefined`) | components/kudos/kudos-card-actions.test.tsx

**Checkpoint**: Sharing flow complete.

---

## Phase 11: User Story 7 — Open user profile from card / leaderboard (Priority: P2)

**Goal**: Clicking sender/recipient avatar or name navigates to `/users/<id>`. Hovering shows a profile preview popover. Hovering a star badge shows the tier tooltip.

**Independent Test**: Click sender avatar on a card → `/users/<senderId>`. Click recipient name → `/users/<recipientId>`. Hover an avatar → preview popover appears. Hover star badge → tooltip lists the 3 tiers.

- [ ] T106 [US7] Wrap sender + recipient avatar + name in `<Link href={\`/users/\${user.id}\`}>` in `KudosCard`, `HighlightCard`, `Leaderboard` row | components/kudos/kudos-card.tsx, components/kudos/highlight-card.tsx, components/kudos/leaderboard.tsx
- [ ] T107 [P] [US7] Wire `Tooltip` primitive around the star `Badge` with localised tier copy from `kudosBoard.starLevel.*` | components/kudos/kudos-card.tsx, components/kudos/highlight-card.tsx
- [ ] T108 [P] [US7] (Optional, depends on profile-preview spec) Wire `Tooltip` hover preview around avatar — for now, render the name + department as a placeholder until the profile-preview popover (linked frame `721:5827`) has its own spec | components/kudos/kudos-card.tsx
- [ ] T109 [P] [US7] Component test: avatar / name click triggers correct route push; star tooltip shows the 3 tiers | components/kudos/kudos-card.test.tsx

**Checkpoint**: Profile entry-points wired; target profile page is out of scope.

---

## Phase 12: User Story 13 — Search profile Sunner from top CTA (Priority: P2)

**Goal**: `A.2` pill (`Tìm kiếm profile Sunner`) opens a user-search overlay; typing issues debounced `GET /api/users/search`; selecting a Sunner navigates to their profile.

**Independent Test**: Click `A.2` → overlay opens. Type 3 chars → list of matches. Click a match → URL `/users/<id>`. Esc / outside-click → overlay closes. Type a >100-char string → server returns 400; UI shows length error.

### Backend (US13)

- [ ] T110 [US13] Implement `searchUsers(q, viewerId)` (LIKE/ILIKE on full_name and email, exclude viewer, limit 20) | lib/users/search.ts
- [ ] T111 [US13] Implement `GET /api/users/search` Route Handler (Zod-validate q is 1–100 chars, auth, call `searchUsers`, return JSON) | app/api/users/search/route.ts
- [ ] T112 [P] [US13] Integration test: search returns matches; q="" → 400; q with 101 chars → 400 | app/api/users/search/route.test.ts

### Frontend (US13)

- [ ] T113 [P] [US13] Build `SearchSunnerCta` (`A.2` pill — Button primitive with magnifier icon, opens overlay on click) | components/kudos/search-sunner-cta.tsx, components/kudos/search-sunner-cta.test.tsx
- [ ] T114 [US13] Build `UserSearchOverlay` (Dialog primitive + Combobox-style input + result listbox; consumes `useQuery(usersKeys.search(debouncedQ))`; uses `useDebounce` + `useFocusTrap`) | components/kudos/user-search-overlay.tsx, components/kudos/user-search-overlay.test.tsx
- [ ] T115 [US13] Wire `A.2` click → overlay open; row click → `router.push('/users/<id>')` + close overlay | components/kudos/search-sunner-cta.tsx
- [ ] T116 [P] [US13] Component test: type → debounced GET → click row → navigation triggered; Esc closes; empty result state visible | components/kudos/user-search-overlay.test.tsx

**Checkpoint**: Server-backed user search overlay shipped.

---

## Phase 13: User Story 8 — Spotlight board (Priority: P2)

**Goal**: Interactive name-cloud of recipients with pan/zoom, hover tooltip, click → Kudos detail, in-place client-side filter via `B.7.3`, and the live activity ticker. No real-time channel — `refetchOnWindowFocus` only.

**Independent Test**: Page loads → Spotlight renders `<N> KUDOS` + node canvas (≤500 nodes); ticker shows recent rows. Click `B.7.2` → pan/zoom toggle. Hover a node → tooltip with name + recent Kudos time. Click a node → `/sun-kudos/<id>` (US6 navigation). Type in `B.7.3` → matching nodes highlight, others dim — verify zero network calls. Switch tabs and return → ticker revalidates.

### Backend (US8)

- [ ] T117 [US8] Implement `getSpotlight({ hashtagId, departmentId, limit=500 })` returning `{ totalKudos, nodes: [{ userId, name, x, y, variant }] }` | lib/kudos/queries.ts
- [ ] T118 [US8] Implement `GET /api/kudos/spotlight` Route Handler | app/api/kudos/spotlight/route.ts
- [ ] T119 [US8] Implement `getActivityTicker({ limit=20 })` returning `[{ recipientName, occurredAt }]` sorted DESC | lib/kudos/queries.ts
- [ ] T120 [US8] Implement `GET /api/kudos/activity` Route Handler | app/api/kudos/activity/route.ts
- [ ] T121 [US8] Implement `getUserSpotlightDetail(userId)` returning the user's latest Kudos preview + receive time | lib/users/search.ts (or new lib/users/queries.ts)
- [ ] T122 [US8] Implement `GET /api/users/[id]/spotlight-detail` Route Handler | app/api/users/[id]/spotlight-detail/route.ts
- [ ] T123 [P] [US8] Integration tests for all 3 Spotlight endpoints (nodes ≤500 cap, filter-aware, RLS) | corresponding route.test.ts files

### Frontend (US8)

- [ ] T124 [P] [US8] Build `SpotlightPanZoom` canvas (consumes `usePanZoom`, mouse + touch + wheel, keyboard arrow-keys for accessibility, renders nodes via SVG `<text>` positioned with the transform) | components/kudos/spotlight-pan-zoom.tsx, components/kudos/spotlight-pan-zoom.test.tsx
- [ ] T125 [P] [US8] Build `SpotlightSearch` (Input primitive, `useDebounce(local)`, applies highlight/dim to nodes in place via context — **no API call**; enforces maxLength 100 + required submit) | components/kudos/spotlight-search.tsx, components/kudos/spotlight-search.test.tsx
- [ ] T126 [P] [US8] Build `ActivityTicker` (`aria-live="polite"`, throttled announcer 1/5 s, FIFO cap on visible rows, formats via `formatTickerTimestamp`) | components/kudos/activity-ticker.tsx, components/kudos/activity-ticker.test.tsx
- [ ] T127 [US8] Build `SpotlightBoard` (composes `B.7.1` total label + pan/zoom canvas + `B.7.3` search + activity ticker; consumes `useQuery(kudosKeys.spotlight(filter))` + `useQuery(kudosKeys.activity())`) | components/kudos/spotlight-board.tsx, components/kudos/spotlight-board.test.tsx
- [ ] T128 [US8] Wire hover-on-node → fetch `/api/users/<id>/spotlight-detail` (lazy, `useQuery` with `enabled: hovering`) and render in Tooltip | components/kudos/spotlight-pan-zoom.tsx
- [ ] T129 [US8] Wire click-on-node → `router.push('/sun-kudos/<kudosId>')` (uses the user's most-recent Kudos id from the detail fetch) | components/kudos/spotlight-pan-zoom.tsx
- [ ] T130 [US8] Slot `SpotlightBoard` into the page client wrapper between Highlight and Feed | app/(authenticated)/sun-kudos/kudos-board-client.tsx
- [ ] T131 [P] [US8] Component test: pan/zoom toggle, hover tooltip with lazy detail, click navigates | components/kudos/spotlight-pan-zoom.test.tsx
- [ ] T132 [P] [US8] Component test: `B.7.3` filter highlights + dims nodes **with no network requests** (assert via `vi.spyOn(global.fetch)`) | components/kudos/spotlight-search.test.tsx
- [ ] T133 [P] [US8] Component test: activity ticker FIFO + `aria-live` + revalidates on window focus | components/kudos/activity-ticker.test.tsx

**Checkpoint**: Spotlight ships with all P2 behaviour. Manual refresh button deferred per Q15.

---

## Phase 14: User Story 10 — Personal stats + Secret Box (Priority: P2)

**Goal**: Sidebar D.1 shows 5 stats (received / sent / hearts / boxes opened / boxes unopened). `Mở quà` opens a placeholder Secret Box dialog wired to `POST /api/secret-boxes/next`. Sidebar scrolls independently of the feed at `lg+`.

**Independent Test**: Verify all 5 stat rows render with live values. Click `Mở quà` → dialog opens, calls `/api/secret-boxes/next` and displays returned payload. Scroll the sidebar at 1280 px viewport → it scrolls independently of the feed.

### Backend (US10)

- [ ] T134 [US10] Implement `getMyStats(userId)` running the spec SQL: `SELECT SUM(credit_amount) AS hearts_received FROM likes l JOIN kudos k ON l.kudos_id = k.id WHERE k.sender_id = $userId`, plus COUNTs for received/sent/boxes-opened/boxes-unopened | lib/kudos/queries.ts
- [ ] T135 [US10] Implement `GET /api/kudos/me/stats` Route Handler | app/api/kudos/me/stats/route.ts
- [ ] T136 [US10] Implement `openNext(userId)` in `lib/secret-boxes/service.ts`: in a transaction, SELECT FOR UPDATE the oldest unopened box for the user, set `opened_at = now()`, return the box + reward payload | lib/secret-boxes/service.ts
- [ ] T137 [US10] Implement `POST /api/secret-boxes/next` Route Handler | app/api/secret-boxes/next/route.ts
- [ ] T138 [P] [US10] Integration tests for stats endpoint (verifies SUM equality with row-level SC-004 invariant) | app/api/kudos/me/stats/route.test.ts
- [ ] T139 [P] [US10] Integration test for secret-box open (correctly marks opened, idempotent if no unopened boxes — returns 4xx) | app/api/secret-boxes/next/route.test.ts

### Frontend (US10)

- [ ] T140 [P] [US10] Build `StatsBlock` (D.1 — 5 stat rows + divider, consumes `useQuery(kudosKeys.myStats())`) | components/kudos/stats-block.tsx, components/kudos/stats-block.test.tsx
- [ ] T141 [P] [US10] Build `SecretBoxButton` (`D.1.8` Mở quà — Button primitive opens a stub Secret Box dialog) | components/kudos/secret-box-button.tsx, components/kudos/secret-box-button.test.tsx
- [ ] T142 [US10] Build `Sidebar` (wraps stats + secret-box + leaderboard placeholder; uses `overflow-y:auto` + `max-height: calc(100vh - <header-height>)` for independent scroll at `lg+`) | components/kudos/sidebar.tsx, components/kudos/sidebar.test.tsx
- [ ] T143 [US10] Slot `Sidebar` into `KudosBoardClient` as the right column (`lg`+ two-column; stacks below at narrower viewports) | app/(authenticated)/sun-kudos/kudos-board-client.tsx
- [ ] T144 [P] [US10] Integration test: 5 stat rows render the correct mocked values; `Mở quà` opens dialog and re-fetches stats after success | components/kudos/sidebar.test.tsx
- [ ] T145 [P] [US10] Integration test (responsive): at 1280 px viewport with ≥10 leaderboard rows, the sidebar container scrolls independently of the feed | components/kudos/sidebar.test.tsx

**Checkpoint**: Sidebar with stats + Mở quà entry shipped. FR-023 verified.

---

## Phase 15: User Story 11 — Sidebar leaderboards (Priority: P3)

**Goal**: `D.3` "10 SUNNER NHẬN QUÀ MỚI NHẤT" leaderboard ships unconditionally. `D.2` rank-up leaderboard is feature-flagged per Q13 (default off — code is gated, no data path implemented).

**Independent Test**: Seed 10+ secret-box recipients → `D.3` renders 10 list items. Click an item → profile. Hover an item → preview tooltip. Empty list → shows `Chưa có dữ liệu`.

### Backend (US11)

- [ ] T146 [US11] Implement `getGiftLeaderboard({ limit=10 })` returning the 10 most-recent secret-box recipients (JOIN `secret_boxes` to `profiles`, ORDER BY `opened_at DESC`) | lib/kudos/queries.ts
- [ ] T147 [US11] Implement `GET /api/kudos/leaderboard/gifts` Route Handler | app/api/kudos/leaderboard/gifts/route.ts
- [ ] T148 [P] [US11] Integration test: gift leaderboard returns up to 10 entries; empty system returns `[]` | app/api/kudos/leaderboard/gifts/route.test.ts

### Frontend (US11)

- [ ] T149 [P] [US11] Build `Leaderboard` (renders title + list rows; each row Avatar + name + small description; consumes `useQuery(kudosKeys.leaderboardGifts())`; empty state `Chưa có dữ liệu`) | components/kudos/leaderboard.tsx, components/kudos/leaderboard.test.tsx
- [ ] T150 [US11] Slot `Leaderboard` into `Sidebar` below `SecretBoxButton` | components/kudos/sidebar.tsx
- [ ] T151 [P] [US11] Add `RANKUP_LEADERBOARD_ENABLED` feature flag scaffold (env var read in a server helper); leave the rank-up component path stubbed with a clear `TODO Q13` comment | lib/kudos/feature-flags.ts, components/kudos/sidebar.tsx

**Checkpoint**: P3 leaderboard shipped; rank-up surface deferred behind Q13.

---

## Phase 16: Polish & Cross-Cutting Concerns

**Purpose**: Edge-case sweep, accessibility verification, performance budgets, constitution gate.

### Edge cases

- [ ] T152 [P] Edge case: `Load more` while a previous fetch is in flight is a no-op (verify via integration test on `/sun-kudos` route) | components/kudos/all-kudos-feed.test.tsx
- [ ] T153 [P] Edge case: empty system on launch day → all empty states render together, hero + `A.1`/`A.2` CTAs remain prominent | app/(authenticated)/sun-kudos/page.test.tsx
- [ ] T154 [P] Edge case: special-day like → DB stores `credit_amount=2`; unlike refunds 2 (verify via integration test on real Supabase) | app/api/kudos/[id]/like/route.test.ts
- [ ] T155 [P] Edge case: activity ticker row references a deleted Kudos/user → row degrades gracefully | components/kudos/activity-ticker.test.tsx
- [ ] T156 [P] Edge case: carousel with <5 entries → indicator `n/n`, both arrows disabled when n=1 | components/kudos/highlight-carousel.test.tsx
- [ ] T157 [P] Edge case: unauthenticated `/sun-kudos` request hits middleware → redirect to `/login?next=/sun-kudos` (integration with existing middleware tests) | middleware.test.ts

### Accessibility

- [ ] T158 [P] A11y sweep: heading order one-`h1` then `h2` per major panel; verify with `vitest` + `@testing-library/dom` accessibility queries on the page test | app/(authenticated)/sun-kudos/page.test.tsx
- [ ] T159 [P] A11y sweep: Combobox primitives expose `role="combobox"` + `aria-expanded` + `aria-activedescendant`; verify across `HashtagDropdown`, `DepartmentDropdown`, `UserSearchOverlay` | components/ui/combobox.test.tsx
- [ ] T160 [P] A11y sweep: heart button is `<button aria-pressed>` with correct value transitions; carousel `Prev`/`Next` are real `<button aria-disabled>` at ends | components/kudos/kudos-card-actions.test.tsx, components/kudos/highlight-carousel.test.tsx
- [ ] T161 [P] A11y sweep: Esc closes overlays uniformly (Dialog, Combobox, Lightbox); focus returns to trigger | components/ui/dialog.test.tsx, components/ui/combobox.test.tsx, components/ui/lightbox.test.tsx

### Performance

- [ ] T162 Run `next build && next start` and measure TTI of `/sun-kudos` under Lighthouse "Fast 3G" — target <2 s (SC-002) | (verification only; record number)
- [ ] T163 Measure heart-toggle round-trip median latency over 100 toggles — target <500 ms (SC-003) | (verification only; record number)
- [ ] T164 Verify Spotlight initial payload ≤500 nodes × ~80 bytes ≈ 40 KB JSON via DevTools Network panel | (verification only)

### Constitution gate

- [ ] T165 Run `tsc --noEmit` — zero errors | (verification only)
- [ ] T166 Run `eslint` — zero errors | (verification only)
- [ ] T167 Run `vitest run` with coverage — `components/kudos/` + `lib/kudos/` ≥80%, RLS policy assertions 100% | (verification only)
- [ ] T168 Run `npm audit` — fail on high/critical CVEs | (verification only)
- [ ] T169 Layout validated at 360 / 768 / 1280 px viewports per constitution §V (record screenshots in PR description) | (verification only)

### Bundle budget

- [ ] T170 Measure post-build bundle size for `/sun-kudos`; React Query runtime + the in-house carousel/lightbox/pan-zoom should land within the ≤30 KB gz budget | (verification only)

### Documentation

- [ ] T171 Update `.momorph/contexts/SCREENFLOW.md` row #5 status from `discovered` → `implemented`; add a Discovery Log entry summarising what shipped | .momorph/contexts/SCREENFLOW.md

### Follow-up (NOT in this PR)

- [ ] T172 [follow-up PR] Set up Playwright project (`playwright.config.ts`, `tests/e2e/` skeleton) and ship at least one smoke test per P1 user story (US1, US2, US3, US4, US6, US9) | playwright.config.ts, tests/e2e/sun-kudos.spec.ts

---

## Dependencies & Execution Order

### Phase dependencies

- **Phase 1 (Setup)**: No dependencies — can start immediately.
- **Phase 2 (Foundation)**: Depends on Phase 1. Blocks every user-story phase.
- **Phase 3 (US9, MVP)**: Depends on Phase 2. Recommended first.
- **Phases 4–8 (other P1 stories)**: Depend on Phase 2 + Phase 3 (most components extend `KudosCard` / page layout from US9).
- **Phases 9–14 (P2 stories)**: Depend on Phase 2 + Phase 3.
  - Phase 9 (US12) and Phase 10 (US5) are low-risk and can run in parallel with anything else.
  - Phase 11 (US7), 12 (US13), 13 (US8), 14 (US10) can run in parallel (different files).
- **Phase 15 (US11)**: Depends on Phase 14 (Sidebar must exist to slot the leaderboard into).
- **Phase 16 (Polish)**: Depends on every story being green.

### Within each user story

- DB migration → server queries → API route handlers → integration tests (real Supabase) — sequential.
- Components in different files → parallel (`[P]`).
- Component tests → parallel with each other; depend on the components they cover.

### Parallel opportunities

- **All UI primitives** (T014–T024) can run in parallel — different files, no inter-dependencies.
- **All cross-cutting hooks** (T026–T029) can run in parallel.
- **All service scaffolds + Zod schemas** (T031–T037) can run in parallel.
- **i18n bundles + design tokens** (T044–T046) can run in parallel.
- After Foundation, **US9 (MVP)** must complete first; then US2/US3/US4/US6 can proceed in parallel for different team members.
- **P2 phases** (10–14) are mostly independent — assign per team member.

---

## Implementation Strategy

### MVP first (Recommended)

1. Complete Phase 1 (asset prep) + Phase 2 (foundation).
2. Complete Phase 3 (US9 — feed + `Load more` + cards).
3. **STOP and VALIDATE**: Authenticated users can browse the Kudos feed end-to-end with a working `Load more` accumulator, empty states, image lightbox, and 5-line/5-hashtag clamps.
4. The MVP demo unlocks Phase 4–8 (other P1 stories) in parallel.
5. Continue through Phase 16 polish before merge.

### Incremental delivery

1. Foundation lands (Phase 1+2).
2. US9 → Test → Demo. **MVP shipped.**
3. US2 + US3 + US4 + US6 in parallel → Test → Demo. **P1 complete.**
4. US1 send-Kudos stub → Test → Demo. **Write path live.**
5. US12 + US5 + US7 + US13 in parallel → Test → Demo.
6. US8 (Spotlight) → Test → Demo.
7. US10 (Sidebar stats) → US11 (Leaderboard) → Test → Demo.
8. Polish + Constitution gate → Merge.

---

## Notes

- Commit after each task or logical group; conventional commit format per `docs(scope): …` precedent in the repo.
- Each task's `vitest` tests MUST pass before marking complete.
- Mark tasks complete as you go: `[x]`.
- Spec resolutions Q1 / Q7 / Q8 / Q12 / Q14 are baked into the plan and these tasks; the 10 still-open questions (Q2, Q3, Q4, Q5, Q6, Q9, Q10, Q11, Q13, Q15) all have documented defaults — flag any that block your slice with a `TODO` referencing the Q number.
- The send-Kudos dialog, Kudos detail page, profile page, and Secret Box dialog are **stubs only** in this scope (per plan). Each has its own forthcoming spec.
- Playwright E2E coverage for P1 stories is tracked as **T172 follow-up PR** since no Playwright project exists yet — constitution §III E2E requirement noted as a known gap.
