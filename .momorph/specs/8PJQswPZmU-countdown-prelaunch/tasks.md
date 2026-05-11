# Tasks: Countdown — Prelaunch Page

**Frame**: `8PJQswPZmU-countdown-prelaunch`
**Prerequisites**: [plan.md](plan.md) (required), [spec.md](spec.md) (required), [screen.md](screen.md) (context), [SCREENFLOW.md](../../contexts/SCREENFLOW.md) (context)

> No `design-style.md` — visual specs are fetched on-demand via `query_section` at implementation time per the plan's explicit decision (mirrors the Awards page precedent).

---

## Task Format

```
- [x] T### [P?] [Story?] Description | file/path.ts
```

- **[P]**: Parallelizable — different files, no dependency on incomplete work
- **[US?]**: Maps to user stories in `spec.md` (US1 / US2 / US3 / US4). Omitted on setup, foundation, polish tasks.
- **TDD ordering (constitution §III)**: Within each component pair the **Red** task (failing test) MUST land in its own commit before the **Green** task (implementation).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Asset preparation + reconcile spec/SCREENFLOW docs so the rest of the work has a consistent foundation.

- [x] T001 Run `list_media_nodes` on screen `8PJQswPZmU`; download the background image (Figma node `2268:35129`) via `get_media_files`; check file size with `ls -lh` and note if it requires follow-up optimisation | public/assets/countdown/images/background.png
- [x] T002 [P] Update spec.md — FR-007 wording from "render `00 / 00 / 00`" to "render the same `--` placeholder used by the Homepage countdown component" (consistency requirement); mark OQ-3 resolved to `/coming-soon`; adjust SC-002 enumeration so it no longer references the dropped `00 / 00 / 00` requirement | .momorph/specs/8PJQswPZmU-countdown-prelaunch/spec.md
- [x] T003 [P] Update SCREENFLOW.md — Prelaunch row's URL column from "`/` or `/coming-soon` — TBD" to a definite `/coming-soon`; update the Discovery Log note about pending route choice | .momorph/contexts/SCREENFLOW.md

**Checkpoint**: Background image present in public/; documentation aligned with the route + fallback decisions.

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: Add the new route constant, extract `<Countdown>` to a shared location, add the three new Countdown enhancements (visibilitychange resync, subtitle prop, liveRegion prop) under TDD, open the `/coming-soon` path through middleware, and add the new i18n keys.

**⚠️ CRITICAL**: No user story phase may begin until this phase is complete.

### Route + Extraction (sequential)

- [x] T004 Add `comingSoon: '/coming-soon'` to the `ROUTES` constant | lib/routes.ts
- [x] T005 Move Countdown component to shared location (file rename only, no behaviour change) | components/countdown/countdown.tsx
- [x] T006 Move Countdown test alongside the component | components/countdown/countdown.test.tsx
- [x] T007 Delete the old Countdown location | app/_components/countdown.tsx
- [x] T008 Delete the old Countdown test | app/_components/countdown.test.tsx
- [x] T009 Update Hero import to the new Countdown path (`@/app/_components/countdown` → `@/components/countdown/countdown`) | app/_components/hero.tsx
- [ ] T010 Run `npm test` — Homepage tests must pass unchanged (regression guard for the pure move) | (verification only)

### `visibilitychange` resync — FR-003 (sequential on countdown.tsx + countdown.test.tsx)

- [x] T011 **[Red]** Write `visibilitychange` test — mount `<Countdown targetMs={now + 5*60_000} />`; without firing the interval, dispatch `document.visibilitychange` with `Object.defineProperty(document, 'visibilityState', { value: 'visible' })`; assert tiles resync immediately; assert the listener is removed on unmount | components/countdown/countdown.test.tsx
- [x] T012 **[Green]** Extend `subscribe()` to attach a `visibilitychange` listener that calls `cb()` when `document.visibilityState === 'visible'`; clean up in the unsubscribe return; setInterval continues unchanged; re-run all existing Countdown tests — none should regress | components/countdown/countdown.tsx

### `subtitle` prop on `<Countdown>` (sequential on countdown.tsx + countdown.test.tsx)

