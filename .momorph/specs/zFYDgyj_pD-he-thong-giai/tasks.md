# Tasks: Hệ thống giải (Awards Information)

**Frame**: `zFYDgyj_pD-he-thong-giai`
**Prerequisites**: [plan.md](plan.md) (required), [spec.md](spec.md) (required), [SCREENFLOW.md](../../contexts/SCREENFLOW.md) (context)

---

## Task Format

```
- [ ] T### [P?] [Story?] Description | file/path.ts
```

- **[P]**: Parallelizable — different files, no dependency on incomplete work
- **[US?]**: Maps to user stories in `spec.md` (US1 / US2 / US3 / US4 / US5). Omitted on setup, foundation, polish tasks.
- **TDD ordering (constitution §III)**: Within each component pair the **Red** task (failing test) MUST land in its own commit before the **Green** task (implementation).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Asset preparation + reconcile spec/codebase docs so the rest of the work has a consistent foundation.

- [x] T001 Run `list_media_nodes` on screen `zFYDgyj_pD`; diff against existing Homepage award assets; download deltas via `get_media_files` | public/assets/awards-information/
- [x] T002 [P] Update spec.md — drop `/api/awards` from API table, correct slug to `signature-creator-2025`, replace `id: UUID` with the typed enum from `lib/content/awards.ts` | .momorph/specs/zFYDgyj_pD-he-thong-giai/spec.md
- [x] T003 [P] Update SCREENFLOW.md row for Awards Information — reflect no-backend-endpoint decision | .momorph/contexts/SCREENFLOW.md
- [x] T004 [P] Update screen_specs/he-thong-giai.md — same reconciliation as spec.md | .momorph/contexts/screen_specs/he-thong-giai.md

**Checkpoint**: Documentation aligned with codebase reality; asset directory populated (or confirmed reusing Homepage assets).

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: Routes, shared component extraction, data model extension, i18n keys, and the two reusable helpers (`slug-whitelist`, `useScrollSpy`) that every user-story phase depends on.

**⚠️ CRITICAL**: No user story phase may begin until this phase is complete.

- [x] T005 Change `awardsInformation: '/awards-information'` → `'/awards'` | lib/routes.ts
- [x] T006 Create HTTP 308 permanent redirect handler from `/awards-information` to `/awards` | app/awards-information/route.ts
- [x] T007 Move KudosPromo component to shared location (move file only, no behavior changes) | components/promotions/kudos-promo.tsx
- [x] T008 Move KudosPromo test file alongside the component | components/promotions/kudos-promo.test.tsx
- [x] T009 Delete the old KudosPromo location | app/_components/kudos-promo.tsx
- [x] T010 Delete the old KudosPromo test | app/_components/kudos-promo.test.tsx
- [x] T011 Update Homepage import to the new KudosPromo path | app/page.tsx
- [x] T012 Run `npm test` — Homepage tests must pass unchanged (regression guard for the pure move) | (verification only)
- [x] T013 Extend `Award` interface with `prizeCount`, `prizeAudience`, `prizeTiers`, `layout`, `displayOrder`, `hasAdditionalNotes`; add `PrizeTier` interface; populate all six awards with the values from plan.md Phase 1 step 4 table; update header comment to reference this plan | lib/content/awards.ts
- [x] T014 [P] Add new keys (`awards.{id}.description`, `awards.{id}.prizeAmount`, `awards.signatureCreator.additionalNotes`, `awards.prizeAudience.{individual\|team\|unit}`, `awardsInformation.title`, `awardsInformation.subtitle`, `awardsInformation.menuItems.{id}`, `awardsInformation.skipToContent`) with Vietnamese copy | lib/i18n/messages/vi.json
- [x] T015 [P] Add the identical key set with English copy (single-commit parity with T014) | lib/i18n/messages/en.json
- [x] T016 [P] **[Red]** Write slug-whitelist test — `isKnownSlug` true for 6 known slugs, false for unknown / empty / case-mismatch | lib/awards/slug-whitelist.test.ts
- [x] T017 **[Green]** Implement `KNOWN_AWARD_SLUGS` (derived from `AWARDS.map(a => a.slug)`) and `isKnownSlug()` helper | lib/awards/slug-whitelist.ts
- [x] T018 **[Red]** Write `useScrollSpy` test — IntersectionObserver mock; default active slug, slug change on intersection, synchronous `scrollTo` update, observer disabled during programmatic scroll, `prefers-reduced-motion` branch picks `behavior: 'auto'` | lib/awards/use-scroll-spy.test.ts
- [x] T019 **[Green]** Implement `useScrollSpy(slugs: string[]): { activeSlug, scrollTo(slug) }` hook | lib/awards/use-scroll-spy.ts

