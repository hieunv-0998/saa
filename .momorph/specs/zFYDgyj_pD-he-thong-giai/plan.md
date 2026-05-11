# Implementation Plan: Hệ thống giải (Awards Information)

**Frame**: `zFYDgyj_pD-he-thong-giai`
**Date**: 2026-05-11
**Spec**: `.momorph/specs/zFYDgyj_pD-he-thong-giai/spec.md`

---

## Summary

Build the Awards Information page at `/awards` — an auth-gated long-scroll catalogue describing the six SAA 2025 award categories, with a sticky left-rail menu, smooth-scroll hash navigation, and a re-used Sun* Kudos promo block at the bottom.

The page is **read-only and content-static**: there is no backend write surface and no new API endpoint. Award structural data lives in the existing static config file [lib/content/awards.ts](lib/content/awards.ts); display copy lives in the existing [lib/i18n/messages/{en,vi}.json](lib/i18n/messages/) bundles. We extend both in place, plus we add a single new page, three new components, and one shared component extracted from the homepage.

The recently shipped Homepage SAA establishes every reusable pattern this page needs — shared header, shared footer, server-component-with-auth-fallback page shell, static award catalogue, i18n via `next-intl`. The plan deliberately mirrors that page so the codebase converges rather than fans out.

---

## Technical Context

| Aspect | Decision |
|--------|----------|
| Language / Framework | TypeScript 5 strict / Next.js 16 App Router / React 19 |
| Primary Dependencies | next-intl, Supabase SSR (`@supabase/ssr`), Tailwind CSS 4 |
| Database | PostgreSQL via Supabase — **no new tables**; awards stay as static config |
| Testing | Vitest + React Testing Library (co-located `*.test.tsx`). Playwright **deferred** — see Risks |
| State Management | Server Components for auth + locale + scroll-spy hook (client) |
| API Style | Server Components read static config directly; **no new route handlers required** |
| i18n | `next-intl` + locale cookie (`saa_locale`); flat-key JSON message bundles |

---

## Spec ↔ Codebase Reconciliation

Three points where `spec.md` does not match the working codebase. The plan resolves each:

| Spec said | Codebase reality | Plan decision |
|-----------|------------------|---------------|
| Page route `/awards` | `lib/routes.ts` currently exports `awardsInformation: '/awards-information'` | Update `ROUTES.awardsInformation = '/awards'`. Add a server-side redirect at `/awards-information` → `/awards` so older Homepage links keep working until they're regenerated. |
| Data via `GET /api/awards` returning `AwardsCatalogue` | `AWARDS` is a static `readonly` array in `lib/content/awards.ts` | Extend the static array with the new fields (`prizeCount`, `prizeAudience`, `prizeTiers`, `layout`, `displayOrder`, `hasAdditionalNotes`) and import it directly from the Awards page. **Do not** introduce `/api/awards`. Document the trade-off in the file's header comment so a future "make awards admin-editable" RFC has a starting point. |
| Slug `signature-2025-creator` | Existing slug `signature-creator-2025` (already shipped on Homepage card hash targets) | Keep the **existing** slug `signature-creator-2025` and update `spec.md` + Notes to match. Changing it now would require Homepage card updates and a redirect — not worth it. |

Update `spec.md` (Key Entities + Notes), `SCREENFLOW.md`, and `screen_specs/he-thong-giai.md` as part of Phase 1 (Foundation) so the docs stop disagreeing with the code.

---

## Constitution Compliance Check

*GATE: Must pass before implementation can begin*

- [x] Follows project coding conventions (PascalCase components, kebab-case files, 2-space indent, single quotes)
- [x] Uses approved libraries (Next.js App Router, Tailwind 4, next-intl, Supabase SSR, Vitest)
- [x] Adheres to folder structure (`app/(authenticated)/awards/`, `components/awards/`, `lib/content/awards.ts`, `types/award.ts`)
- [x] Meets security requirements (auth check via Supabase SSR before render; `prefers-reduced-motion`; hash sanitization against known-slug whitelist)
- [x] Follows testing standards (Vitest unit/integration ≥ 80%; **TDD ordering Red→Green→Refactor per §III enforced phase-by-phase below**; Playwright deferred — see Risks)