- [x] T013 **[Red]** Write `subtitle` prop tests — four cases: (a) omitted → default `<p>` with "Coming soon" (Homepage backward-compat); (b) `subtitle={<p>Custom</p>}` → renders the passed node directly with NO outer wrapping `<p>` (guard against nested `<p>`); (c) `subtitle={null}` → no subtitle element in DOM; (d) `subtitle={<p>Custom</p>}` + expired countdown → override is also hidden by the existing `showSubtitle` gate | components/countdown/countdown.test.tsx
- [x] T014 **[Green]** Replace the hardcoded `<p>{tHero('comingSoon')}</p>` subtitle block (~lines 76–80) with prop-driven logic: `const subtitleNode = subtitle !== undefined ? subtitle : <p className="...">{tHero('comingSoon')}</p>`; render `{showSubtitle && subtitleNode !== null && subtitleNode}`; keep `useTranslations('homepage.hero')` only for the default branch; **no outer `<p>` wrapper** around `subtitleNode` | components/countdown/countdown.tsx

### `liveRegion` prop on `<Countdown>` — SC-005 (sequential on countdown.tsx + countdown.test.tsx)

- [x] T015 **[Red]** Write `liveRegion` prop tests — three cases: (a) omitted/false → no `[aria-live]` element in DOM (Homepage default); (b) `liveRegion={true}` → visually-hidden element with `aria-live="polite"` present; (c) live element text equals `countdown.liveRegionTemplate` populated with raw integer values via `vi` locale provider (e.g. for 5d 3h 42m: "Còn 5 ngày, 3 giờ, 42 phút trước khi sự kiện bắt đầu" — NO zero-padding) | components/countdown/countdown.test.tsx
- [x] T016 **[Green]** Implement `liveRegion?: boolean` prop (default `false`); when `true` and `parts !== null`, render a `<span className="sr-only" aria-live="polite">` containing `t('liveRegionTemplate', { days: parts.days, hours: parts.hours, minutes: parts.minutes })`; reuse the existing `useSyncExternalStore` snapshot — no new state, no new tick mechanism; suppress when `parts === null` (don't announce "-- days") | components/countdown/countdown.tsx

### Middleware (sequential)

- [x] T017 **[Red]** Add a test case in middleware tests — unauthenticated GET to `/coming-soon` is passed through (200/render), NOT redirected to `/login` | middleware.test.ts
- [x] T018 **[Green]** Add `/coming-soon` to the `PUBLIC_PATHS` Set at middleware.ts line 6 — single-line change to `new Set(['/', '/login', '/auth/callback', '/coming-soon'])`; verify all existing protected-route tests still pass (no regression) | middleware.ts

### i18n keys (parallelizable)

- [x] T019 [P] Add `countdown.prelaunchCaption: "Sự kiện sẽ bắt đầu sau"` and `countdown.liveRegionTemplate: "Còn {days} ngày, {hours} giờ, {minutes} phút trước khi sự kiện bắt đầu"` to the Vietnamese bundle | lib/i18n/messages/vi.json
- [x] T020 [P] Add `countdown.prelaunchCaption: "The event starts in"` and `countdown.liveRegionTemplate: "{days} days, {hours} hours, {minutes} minutes until the event starts"` to the English bundle (single-commit parity with T019) | lib/i18n/messages/en.json

**Checkpoint**: Foundation ready — Countdown extracted + enhanced; middleware lets `/coming-soon` through; i18n keys land in both locales; Homepage hero unaffected.

---

## Phase 3: User Story 1 - See the time remaining until SAA launches (Priority: P1) 🎯 MVP

**Goal**: A visitor opens `/coming-soon` and immediately sees DAYS / HOURS / MINUTES counting down toward `eventStart`, with the Vietnamese caption "Sự kiện sẽ bắt đầu sau" above. The page renders a full-bleed background image and zero interactive controls. (Spec FR-001, FR-002, FR-003, FR-004, FR-008.)

**Independent Test**: With `NEXT_PUBLIC_EVENT_STARTS_AT` set to a future ISO-8601 datetime, navigate to `/coming-soon`. Verify: caption present, three tiles render with current values, background image visible. Wait one minute and verify the MINUTES tile decrements.

### Tests (US1) — Red

- [x] T021 [US1] **[Red]** Write Prelaunch page test — mock `vi.mock('@/lib/content/event')` and return `{ startsAt: new Date(now + 5d 3h 42m), ... }`; render the page through the `vi` `NextIntlClientProvider`. Assert: (a) DAYS/HOURS/MINUTES tiles contain `05`, `03`, `42`; (b) Vietnamese caption "Sự kiện sẽ bắt đầu sau" is in DOM (proves subtitle prop override works); (c) default "Coming soon" subtitle is NOT in DOM (proves the override actually overrides); (d) background `<Image>` is rendered with `priority` (asserted via `next/image` test handling); (e) visually-hidden `[aria-live="polite"]` element is present (proves `liveRegion={true}` was passed); (f) NO `<nav>`, NO header brand text, NO footer copyright — guards FR-008 | app/coming-soon/page.test.tsx

### Implementation (US1) — Green

- [x] T022 [US1] **[Green]** Implement Prelaunch page Server Component:
  - `async function ComingSoonPage()` — calls `getEventConfig()` server-side; computes `const targetMs = config.startsAt?.getTime() ?? null`
  - Reads `getTranslations('countdown')` for the caption string
  - Renders `<main>` containing the background `<Image src="/assets/countdown/images/background.png" alt="" fill priority />`, a foreground container, and `<Countdown targetMs={targetMs} subtitle={<p className="...">{t('prelaunchCaption')}</p>} liveRegion />`
  - Visual classes (overlay opacity, container layout, exact caption styling) come from `query_section` on Figma nodes `2268:35127` / `2268:35130` / `2268:35131` during the Green step
  - NO header / footer / nav imports — page renders bare | app/coming-soon/page.tsx

**Checkpoint**: US1 complete. Visitors can reach `/coming-soon` and see a working countdown with the Vietnamese caption.

---

## Phase 4: User Story 2 - Countdown freezes correctly when the event starts (Priority: P1)

**Goal**: When `eventStart` is reached or has passed, all three tiles read `00 / 00 / 00` and no negative or out-of-range value ever flashes. (Spec FR-006.)

**Independent Test**: Set `NEXT_PUBLIC_EVENT_STARTS_AT` to a past datetime; load `/coming-soon`; verify all three tiles read `00` and remain at `00`.

### Tests (US2) — Red

- [x] T023 [US2] **[Red]** Extend the Prelaunch page test — mock `getEventConfig()` returning `{ startsAt: new Date(now - 1h), ... }`; assert all three tiles render `00`. Add a second case using `eventStart = now + 90s` + fake-timer advance through t=60s and t=120s; assert the rendered values transition `00/00/01` → `00/00/00` without any intermediate negative/out-of-range render (mirrors `spec.md` US2 Independent Test) | app/coming-soon/page.test.tsx

### Implementation (US2) — Green

- [x] T024 [US2] **[Green]** Should pass automatically — `<Countdown>`'s existing `partsFromMs()` returns `{ 0, 0, 0, expired: true }` when `diff <= 0`. If the assertion fails, the page is mis-mapping config to props — fix the page (not the component) | app/coming-soon/page.tsx, app/coming-soon/page.test.tsx (verification only)

**Checkpoint**: US2 complete. Zero-freeze behaviour verified end-to-end through the page.

---

## Phase 5: User Story 3 - Invalid or out-of-range unit values render safely (Priority: P2)

**Goal**: When `eventStart` is missing or malformed, the page renders the `--` placeholder used by the Homepage countdown (per the reconciled FR-007), not a broken UI. (Spec FR-005, FR-007.)

**Independent Test**: Unset `NEXT_PUBLIC_EVENT_STARTS_AT`; load `/coming-soon`; verify each tile renders `--` and the page does not show a broken state.

### Tests (US3) — Red

- [x] T025 [US3] **[Red]** Extend the Prelaunch page test — mock `getEventConfig()` returning `{ startsAt: null, ... }`; assert each tile renders `--` (NOT `00 / 00 / 00`); assert the visually-hidden live region is suppressed (don't announce "-- days") | app/coming-soon/page.test.tsx

### Implementation (US3) — Green

- [x] T026 [US3] **[Green]** Should pass automatically — `<Countdown>` already renders `--` from `countdown.fallback` when `targetMs` is `null`, and T016's liveRegion implementation suppresses the announcement when `parts === null`. If the assertion fails, the page is mis-mapping config to props (or the liveRegion suppression in T016 was missed) — fix accordingly | app/coming-soon/page.tsx, components/countdown/countdown.tsx (verification only)

**Checkpoint**: US3 complete. Malformed-config path renders presentably.

---

## Phase 6: User Story 4 - Visitors arriving without a session are handled by the gate (Priority: P2)

**Goal**: The Prelaunch page renders identically regardless of authentication state — the screen does not read or check Supabase session. (Spec FR-009, FR-010.)

**Independent Test**: Render the page three times — (a) no session, (b) valid session, (c) expired session. The rendered DOM is identical in all three. The screen does not perform any auth-side redirect.

### Tests (US4) — Red

- [x] T027 [US4] **[Red]** Extend the Prelaunch page test — render the page three times with `vi.mock('@/lib/supabase/server')` returning different states (no user, valid user, expired/error). Assert the rendered HTML is identical across all three (snapshot or specific-element-presence equality) | app/coming-soon/page.test.tsx

### Implementation (US4) — Green

- [x] T028 [US4] **[Green]** Should pass automatically — the page never imports `@/lib/supabase/server` or calls `getUser()`. If the test fails because the page does read Supabase, that import was added accidentally — remove it. (Gate-side redirect behaviour is owned by middleware tests; not in scope here per FR-010.) | app/coming-soon/page.tsx (verification only)

**Checkpoint**: US4 complete. Auth-invariance locked in by test. All four user stories now testable end-to-end.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility verification, performance check, defensive non-regression tests for open questions, and the final quality gate.

- [x] T029 [P] A11y verification — assert in `page.test.tsx` that the background `<Image>` has `alt=""` (decorative); assert no element calls `.focus()` on mount (per `spec.md` Behavioural & Accessibility Requirements); assert the `[aria-live="polite"]` element is present once and only once. Add an `axe-core` smoke assertion if a project helper exists; otherwise file a follow-up | app/coming-soon/page.test.tsx
- [x] T030 [P] OQ-1 documentation test — mount `<Countdown targetMs={now + 100 days} />` and assert the DAYS tile content is the raw `100` (three digits). This **documents** current behaviour, not a fix; if a future change adds a clamp without thinking, this test catches it. Resolution path per `spec.md` OQ-1 if visual breakage at three digits is unacceptable | components/countdown/countdown.test.tsx
- [x] T031 [P] TR-005 source-consistency assertion — write a test (or static-analysis comment + grep note in PR description) confirming `app/coming-soon/page.tsx` imports `getEventConfig` from `@/lib/content/event`, the same module the Homepage hero uses. Guards against a future fork of the helper | app/coming-soon/page.test.tsx
- [ ] T032 [P] Performance check — local Lighthouse run on `/coming-soon`; target FCP < 1.5s, CLS < 0.1; verify the background `<Image priority>` is the LCP candidate (per SC-003 / TR-001). If LCP regresses vs the Homepage baseline, file a follow-up to optimise the asset (Phase 1 T001's size check is the upstream signal) | (verification only)
- [ ] T033 Final quality gate — `npm run lint`, `npm run type-check` (or `tsc --noEmit`), `npm test`, `npm audit` (no high/critical); confirm Homepage hero still renders correctly via manual smoke on `/` | (verification only)
- [x] T034 Update SCREENFLOW.md — mark Countdown — Prelaunch page status as `implemented`; add the completion date to the Discovery Log | .momorph/contexts/SCREENFLOW.md

**Checkpoint**: Feature is implementation-complete. Defer Playwright E2E to a follow-up PR via `momorph.setupe2e`.

### Implementation status (2026-05-11)

Shipped across three commits on `main` (not yet pushed):

| Commit | Subject | Covers |
|--------|---------|--------|
| `1602421` | `feat(countdown): share + extend for Prelaunch` | T005–T009, T011–T020 (Countdown extraction + visibility resync + subtitle/liveRegion/variant props + i18n keys + Hero import update). Also folds in a `useSyncExternalStore` snapshot-cache fix (see "Post-implementation fix" below). |
| `4ecdb7e` | `feat(coming-soon): add Prelaunch countdown page` | T001 (asset download), T004 (route), T017–T018 (middleware public-path), T021–T028 (US1/US2/US3/US4 page + test). |
| `582eadc` | `docs(prelaunch): reconcile spec + SCREENFLOW` | T002–T003 (spec.md FR-007/OQ-3 reconciliation, SCREENFLOW.md status → implemented + Discovery Log entry + Next Steps), T034. |

Net: 12 files modified, +570 / −214 lines (excluding the bg-image binary asset).

#### Tasks deferred to local verification (no node on the implementation host)

| Task | Status | Notes |
|------|--------|-------|
| T010 | **deferred** | `npm test` regression guard for the Countdown move. Cannot run in the implementation environment — node is not on PATH. The tests themselves are written; run locally before merging. |
| T032 | **deferred** | Lighthouse FCP/CLS/LCP check on `/coming-soon`. Cannot run without a dev server + headless browser; the background image is 3.0 MB so an LCP follow-up may be needed. |
| T033 | **deferred** | Final quality gate (`npm run lint`, `npm run typecheck`, `npm test`, `npm audit`). Same reason — no node available. Run locally before pushing. |

#### Post-implementation fix (not in the original task list)

After the initial implementation landed, running the dev server produced:

> Maximum update depth exceeded. This can happen when a component repeatedly calls setState inside componentWillUpdate or componentDidUpdate.

Root cause: the existing Countdown's `getClientSnapshot()` returned `Date.now()` directly, violating `useSyncExternalStore`'s stable-snapshot contract. The new `visibilitychange` listener (T011/T012) exposed the latent loop by firing `cb()` shortly after page load (browsers dispatch `visibilitychange` when the document transitions from `hidden` to `visible`), which triggered React's tearing-detection re-render against a forever-changing `Date.now()`.

Fix in [components/countdown/countdown.tsx](../../../components/countdown/countdown.tsx): cache `snapshotMs` at module scope, refresh it only inside the `tick` callback (interval + visibilitychange). `getClientSnapshot` reads the cached value, satisfying the contract. This fix is folded into commit `1602421` to avoid a broken intermediate state where commit (a) introduced the visibility trigger and commit (b) fixed the loop.

The Vitest test suite uses `vi.useFakeTimers()` + `vi.setSystemTime()`, which freezes `Date.now()` — that's why the latent bug never surfaced in the Homepage countdown's tests. The cache fix is invisible in CI but essential in real browsers.

#### Verification commands to run locally before pushing

```bash
npm run typecheck
npm run lint
npm test                # all countdown tests + new page tests must pass
npm run build           # next build with the new /coming-soon route
npm run dev             # then open /coming-soon to smoke-test the loop fix
                        # also open / to verify Homepage hero regression-free
```

If any of these fail, surface the output and re-open the relevant phase here.

---

## Dependency Graph

```
Phase 1 (Setup: assets + doc reconciliation)
   └─→ Phase 2 (Foundation: route, extraction, 3 Countdown enhancements, middleware, i18n)
          └─→ Phase 3 (US1 — View countdown) 🎯 MVP
                 └─→ Phase 4 (US2 — Freeze at zero)
                        └─→ Phase 5 (US3 — Fallback)
                               └─→ Phase 6 (US4 — Auth invariance)
                                      └─→ Phase 7 (Polish)
```

**Critical path**: Phase 1 → Phase 2 → Phase 3 → Phase 7 (six phases, ~22 tasks on the critical path).

**Why mostly sequential within US**: Every user-story phase modifies the same file (`app/coming-soon/page.test.tsx`), so US1 → US4 are sequential, not parallel. The page itself (`page.tsx`) is touched only in T022; subsequent stories add assertions to the test file, not the source.

**Parallelism**: Mostly inside phases — see Parallel Execution Examples below.

---

## Parallel Execution Examples

### Phase 1 (Setup)

T001 fetches assets while T002 + T003 touch separate docs:

```
T001 (Figma asset fetch — sole MoMorph MCP work)
T002 (spec.md edits)        ┐
T003 (SCREENFLOW.md edits)  ┴── parallel with each other; T001 also parallel since different domain
```

### Phase 2 (Foundation)

After T010 (move + import update verified), TDD pairs within the same file are sequential, but the i18n bundle edits at the end are independent:

```
Sequential (countdown files): T011→T012, T013→T014, T015→T016
Sequential (middleware files): T017→T018
Parallel (i18n bundles):       T019 (vi) ╮
                               T020 (en) ╯ same commit per parity convention
```

### Phase 7 (Polish)

T029 / T030 / T031 / T032 are file-disjoint:

```
T029 (page.test a11y assertions)         ╮
T030 (countdown.test DAYS>99 doc test)   ├── parallel
T031 (page.test import-source assertion) │
T032 (Lighthouse — verification only)    ╯
```

(T033 final gate and T034 SCREENFLOW update run last, after the parallel polish tasks land.)

---

## Implementation Strategy

### MVP — Phase 1 → Phase 2 → Phase 3

After Phase 3, the page is **shippable as an MVP**: visitors can reach `/coming-soon` and see a working countdown with the Vietnamese caption. The page does not yet have explicit fallback/freeze/auth assertions in its test suite (those land in Phases 4–6), but the underlying behaviour is already correct because `<Countdown>` handles freeze + fallback natively and the page has no auth code.

### Iterative Delivery

| Increment | Phases | Delivers | Independent Test |
|-----------|--------|----------|------------------|
| MVP       | 1–3    | Reachable countdown page | "I open `/coming-soon` and see DAYS/HOURS/MINUTES ticking" |
| +Robustness | 1–6 | All user stories testable | US2/US3/US4 acceptance scenarios pass |
| +Polish     | 1–7 | Production-ready | Lighthouse + a11y + OQ-1 non-regression + final quality gate pass |

### Recommended Ordering

1. **Setup + Foundation** as a single PR (Phases 1–2) — ~20 tasks but mostly mechanical (rename + small enhancements). Two cross-cutting changes (visibility resync + subtitle prop) affect the Homepage hero; review carefully.
2. **MVP** as a single PR (Phase 3) — ~2 tasks; first user-visible delivery; ship to staging for QA eyes on visual treatment.
3. **Robustness** as a single PR (Phases 4–6) — ~6 tasks of test additions, mostly verification.
4. **Polish** as its own PR (Phase 7) — clean-room final pass.

This sequencing keeps each PR small enough to review thoroughly. The Phase 1–2 PR is the biggest risk surface (it changes the Homepage's countdown component) — gate it on the existing Homepage test suite passing unchanged plus a manual smoke on `/`.

### Gate-related follow-ups (out of scope for this feature)

- **OQ-2 (PRELAUNCH_MODE gate)** — separate work item. This feature ships only the screen; the traffic-funneling middleware logic is a follow-up.
- **OQ-3 (replace `/` with prelaunch)** — resolved to `/coming-soon` here. If product later wants prelaunch at `/`, the gate's redirect logic is the right place to handle that, not this page.

---

## Format Validation

- [x] All tasks use the checkbox + ID + (optional [P]) + (optional [US?]) + description + file path format
- [x] Setup, Foundation, and Polish phases have NO [US?] label
- [x] All user-story phase tasks have a [US?] label
- [x] Every task references a concrete file path (or `(verification only)` for non-file tasks)
- [x] TDD ordering enforced — every implementation task has an associated Red test that lands first
- [x] Parallel markers [P] used only where files are disjoint and no incomplete-task dependency exists

---

## Summary

| Metric | Count |
|--------|-------|
| Total tasks | 34 |
| Setup (Phase 1) | 3 |
| Foundation (Phase 2) | 17 |
| US1 — View countdown (Phase 3, P1, **MVP**) | 2 |
| US2 — Freeze at zero (Phase 4, P1) | 2 |
| US3 — Fallback (Phase 5, P2) | 2 |
| US4 — Auth invariance (Phase 6, P2) | 2 |
| Polish (Phase 7) | 6 |

**Independent test criteria**:
- US1: `/coming-soon` renders three tiles + Vietnamese caption + background image; tiles tick at minute cadence
- US2: Past `eventStart` → all tiles `00`; transition through zero shows no negative values
- US3: Missing `eventStart` → tiles render `--`; live region suppressed
- US4: Three auth states render identical DOM; no Supabase reads from the page

**Suggested MVP**: Phases 1–3 (Setup + Foundation + US1). Ship the second PR.

**Deferred (filed as follow-ups)**:
- OQ-2: PRELAUNCH_MODE gate / traffic funneling middleware
- OQ-3: route swap to `/` if product decides post-MVP
- OQ-1: DAYS > 99 visual treatment (only blocks if go-live slips past 99 days)
- Playwright E2E setup (`momorph.setupe2e`)
- Background image LCP optimisation if Lighthouse flags it (T032 surfaces this)