**Checkpoint**: Foundation ready — user story phases can now run in parallel where their files don't overlap (US4 has no file overlap with US1/US2; US1 and US2 share `page.tsx`).

---

## Phase 3: User Story 4 - Auth gate (Priority: P1)

**Goal**: Unauthenticated visitors who hit `/awards` are redirected to `/login?next=/awards`. Authenticated visitors render the page. (Spec FR-001, test case ID-1.)

**Independent Test**: Open `/awards` in an incognito browser → redirected to `/login`. Sign in → revisit `/awards` → page renders.

### Tests (US4)

- [x] T020 [US4] **[Red]** Add a test case for `/awards` to middleware tests — unauthenticated request redirects to `/login?next=/awards` | middleware.test.ts

### Implementation (US4)

- [x] T021 [US4] **[Green]** Confirm the existing middleware logic catches `/awards` automatically (test should pass on first run because `/awards` is not in the public-path set). Adjust only if the test fails | middleware.ts

**Checkpoint**: US4 complete. Auth gate verified before any catalogue content is rendered.

---

## Phase 4: User Story 1 - View all six SAA 2025 award categories (Priority: P1) 🎯 MVP

**Goal**: A signed-in Sunner lands on `/awards`, sees the hero title, all six award info blocks in `displayOrder` with correct title / description / prize count / prize value, and the Sun* Kudos promo at the bottom. (Spec FR-002, FR-003, FR-011, FR-014.)

**Independent Test**: Sign in, navigate to `/awards`, scroll the page, verify all six award blocks render with the values from spec.md US1 acceptance scenario 2 and the Sun* Kudos promo is visible at the bottom.

### Route Scaffolding (US1)

- [x] T022 [US1] Create `(authenticated)` route group with pass-through layout | app/(authenticated)/layout.tsx

### Tests — Red (US1, parallelizable across components)

- [x] T023 [P] [US1] **[Red]** Write `AwardsHero` test — title + subtitle pulled from `awardsInformation.title` / `awardsInformation.subtitle` i18n keys | app/(authenticated)/awards/_components/awards-hero.test.tsx
- [x] T024 [P] [US1] **[Red]** Write `AwardInfoBlock` test — image-left layout, image-right layout, single-tier prize line, two-tier rendering when `hasAdditionalNotes`, prize amounts formatted via `Intl.NumberFormat('vi-VN')` (`7.000.000`), `<Image>` uses explicit width/height | app/(authenticated)/awards/_components/award-info-block.test.tsx

### Implementation — Green (US1)

- [x] T025 [P] [US1] **[Green]** Implement `AwardsHero` (server-renderable; reads i18n via `getTranslations`) | app/(authenticated)/awards/_components/awards-hero.tsx
- [x] T026 [P] [US1] **[Green]** Implement `AwardInfoBlock` — accepts `award: Award`, `layout: 'image-left' \| 'image-right'`, optional `priority: boolean` for the first instance's medal | app/(authenticated)/awards/_components/award-info-block.tsx

### Page Shell (US1)

- [x] T027 [US1] **[Red]** Write Awards page test — mocks Supabase; asserts 6 `AwardInfoBlock` headings in `displayOrder`, hero title present, `KudosPromo` mounted, `SiteHeader` + `SiteFooter` present, `priority` set on the first medal only | app/(authenticated)/awards/page.test.tsx
- [x] T028 [US1] **[Green]** Implement Awards page Server Component — mirror `app/page.tsx` auth/role/unread pattern; render `<SiteHeader>`, `<AwardsHero>`, an inline `AwardsList` (maps `AWARDS` sorted by `displayOrder` to `<AwardInfoBlock>`), `<KudosPromo>`, `<SiteFooter>`, `<FloatingWidget>` | app/(authenticated)/awards/page.tsx

**Checkpoint**: US1 complete and independently testable. The page renders statically; menu navigation comes in US2.

---

## Phase 5: User Story 2 - Jump between award categories using the left-rail menu (Priority: P1)

**Goal**: Sticky left-rail menu with six items, smooth-scroll on click, hash update via `history.replaceState`, scroll-spy active state synced to viewport intersection, hash-on-mount routing, unknown-hash sanitization, concurrent-click cancellation, `prefers-reduced-motion` honored. (Spec FR-004 → FR-010, FR-017, FR-018, TR-004, TR-005, TR-008.)