**Violations / exceptions**: None. The "no `/api/awards`" choice does not violate §II — the constitution prefers Server Component fetches over client-side `fetch` to own API routes, and using a typed static config is a strict subset of that pattern.

---

## Architecture Decisions

### Frontend Approach

- **Page shell**: Server Component (`app/(authenticated)/awards/page.tsx`) mirroring the Homepage pattern — `getUser()` once, resolve `isAuthenticated` + `role` + `unreadCount`, pass down to `<SiteHeader>`. Wrap in try/catch with safe defaults (per §II + the homepage convention at [app/page.tsx:23](app/page.tsx#L23)).
- **Route group**: Create `app/(authenticated)/` route group so the page filesystem signals its auth requirement, even though the existing middleware already enforces it. This puts us on the path for future auth-only routes (Profile detail, Admin Dashboard) without re-establishing the convention each time.
- **Component pattern**: Atomic-ish — four new components:
  - `AwardsHero` (Server Component, static i18n title block) — composition over [_components/awards-header.tsx](app/_components/awards-header.tsx) reuse since the page header here uses different copy.
  - `AwardsCatalogue` (Client Component — owns scroll-spy state, hash sync, smooth-scroll behavior) wrapping `AwardsMenuRail` + an inline `AwardsList`.
  - `AwardsMenuRail` (Client Component, receives `activeSlug` + `onSelect` props, renders the six menu items with the matching variant).
  - `AwardInfoBlock` (Server Component, accepts `Award` + `layout` + `priority` props, renders one section) — used 6× by the inline `AwardsList`. (Server-renderable because it has no client interactivity; the parent `AwardsCatalogue` is the client boundary.)

  `AwardsList` is **not** a separate file — it's an inline `.map()` inside `AwardsCatalogue`. It's referenced as a logical module elsewhere (test scope, component hierarchy) for clarity.
- **Sun* Kudos promo extraction**: Move [app/_components/kudos-promo.tsx](app/_components/kudos-promo.tsx) → `components/promotions/kudos-promo.tsx`. Update Homepage import. Re-use on the Awards page. The component itself is unchanged.
- **Scroll-spy & smooth-scroll**: Implemented in a custom hook `useScrollSpy(slugs: string[])` in `lib/awards/use-scroll-spy.ts` using `IntersectionObserver` (per TR-005). The hook returns `{ activeSlug, scrollTo(slug) }`. Disable observer updates while a programmatic scroll is in flight (set/clear a ref-tracked flag).
- **Reduced motion**: Resolve `prefers-reduced-motion: reduce` via `window.matchMedia` inside `scrollTo`, branch on `behavior: 'auto'` vs `'smooth'`.
- **Hash handling**: On mount, parse `location.hash`, validate against slug whitelist (per FR-010), call `scrollTo(slug)` or clear hash silently. Update hash via `history.replaceState` on programmatic scroll so back-button works naturally.

### Backend Approach

- **No new API endpoints, no new tables**. Award structural data is extended in `lib/content/awards.ts`; display copy in `lib/i18n/messages/{en,vi}.json` under the existing `awards` namespace (extend with `description`, `prizeAmount`, `prizeAudience`, `additionalNotes`, etc., keyed by award `id`).
- **Auth gate**: Inherited from `middleware.ts` (no change). The route is under `app/(authenticated)/` so even if someone removes the middleware exclusion later, the convention reads as auth-only at a glance.

### Integration Points

- **Existing services**: Supabase SSR (`lib/supabase/server.ts`), `getProfileRole()` ([lib/auth/profile.ts](lib/auth/profile.ts)), `getUnreadCount()` ([lib/notifications/repository.ts](lib/notifications/repository.ts)).
- **Shared components**: `<SiteHeader>`, `<SiteFooter>`, `<FloatingWidget>`, `<KudosPromo>` (after extraction).
- **Routes**: `ROUTES.awardsInformation` → updated to `/awards`. `ROUTES.sunKudos` unchanged (the `KudosPromo` already links there).
- **Asset directory**: `public/assets/awards-information/` — new sub-folder for the page's hero background (the "ROOT FURTHER key visual" variant from this frame) and any per-award medal artwork. Use `list_media_nodes` / `get_media_files` during Phase 0. Re-use existing `/assets/homepage/awards/*-thumb.png` if the medal artwork matches; otherwise add a new field `Award.detailMedalSrc` separate from `thumbnailSrc`.

---

## Project Structure

### Documentation (this feature)

```text
.momorph/specs/zFYDgyj_pD-he-thong-giai/
├── spec.md              # Feature specification (existing — minor update during Phase 1)
├── plan.md              # This file
├── tasks.md             # Generated next via /momorph.tasks
└── research.md          # Not required — Explore agent output captured in this plan
```

### New Files

| File | Purpose |
|------|---------|
| `app/(authenticated)/layout.tsx` | Route-group layout — passes through; primarily a filesystem signal of auth-only routes |
| `app/(authenticated)/awards/page.tsx` | Awards Information page (Server Component shell — auth, locale, render `<AwardsHero>` + `<AwardsCatalogue>` + `<KudosPromo>`) |
| `app/(authenticated)/awards/_components/awards-hero.tsx` | Hero title block ("Sun* Annual Awards 2025" / "Hệ thống giải thưởng SAA 2025") + background key visual |
| `app/(authenticated)/awards/_components/awards-catalogue.tsx` | Client Component wrapping menu rail + list; owns `useScrollSpy` hook |
| `app/(authenticated)/awards/_components/awards-menu-rail.tsx` | Left rail with 6 items; renders the active variant on the slug that matches `activeSlug` |
| `app/(authenticated)/awards/_components/award-info-block.tsx` | One award section (medal + content), accepts `Award` + `layout` props |
| `app/(authenticated)/awards/page.test.tsx` | Vitest integration test for the page shell |
| `app/(authenticated)/awards/_components/awards-hero.test.tsx` | Unit test for hero title/subtitle i18n keys |
| `app/(authenticated)/awards/_components/award-info-block.test.tsx` | Unit test for content rendering across both layouts |
| `app/(authenticated)/awards/_components/awards-catalogue.test.tsx` | Unit test for the scroll-spy + active-state behavior (with `IntersectionObserver` mock) |
| `app/(authenticated)/awards/_components/awards-menu-rail.test.tsx` | Unit test for active-variant rendering + click → `scrollTo` |
| `lib/awards/use-scroll-spy.ts` | `useScrollSpy(slugs)` hook |
| `lib/awards/use-scroll-spy.test.ts` | Unit test — IntersectionObserver mock + reduced-motion branch |
| `lib/awards/slug-whitelist.ts` | `KNOWN_AWARD_SLUGS` array + `isKnownSlug()` helper for FR-010 hash sanitization |
| `lib/awards/slug-whitelist.test.ts` | Unit test for the helper |
| `components/promotions/kudos-promo.tsx` | Moved from `app/_components/kudos-promo.tsx`; no behavior changes |
| `components/promotions/kudos-promo.test.tsx` | Moved with the component |
| `app/awards-information/route.ts` | Permanent redirect (HTTP 308) from the legacy `/awards-information` path to `/awards`. Required: existing Homepage card links and the original `lib/routes.ts` constant point at `/awards-information`. |

### Modified Files

| File | Changes |
|------|---------|
| `lib/routes.ts` | `awardsInformation: '/awards'` (was `/awards-information`) |
| `lib/content/awards.ts` | Extend `Award` interface with `prizeCount`, `prizeAudience` (`'individual' \| 'team' \| 'unit'`), `prizeTiers: PrizeTier[]`, `layout` (`'image-left' \| 'image-right'`), `displayOrder` (1–6), `hasAdditionalNotes`. Add `PrizeTier` interface. Update header comment to reference this plan and the spec. |
| `lib/i18n/messages/vi.json` | Add `awards.{id}.description`, `awards.{id}.prizeAmount` (display string for the amount), `awards.{id}.additionalNotes` (only `signatureCreator`); add `awards.prizeAudience.{individual\|team\|unit}` labels (`"Cá nhân"`, `"Tập thể"`, `"Đơn vị"`); add page-level keys `awardsInformation.title`, `awardsInformation.subtitle`, `awardsInformation.menuItems.{id}`. |
| `lib/i18n/messages/en.json` | Same key set as `vi.json`, English copy |
| `app/page.tsx` | Update `KudosPromo` import path to `@/components/promotions/kudos-promo` |
| `app/_components/kudos-promo.test.tsx` | Delete after move (tests follow the file) |
| `components/layout/site-header.tsx` | If the header's active-link logic does not already pick up `/awards`, add it (Phase 4 step 2). Verify by reading the file during Phase 1. |
| `components/layout/site-footer.tsx` | Verify footer link uses `ROUTES.awardsInformation` (already the case after the routes.ts update in Phase 1 step 2) — no code change expected |
| `middleware.test.ts` | Add a test case for `/awards` — unauthenticated request redirects to `/login?next=/awards` (Phase 3 step 1 Red) |
| `components/layout/site-header.test.tsx` | Add a test case for active-link visual treatment when `usePathname() === '/awards'` (Phase 4 step 2 Red) |
| `.momorph/specs/zFYDgyj_pD-he-thong-giai/spec.md` | Reconciliation: drop `/api/awards` from API table; correct slug to `signature-creator-2025`; replace `id: UUID` with the typed enum from `lib/content/awards.ts` |
| `.momorph/contexts/SCREENFLOW.md` | Update `/awards` row to reflect the no-backend-endpoint decision |
| `.momorph/contexts/screen_specs/he-thong-giai.md` | Same reconciliation as `spec.md` |

### Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| (none) | — | All required dependencies already in the project: `next-intl`, `@supabase/ssr`, `tailwindcss`, `vitest`, `@testing-library/react`, `next` |

---

## Implementation Strategy

### Phase 0: Asset Preparation

1. **Run `list_media_nodes` on `zFYDgyj_pD`** — inventory the page's media (hero key visual, per-award medal images, KUDOS-block background — see screen-spec component IDs).
2. **Diff against `public/assets/homepage/awards/*`** — which medals are reused from Homepage vs which need a separate variant for the detail page (the design uses a single shared component `81:2443`, so most should reuse).
3. **Download deltas via `get_media_files`** into `public/assets/awards-information/`. Add `Award.detailMedalSrc` field only if assets actually differ; otherwise the existing `thumbnailSrc` suffices.
4. **Verify naming convention** matches `public/assets/homepage/awards/{slug}-{kind}.png` for consistency.

**Constitution §III is NON-NEGOTIABLE: Red → Green → Refactor.** Every implementation phase below is split into a *Red* step (write a failing test) and a *Green* step (implement minimum code to pass). A *Refactor* step is implicit when the Green step lands cleanly.

### Phase 1: Foundation

1. **Reconcile spec ↔ code mismatches** (route, slug, API). Update spec.md / SCREENFLOW.md / screen-spec in a single commit so reviewers see the change atomically.
2. **Update `lib/routes.ts`** → `awardsInformation: '/awards'`. Add `/awards-information` permanent redirect (`app/awards-information/route.ts`). Then re-run the full test suite — existing tests that reference `awardsInformation` should pass without edits.
3. **Extract `KudosPromo`** to `components/promotions/`. Move both the component and its test file together. Update homepage import. Run Vitest — homepage tests must pass unchanged (this is a pure move).
4. **Extend `Award` interface** in `lib/content/awards.ts` with the six new fields. Populate from spec acceptance scenario 2:

   | id | prizeCount | prizeAudience | prizeTiers | layout | displayOrder | hasAdditionalNotes |
   |----|-----------|---------------|-----------|--------|--------------|---------------------|
   | topTalent | 10 | unit | `[{amount:7_000_000, currency:'VND', audience:'unit'}]` | image-left | 1 | false |
   | topProject | 2 | team | `[{amount:15_000_000, currency:'VND', audience:'team'}]` | image-right | 2 | false |
   | topProjectLeader | 3 | individual | `[{amount:7_000_000, currency:'VND', audience:'individual'}]` | image-left | 3 | false |
   | bestManager | 1 | individual | `[{amount:10_000_000, currency:'VND', audience:'individual'}]` | image-right | 4 | false |
   | signatureCreator | 1 | individual | `[{amount:5_000_000, currency:'VND', audience:'individual'}, {amount:8_000_000, currency:'VND', audience:'team'}]` | image-left | 5 | true |
   | mvp | 1 | individual | `[{amount:15_000_000, currency:'VND', audience:'individual'}]` | image-right | 6 | false |

5. **Add i18n keys** in both `vi.json` and `en.json` (titles, subtitle, menu labels, descriptions, prize-audience labels, additional notes for Signature Creator) — see the "Localization keys" section in Notes for the exact key list. Both files MUST be updated in the same commit.
6. **Build `slug-whitelist` (TDD)**:
   - **Red**: write `lib/awards/slug-whitelist.test.ts` — covers `isKnownSlug` for all 6 known slugs (true), an unknown slug (false), an empty string (false), case-mismatch (false).
   - **Green**: write `lib/awards/slug-whitelist.ts` with `KNOWN_AWARD_SLUGS` array (derived from `AWARDS.map(a => a.slug)`) and `isKnownSlug()` helper.
7. **Build `useScrollSpy` hook (TDD)**:
   - **Red**: write `lib/awards/use-scroll-spy.test.ts` — IntersectionObserver mock; assertions for: default active slug, slug change on intersection, `scrollTo` updates `activeSlug` synchronously, observer disabled while `scrollTo` is in flight (no flicker), `prefers-reduced-motion: reduce` branch picks `behavior: 'auto'`.
   - **Green**: implement `lib/awards/use-scroll-spy.ts` exporting `useScrollSpy(slugs: string[]): { activeSlug, scrollTo(slug) }`.

### Phase 2: US1 — View all six SAA 2025 award categories (P1)

1. **Create `(authenticated)` route group** with pass-through `layout.tsx`.
2. **`AwardInfoBlock` (TDD)**:
   - **Red**: write `app/(authenticated)/awards/_components/award-info-block.test.tsx` — covers (a) image-left layout, (b) image-right layout, (c) single-tier award renders one prize line, (d) `hasAdditionalNotes=true` renders `awards.{id}.additionalNotes`, (e) prize amounts formatted via `Intl.NumberFormat('vi-VN')` (`7.000.000`), (f) medal image uses `<Image>` with explicit width/height.
   - **Green**: implement `award-info-block.tsx`. First instance receives `priority` prop for LCP.
3. **`AwardsHero` (TDD)**:
   - **Red**: write `app/(authenticated)/awards/_components/awards-hero.test.tsx` — verifies title + subtitle pulled from `awardsInformation.title` / `awardsInformation.subtitle` i18n keys.
   - **Green**: implement `awards-hero.tsx`.
4. **`AwardsList` (TDD)** — internal piece, no own component file; covered by `awards-catalogue.test.tsx` integration assertions (it just maps `AWARDS` sorted by `displayOrder`).
5. **Page shell (TDD)**:
   - **Red**: write `app/(authenticated)/awards/page.test.tsx` — mocks Supabase, asserts: page renders 6 `AwardInfoBlock` headings in `displayOrder`, hero title is present, `KudosPromo` is mounted, header/footer present, `priority` is set on the first medal only.
   - **Green**: implement `page.tsx` mirroring [app/page.tsx](app/page.tsx).

### Phase 3: US4 — Auth gate (P1) & US2 — Menu navigation (P1)

US4 first because it's foundational:

1. **Auth gate (TDD)**:
   - **Red**: extend `middleware.test.ts` with a case for `/awards` — unauthenticated request must redirect to `/login?next=/awards`.
   - **Green**: confirm no middleware changes are needed (the route is non-public by default). Test should pass on the first run if the existing middleware logic covers any path not in the public set.
2. **`AwardsMenuRail` (TDD)**:
   - **Red**: write `awards-menu-rail.test.tsx` — six items render in `displayOrder`; the item matching `activeSlug` prop has `aria-current="true"` and uses the active component-variant class; clicking an item calls the `onSelect(slug)` prop.
   - **Green**: implement `awards-menu-rail.tsx`. Items are `<a href="#slug">`. Sticky on tablet+, horizontal pill row on mobile (Tailwind responsive classes).
3. **`AwardsCatalogue` (TDD)**:
   - **Red**: write `awards-catalogue.test.tsx` — IntersectionObserver mock; assertions for: (a) hash on mount calls `scrollTo` with matching slug, (b) unknown hash on mount clears the hash silently and "Top Talent" stays active (FR-010), (c) clicking a menu item updates the URL hash via `history.replaceState`, (d) two rapid `scrollTo` calls cancel the first (concurrent-click edge case), (e) observer events update `activeSlug` while no programmatic scroll is in flight, (f) reduced-motion branch is honored.
   - **Green**: implement `awards-catalogue.tsx` — wraps `useScrollSpy(slugs)` + `<AwardsMenuRail>` + `AwardsList`. Cancellation uses a ref-tracked timer ID for `setTimeout`-based scroll-complete detection (or `scrollend` event where supported).

### Phase 4: US3 — Sun* Kudos promo (P2) & US5 — Shared header/footer parity (P2)

1. **Kudos promo integration**: `<KudosPromo>` is already extracted (Phase 1). The Awards page imports it. Add an integration assertion in `page.test.tsx` ("KUDOS wordmark visible after scroll", "Chi tiết button has `href={ROUTES.sunKudos}`"). FR-013 (404 fallback) is handled by Next.js's default error boundary — no new code, no new test (the Kudos page itself is out of scope).
2. **Header active-link parity (TDD)**:
   - **Red**: add a test case in `site-header.test.tsx` asserting that when `usePathname() === '/awards'`, the "Awards Information" nav link receives the active visual treatment (per FR-015).
   - **Green**: if the test fails, adjust the active-link logic in `site-header.tsx` (probably switching from exact match to `startsWith`). If it already passes, no implementation change needed.
3. **Footer parity**: footer uses `ROUTES.awardsInformation`, which is now `/awards` after Phase 1 — no further change required.

### Phase 5: Polish

1. **A11y review**: skip link to `#main`, `aria-current="true"` on active menu item, focus-visible rings, keyboard scroll handling (Enter on `<a href="#slug">` works for free), screen-reader-only labels on medal images. Add an `axe-core` smoke test in `page.test.tsx` if a helper exists; otherwise file as a follow-up.
2. **Performance check**: confirm LCP via local Lighthouse run; verify the first medal artwork uses `priority` and the rest are lazy.
3. **Spec edge cases not already covered**:
   - **Loading state**: assert in `page.test.tsx` that there is no skeleton path — `AWARDS` is an import-time constant, so the page renders synchronously. The "loading state" edge case from spec is N/A and that's a feature, not a gap.
   - **More-than-6 / fewer-than-6 awards**: add a unit test in `awards-list` coverage that confirms the page renders exactly `AWARDS.length` blocks, sorted by `displayOrder`. Since the source is a typed `readonly` array of length 6, the FR-002 ordering constraint is enforced at compile time — no defensive code needed.
   - **Locale switch mid-scroll**: assert in `awards-catalogue.test.tsx` that re-rendering with a different locale preserves `activeSlug` (i.e. the hook state survives a parent re-render).
   - **Hash sanitization**: covered in Phase 3 step 3 (FR-010).
4. **Telemetry hooks** (deferred, optional): `screen_view`, `awards_menu_click`, `awards_section_view`, `kudos_promo_cta_click`. Stub functions that no-op if no analytics provider is configured. File as a follow-up PR if no analytics infra exists yet.

### Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Asset diffs vs Homepage (medal artwork might not be reusable as-is) | Medium | Low | Phase 0 diff check; add `detailMedalSrc` field only if needed |
| Scroll-spy flicker during programmatic scroll on Safari | Medium | Medium | Set a "scrolling" ref that suppresses observer updates; integration test in Chromium + manual smoke on Safari |
| Removing `/awards-information` breaks an external bookmark | Low | Low | Permanent redirect via `app/awards-information/route.ts` |
| Playwright not in repo yet — full E2E coverage of test cases ID-9 / ID-11 (scroll behavior) is hard with jsdom | High | Medium | Use the IntersectionObserver mock pattern in `awards-catalogue.test.tsx` (acceptable for unit). Defer real E2E to a dedicated Playwright setup PR (`momorph.setupe2e`). Document in tasks.md as a follow-up. |
| Header active-link logic doesn't pick up route-group paths | Low | Low | Verify in Phase 1 by reading `site-header.tsx`; add `pathname.startsWith('/awards')` if needed |
| Locale resource file diverges between vi and en | Low | Medium | Codebase currently has no i18n-parity check. Mitigation: include both bundle edits in a single commit and review them side-by-side. Out of scope for this feature; if recurring, file a follow-up to add `scripts/check-i18n-parity.ts`. |
| TDD ordering slips under deadline pressure | Medium | Medium | Each implementation phase explicitly lists the Red step before the Green step. Reviewers should reject any PR where the test was added in the same commit as the implementation it covers — split into two commits so the failing-test commit is visible. |

### Estimated Complexity

- **Frontend**: Medium (one new page, four new components — `AwardsHero`, `AwardsCatalogue`, `AwardsMenuRail`, `AwardInfoBlock`; one new hook `useScrollSpy` plus one pure helper `slug-whitelist`; one component extraction `KudosPromo`. Scroll-spy is the only non-trivial logic.)
- **Backend**: None (no API, no DB changes)
- **Testing**: Medium (IntersectionObserver mocking is fiddly; reduced-motion + hash sanitization both need their own tests)

---

## Integration Testing Strategy

### Test Scope

- [x] **Component / Module interactions**: `<AwardsCatalogue>` ↔ `useScrollSpy` ↔ `<AwardsMenuRail>` ↔ inline `AwardsList` rendering `<AwardInfoBlock>` 6×
- [x] **External dependencies**: Supabase SSR (`getUser`) — mocked in tests
- [ ] **Data layer**: N/A (no DB; static config)
- [x] **User workflows**: Auth redirect, hash-on-mount navigation, click-to-scroll, scroll-spy active-state, language switch

### Test Categories

| Category | Applicable? | Key Scenarios |
|----------|-------------|---------------|
| UI ↔ Logic | Yes | Menu click triggers `scrollTo`; scroll updates `activeSlug`; hash mismatch clears silently |
| Service ↔ Service | Yes | Auth gate redirect via middleware (existing pattern) |
| App ↔ External API | No | No external API call |
| App ↔ Data Layer | No | No DB read for this page |
| Cross-platform | Partial | Mobile pill-rail vs desktop vertical rail — covered by responsive Tailwind classes; verified manually on resize |

### Test Environment

- **Environment type**: Local Vitest (jsdom) + manual verification on the dev server
- **Test data strategy**: Static `AWARDS` array imported as-is; mock Supabase via `vi.mock('@/lib/supabase/server')`
- **Isolation approach**: Fresh DOM per `test()` (Vitest default with RTL `cleanup`)

### Mocking Strategy

| Dependency Type | Strategy | Rationale |
|-----------------|----------|-----------|
| Supabase SSR client | Mock (`vi.mock`) | No need to hit the network; auth state is the only thing the page reads |
| IntersectionObserver | Polyfill / mock with controllable `intersectionRatio` events | jsdom doesn't ship one; the scroll-spy test must drive intersection manually |
| `matchMedia` | Mock with controllable `matches` for `prefers-reduced-motion` | jsdom doesn't ship; needed for TR-008 branch |
| `next-intl` | Real (wrap in `<NextIntlClientProvider>` with the project's vi/en bundles) | Tests exercise real strings — protects against missing key regressions |

### Test Scenarios Outline

1. **Happy Path**
   - [ ] Signed-in user navigates to `/awards`; page renders 6 award blocks in `displayOrder`
   - [ ] Page mounted with `#mvp` hash; auto-scrolls to MVP section; menu rail marks MVP active
   - [ ] User clicks "Best Manager" in menu rail; hash becomes `#best-manager`; menu rail updates
2. **Error Handling**
   - [ ] Unauthenticated request to `/awards` → middleware redirect to `/login?next=/awards`
   - [ ] Hash `#nonexistent-slug` on mount → clears silently, "Top Talent" stays active
   - [ ] Empty AWARDS array (defensive) → page renders chrome + Kudos promo, catalogue area is empty (this is a constructed edge case, not a real path)
3. **Edge Cases**
   - [ ] Rapid menu clicks during smooth-scroll → final click wins; no flicker
   - [ ] `prefers-reduced-motion: reduce` → smooth-scroll replaced with instant jump
   - [ ] Locale switch mid-page → strings refresh, scroll position preserved (next-intl re-renders without unmounting)

### Tooling & Framework

- **Test framework**: Vitest 3.x + React Testing Library 16.x
- **Supporting tools**: `vi.mock` for module mocks; ad-hoc IntersectionObserver mock helper (consider extracting to `lib/test-utils/intersection-observer.ts` if more pages need it)
- **CI integration**: Existing Vitest CI step (`npm run test`); no changes needed

### Coverage Goals

| Area | Target | Priority |
|------|--------|----------|
| Page shell rendering & auth gate | ≥ 90% | High |
| Scroll-spy / menu-rail interactions | ≥ 85% | High |
| Slug whitelist helper | 100% | High |
| KudosPromo (after extraction) | unchanged from current | Medium |

---

## Dependencies & Prerequisites

### Required Before Start

- [x] `constitution.md` reviewed and understood
- [x] `spec.md` reviewed (with 3-point reconciliation list above — to be applied in Phase 1)
- [x] Codebase research completed (Explore agent output captured in this plan)
- [ ] API contracts defined → **N/A** (no API)
- [ ] Database migrations planned → **N/A** (no DB changes)
- [ ] Phase 0 asset inventory (`list_media_nodes` + `get_media_files`) — first step of implementation

### External Dependencies

- None. All dependencies already installed.

---

## Next Steps

After plan approval:

1. **Run `/momorph.reviewplan`** to validate the plan
2. **Run `/momorph.tasks`** to generate `tasks.md` with parallel-ready task IDs
3. **Phase 0** (asset prep) opens the implementation work

---

## Notes

### Why static config beats `/api/awards`

The spec was written before the planner had read the codebase. With awards as a static config:

- **No serialization layer**: the `Award` interface is the same type at compile time and runtime — no Zod schema to maintain
- **No auth concern on read**: there's no endpoint to gate or rate-limit
- **No cache invalidation**: changing copy means a deploy, which is identical to changing English / Vietnamese strings in `i18n/messages/*.json`
- **No RLS to author**: there's no row-level concept; everyone sees the same six awards

The trade-off is admin-editability. The spec already declared "editing award definitions" as Out of Scope, so this trade-off is consistent with the product decision. When that changes (Admin Dashboard work in the future), this file becomes the migration source: copy fields into a `award` table, replace the static import with a Server Component `await fetchAwards()` call.

### Localization keys (proposed)

```
awards.{id}.name                  → existing
awards.{id}.description           → new (long-form judging criteria)
awards.{id}.prizeAmount           → new (formatted prize copy, e.g. "7.000.000 VNĐ")
awards.{id}.additionalNotes       → new (only signatureCreator)
awards.prizeAudience.individual   → new ("Cá nhân" / "Individual")
awards.prizeAudience.team         → new ("Tập thể" / "Team")
awards.prizeAudience.unit         → new ("Đơn vị" / "Unit")
awardsInformation.title           → new ("Sun* Annual Awards 2025")
awardsInformation.subtitle        → new ("Hệ thống giải thưởng SAA 2025")
awardsInformation.menuItems.{id}  → new (short menu label per award)
awardsInformation.skipToContent   → new (a11y skip link label)
```

`prizeAmount` is a localized **string** rather than a derivation from `prizeTiers` because Signature 2025 - Creator displays as two lines ("Cá nhân: 5.000.000 VNĐ" + "Tập thể: 8.000.000 VNĐ") and Vietnamese number grouping (`Intl.NumberFormat('vi-VN')` produces `7.000.000`) is reliable to embed directly. The structured `prizeTiers` field exists for typed access (e.g. summing total purse value, future analytics, future admin tooling).

### Two open questions inherited from spec.md

- `TODO(REDIRECT_OWNER)` — slug-rename redirect ownership (middleware / route config / DB). Not blocking this page since no rename is in flight.
- `TODO(I18N_SCHEMA)` — exact JSON shape (nested vs dotted). The codebase already uses flat dotted keys (`header.nav.awardsInformation`), so this plan adopts the same. Closes the question implicitly.