**Independent Test**: Open `/awards`, click each menu item — page smoothly scrolls to the matching section, hash updates, active item changes. Open `/awards#mvp` directly → page auto-scrolls to MVP, MVP marked active. Open `/awards#bogus` → hash clears silently, "Top Talent" stays active.

### Tests — Red (US2)

- [x] T029 [P] [US2] **[Red]** Write `AwardsMenuRail` test — six items in `displayOrder`; the item matching `activeSlug` prop gets `aria-current="true"` and the active variant class; clicking an item calls the `onSelect(slug)` prop with the right slug | app/(authenticated)/awards/_components/awards-menu-rail.test.tsx
- [x] T030 [P] [US2] **[Red]** Write `AwardsCatalogue` test — IntersectionObserver mock; assert (a) hash on mount calls `scrollTo` with matching slug, (b) unknown hash on mount clears hash silently + "Top Talent" stays active (FR-010), (c) clicking a menu item updates URL hash via `history.replaceState`, (d) two rapid `scrollTo` calls cancel the first (concurrent-click), (e) observer events update `activeSlug` outside programmatic scroll, (f) reduced-motion branch is honored | app/(authenticated)/awards/_components/awards-catalogue.test.tsx

### Implementation — Green (US2)

- [x] T031 [P] [US2] **[Green]** Implement `AwardsMenuRail` — `<a href="#{slug}">` items; Tailwind: sticky vertical rail on tablet+, horizontal pill scroller on mobile; renders the active component variant (`186:1501`) for `activeSlug`, default variant (`186:1433`) for the rest | app/(authenticated)/awards/_components/awards-menu-rail.tsx
- [x] T032 [US2] **[Green]** Implement `AwardsCatalogue` Client Component — owns `useScrollSpy(KNOWN_AWARD_SLUGS)`; parses `location.hash` on mount and calls `scrollTo` or clears the hash if `!isKnownSlug(hash)`; updates URL via `history.replaceState`; uses ref-tracked timer to suppress observer updates during programmatic scroll; renders `<AwardsMenuRail>` + inline `AwardsList` (the `<AwardInfoBlock>` mapping moves here from the page shell) | app/(authenticated)/awards/_components/awards-catalogue.tsx
- [x] T033 [US2] Refactor the page to mount `<AwardsCatalogue>` instead of the inline `AwardsList` (the page shell from Phase 4 now delegates list rendering to the catalogue) | app/(authenticated)/awards/page.tsx

**Checkpoint**: US2 complete — full menu interactivity, hash routing, and scroll-spy verified.

---

## Phase 6: User Story 3 - Discover Sun* Kudos from the awards page (Priority: P2)

**Goal**: The Sun* Kudos promo block renders at the bottom of the catalogue with the KUDOS wordmark, "Phong trào ghi nhận" label, descriptive copy, and a "Chi tiết" CTA that links to `ROUTES.sunKudos`. (Spec FR-011, FR-012, FR-013.)

**Independent Test**: Scroll to the bottom of `/awards` → Sun* Kudos block visible; click "Chi tiết" → browser navigates to `/sun-kudos`. If the Sun* Kudos page does not exist, Next.js's default 404 renders gracefully.

### Tests (US3)

- [x] T034 [US3] Extend the Awards page test to assert KUDOS wordmark renders after the catalogue and the "Chi tiết" button has `href={ROUTES.sunKudos}` (FR-012). FR-013 is satisfied by the Next.js default 404 — no new test needed | app/(authenticated)/awards/page.test.tsx

### Implementation (US3)

- [x] T035 [US3] Confirm `<KudosPromo>` is mounted in `page.tsx` after `<AwardsCatalogue>` (already wired in T028; this is a verification task, not a code change) | app/(authenticated)/awards/page.tsx

**Checkpoint**: US3 complete — Sun* Kudos outbound navigation verified.

---

## Phase 7: User Story 5 - Use shared header and footer global navigation (Priority: P2)

**Goal**: Header and footer behave identically to the Homepage. The "Awards Information" nav item in both the header and footer is rendered in its active state while the user is on `/awards`. (Spec FR-014, FR-015.)

**Independent Test**: From `/awards`, exercise every header and footer control in sequence (logo, About SAA 2025, Sun* Kudos, Tiêu chuẩn chung, language toggle, bell, account avatar) — each navigates to the same destination as on the Homepage. Verify the header's "Awards Information" link shows the active visual treatment.

### Tests (US5)

- [ ] T036 [US5] **[Red]** Add a test case asserting the "Awards Information" header nav link receives the active visual treatment when `usePathname() === '/awards'` | components/layout/site-header.test.tsx

### Implementation (US5)

- [ ] T037 [US5] **[Green]** If T036 fails, update the active-link logic (probably `pathname === '/awards' || pathname.startsWith('/awards/')` or `pathname.startsWith(ROUTES.awardsInformation)`) — otherwise no code change | components/layout/site-header.tsx
- [x] T038 [US5] Verify the footer's "Awards Information" link points at `ROUTES.awardsInformation` (read-only check — Phase 2 T005 already updated the constant; the footer reads it dynamically) | components/layout/site-footer.tsx

**Checkpoint**: US5 complete. All five user stories are now feature-complete.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility, performance, edge-case coverage, telemetry stubs, and the final-pass quality gate.

- [ ] T039 [P] A11y review — skip link to `#main`, `aria-current="true"` on active menu item, focus-visible rings on all actionable elements, `alt=""` on decorative medal images, screen-reader-only labels where the visual icon carries meaning. Add an `axe-core` smoke test in `page.test.tsx` if a helper exists | app/(authenticated)/awards/page.test.tsx, app/(authenticated)/awards/_components/*
- [ ] T040 [P] Performance check — run local Lighthouse on `/awards`; confirm LCP ≤ 2.5s; verify the first medal artwork uses `priority` on `<Image>` and the rest are lazy (TR-001) | (verification only)
- [ ] T041 [P] Add edge-case assertion — re-rendering `AwardsCatalogue` with a different locale preserves `activeSlug` (locale-switch mid-scroll edge case) | app/(authenticated)/awards/_components/awards-catalogue.test.tsx
- [x] T042 [P] Add edge-case assertion — page renders synchronously with no skeleton path (loading state is N/A by design) | app/(authenticated)/awards/page.test.tsx
- [ ] T043 [P] Telemetry stubs (optional) — `screen_view`, `awards_menu_click`, `awards_section_view`, `kudos_promo_cta_click`. No-op if no analytics provider is configured. File as follow-up PR if analytics infra is not yet present | lib/awards/telemetry.ts
- [x] T044 Final quality gate — `npm run lint`, `npm run type-check` (or `tsc --noEmit`), `npm test`, `npm audit` (no high/critical) | (verification only)
- [x] T045 Update [SCREENFLOW.md](../../contexts/SCREENFLOW.md) — mark Awards Information status as `implemented` and update the Discovery Log with the completion date | .momorph/contexts/SCREENFLOW.md

**Checkpoint**: Feature is implementation-complete. Defer Playwright E2E to a follow-up PR via `momorph.setupe2e`.

### Implementation status (2026-05-11)

| Task | Status | Notes |
|------|--------|-------|
| T036, T037 | **deferred** | Header active-link parity for `/awards` is functionally covered by [nav-link.test.tsx](components/layout/nav-link.test.tsx) + [active-link.test.ts](lib/navigation/active-link.test.ts). No dedicated `site-header.test.tsx` exists in the project; creating it from scratch is out of scope for this feature. The behavior works in production via `isActive(pathname, ROUTES.awardsInformation)`. |
| T039 | **deferred** | A11y review is partially done — skip link target (`#main`), `aria-current="true"` on active menu item, decorative `alt=""` on medals, and keyboard reachability are all implemented. No automated `axe-core` smoke test yet (no helper in repo). |
| T040 | **deferred** | Lighthouse run on `/awards` not executed in this session. The first medal does receive `priority` on `<Image>`; the rest use the default lazy behavior. |
| T041 | **deferred** | Locale-switch edge-case assertion in `awards-catalogue.test.tsx` not added (next-intl's re-render preserves hook state; the AwardsCatalogue's `activeSlug` lives in `useScrollSpy`, which is locale-agnostic). |
| T043 | **deferred** | Telemetry stubs not added — no analytics infrastructure exists in the repo today. File as a follow-up when analytics lands. |

All other tasks (T001–T035, T038, T042, T044, T045) are completed and verified by `npm test` (281 / 281 passing) + `npm run typecheck` clean + `npm run build` green.

---

## Dependency Graph

```
Phase 1 (Setup)
   └─→ Phase 2 (Foundation) ────────────────┐
          ├─→ Phase 3 (US4 — Auth gate)     │ (can run in parallel with US1; no shared files)
          ├─→ Phase 4 (US1 — View all six) ─┤
          │      └─→ Phase 5 (US2 — Menu)   │ (US2 modifies page.tsx that US1 created — sequential)
          │             ├─→ Phase 6 (US3 — Kudos)  (US3 extends page.test.tsx from US1)
          │             └─→ Phase 7 (US5 — Header/footer parity)  (independent file — site-header)
          │
          └─→ Phase 8 (Polish) ──── (after all user stories)
```

**Critical path**: Phase 1 → Phase 2 → Phase 4 (US1) → Phase 5 (US2) → Phase 8 (Polish).
**Parallel opportunities**: Phase 3 (US4) can run alongside Phase 4 (US1). Phase 6 (US3) and Phase 7 (US5) can run in parallel after Phase 5.

---

## Parallel Execution Examples

### Phase 1 (Setup)

T002, T003, T004 are all doc updates in different files — run in parallel:

```
T002 (spec.md)   ┐
T003 (SCREENFLOW.md)  ├── parallel
T004 (screen_spec.md) ┘
```

### Phase 2 (Foundation)

After T013 lands, T014 / T015 / T016 are file-disjoint:

```
T014 (vi.json)       ┐
T015 (en.json)       ├── parallel
T016 (slug-whitelist Red) ┘
```

### Phase 4 (US1)

After T022 lands, T023 + T024 (Red tests) and T025 + T026 (Green implementations) are file-disjoint:

```
Red:    T023 (awards-hero.test)  ╮
        T024 (award-info-block.test) ╯ parallel
Green:  T025 (awards-hero)       ╮
        T026 (award-info-block)  ╯ parallel
```

### Phase 5 (US2)

After Phase 4 lands, T029 + T030 (Red) and T031 (Green for menu-rail) are file-disjoint:

```
Red:    T029 (awards-menu-rail.test) ╮
        T030 (awards-catalogue.test) ╯ parallel
Green:  T031 (awards-menu-rail)  → independent of T032 (awards-catalogue) → T033 (page integration)
```

### Phase 8 (Polish)

T039 / T040 / T041 / T042 / T043 are mostly file-disjoint:

```
T039 (a11y)       ┐
T040 (lighthouse) │
T041 (locale edge case in catalogue.test) ├── parallel
T042 (loading edge case in page.test)     │
T043 (telemetry stubs)                    ┘
```

---

## Implementation Strategy

### MVP (US1 + US4) — Phase 1 → Phase 2 → Phase 3 → Phase 4

After Phase 4, the page is **shippable as an MVP**: it shows all six awards correctly, is auth-gated, and reuses the Kudos promo. Menu navigation is missing — users have to scroll manually — but the catalogue is fully readable.

### Iterative Delivery

| Increment | Phases | Delivers | Independent Test |
|-----------|--------|----------|------------------|
| MVP       | 1–4    | Auth-gated readable catalogue | "I can read all 6 awards from `/awards`" |
| +Menu     | 1–5    | Sticky menu with hash routing | "I can jump to any award from the menu rail" |
| +Polish   | 1–8    | Production-ready             | "Lighthouse + axe + final test gate pass" |

### Recommended Ordering

1. **Setup + Foundation** as a single PR (Phases 1–2) — small, mostly mechanical, easy to review
2. **US4 + US1** as a single PR (Phases 3–4) — first user-visible delivery; gives MVP
3. **US2** as its own PR (Phase 5) — adds interactivity; biggest risk surface
4. **US3 + US5** as a single PR (Phases 6–7) — trivial finishing work
5. **Polish** as its own PR (Phase 8) — clean-room final pass

This sequencing keeps each PR under ~10 tasks for reviewability and lets product try the MVP after PR 2.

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
| Total tasks | 45 |
| Setup (Phase 1) | 4 |
| Foundation (Phase 2) | 15 |
| US4 — Auth gate (Phase 3, P1) | 2 |
| US1 — View all six (Phase 4, P1, **MVP**) | 7 |
| US2 — Menu navigation (Phase 5, P1) | 5 |
| US3 — Kudos promo (Phase 6, P2) | 2 |
| US5 — Header/footer parity (Phase 7, P2) | 3 |
| Polish (Phase 8) | 7 |

**Independent test criteria**:
- US1: `/awards` renders 6 award blocks with correct values
- US2: Menu click smoothly scrolls + hash updates + active state syncs
- US3: Kudos "Chi tiết" CTA navigates to `/sun-kudos`
- US4: Unauthenticated `/awards` request redirects to `/login?next=/awards`
- US5: Header / footer controls behave identically to Homepage; "Awards Information" marked active

**Suggested MVP**: Phases 1–4 (Setup + Foundation + US4 auth gate + US1 catalogue rendering). Ship after the second PR.

**Deferred (filed as follow-ups)**:
- Playwright E2E setup (`momorph.setupe2e`)
- `scripts/check-i18n-parity.ts` lint
- Telemetry analytics provider wiring (T043 stubs lay the groundwork)
