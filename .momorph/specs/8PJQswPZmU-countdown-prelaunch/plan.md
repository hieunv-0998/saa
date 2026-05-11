# Implementation Plan: Countdown — Prelaunch Page

**Frame**: `8PJQswPZmU-countdown-prelaunch`
**Date**: 2026-05-11
**Spec**: [.momorph/specs/8PJQswPZmU-countdown-prelaunch/spec.md](spec.md)

---

## Summary

Build a public pre-launch teaser page at `/coming-soon` that renders a full-bleed background image, a Vietnamese caption ("Sự kiện sẽ bắt đầu sau"), and three countdown tiles ticking toward the gala start. The page is display-only — zero interactive controls.

**Most of the countdown contract from `spec.md` (FR-001, FR-002, FR-004, FR-005, FR-006) is already implemented** in the production [app/_components/countdown.tsx](app/_components/countdown.tsx) component that powers the Homepage hero countdown. The component takes a `targetMs: number | null` prop and:

- Renders three tiles in `DAYS / HOURS / MINUTES` order via next-intl keys `countdown.{days,hours,minutes}` (no seconds)
- Computes `{ days, hours, minutes, expired }` from `targetMs` via `partsFromMs()` at [countdown.tsx:43–51](app/_components/countdown.tsx#L43-L51)
- Ticks at **minute cadence** (60000ms) via `useSyncExternalStore` and a `setInterval`-backed `subscribe()`
- Two-digit zero-pads via `.padStart(2, '0')` ([countdown.tsx:53–55](app/_components/countdown.tsx#L53-L55))
- Freezes at `{ 0, 0, 0, expired: true }` once `diff <= 0` ([countdown.tsx:46](app/_components/countdown.tsx#L46))
- Renders `--` placeholders from `countdown.fallback` when `targetMs` is `null` (SSR snapshot + malformed-config path)

The Hero component, not the Countdown, reads [getEventConfig()](lib/content/event.ts) and passes `config.startsAt?.getTime() ?? null` to the Countdown — the same single source-of-truth `spec.md` TR-005 demands. The Prelaunch page will do the same.

**Two gaps need filling before reuse**:

1. **FR-003 visibility resync** — the existing `subscribe()` uses only `setInterval`, which is browser-throttled when the tab is hidden. FR-003 requires immediate resync on `visibilitychange` returning to visible. We extend `subscribe()` to also re-fire its callback on that event. This benefits Homepage too.
2. **Subtitle override** — the Countdown hardcodes a `tHero('comingSoon')` subtitle ABOVE the tiles ([countdown.tsx:76–80](app/_components/countdown.tsx#L76-L80)). The Prelaunch page needs a Vietnamese caption ("Sự kiện sẽ bắt đầu sau") in roughly the same slot. Rather than render two stacked captions, we add a `subtitle?: ReactNode` prop that **overrides** the default "Coming soon". The Homepage keeps the default; Prelaunch passes its own.

The new work is therefore a thin shell + two small enhancements to a shared component: a Server Component page, two new i18n key pairs (caption + live-region template), a background image asset, a route entry, a middleware public-path entry, and tests. We **extract** `<Countdown>` from `app/_components/` to `components/countdown/` so the Prelaunch page and the Homepage hero can both depend on it cleanly — the same extraction pattern the recent Awards page used for `<KudosPromo>` (commit `5503bd8`).

---

## Technical Context

| Aspect | Decision |
|--------|----------|
| Language / Framework | TypeScript 5 strict / Next.js 16 App Router / React 19 |
| Primary Dependencies | next-intl (existing), Tailwind CSS 4 (existing) |
| Database | None — this page has zero data persistence |
| API | None — `eventStart` is a build-time env var (`NEXT_PUBLIC_EVENT_STARTS_AT`) read at server-render via `getEventConfig()` |
| Testing | Vitest 3 + React Testing Library 16, jsdom env, fake timers for the tick |
| State Management | Server Component shell + the existing `<Countdown>` client island (no new state plumbing) |
| Styling | Tailwind utilities only (per constitution §II) |
| i18n | `next-intl` with flat JSON message bundles at `lib/i18n/messages/{en,vi}.json` |
| Routing | Next.js App Router; route registered in `lib/routes.ts` |

---

## Spec ↔ Codebase Reconciliation

Two points where `spec.md` does not match the working codebase. The plan resolves each in **Phase 1** (Foundation) so the docs stop disagreeing with the code:

| Spec said | Codebase reality | Plan decision |
|-----------|------------------|---------------|
| FR-007: "missing or malformed `eventStart` → render `00 / 00 / 00`" | The existing `<Countdown>` renders `--` placeholders when `targetMs` is `null` ([countdown.tsx:81–93](app/_components/countdown.tsx#L81-L93)). Tests at [countdown.test.tsx](app/_components/countdown.test.tsx) lock this behaviour. | **Keep the existing `--` placeholder for consistency with the Homepage countdown.** Update `spec.md` FR-007 to read: *"…MUST treat a missing or malformed `eventStart` as the same `--` placeholder used by the Homepage countdown component (consistency requirement), and SHOULD log a server-side warning."* The intent ("MUST NOT show a broken or empty state") is preserved — `--` is a deliberate placeholder, not a broken UI. Re-render SC-002's enumeration so the `00 / 00 / 00` requirement does not contradict the rest of the spec. |
| OQ-3: route undecided (`/` vs `/coming-soon`) | No prelaunch route exists; `/` is already owned by `app/page.tsx` (Homepage) | **Choose `/coming-soon` as the concrete route for this PR.** This unblocks the page work without requiring the gate to take `/` away from Homepage. Resolving OQ-3 to `/coming-soon` does not foreclose future option (a) "replace `/`"; the gate could still redirect `/` → `/coming-soon` when `PRELAUNCH_MODE` is on, or someone could later refactor the page to render directly at `/`. Update `spec.md` Open Questions to mark OQ-3 resolved to `/coming-soon` (with the deferral note above), and update SCREENFLOW.md table accordingly. |

OQ-1 (DAYS > 99) and OQ-2 (gate mechanism) remain genuinely open — see Risks.

Apply both reconciliations in a single Phase 1 commit so reviewers see them atomically alongside the matching code changes.

---

## Constitution Compliance Check

*GATE: Must pass before implementation can begin*

- [x] Follows project coding conventions (PascalCase components, kebab-case files, 2-space indent, single quotes)
- [x] Uses approved libraries (Next.js App Router, Tailwind 4, next-intl, Vitest)
- [x] Adheres to folder structure (`app/coming-soon/`, `components/countdown/`, `lib/routes.ts`, `lib/i18n/messages/`)
- [x] Meets security requirements — no inputs, no auth surface, no user-controllable data on this screen (per `spec.md` TR-002); the env var `NEXT_PUBLIC_EVENT_STARTS_AT` is intentionally public
- [x] Follows testing standards (Vitest unit/integration; **TDD ordering Red→Green→Refactor per §III enforced phase-by-phase below**; existing Countdown tests already cover FR-001..FR-006 — new tests cover only the new page shell)

**Violations / exceptions**: None.

**No new dependencies.** No new env vars. No new tables or migrations. No new API routes. The constitution's §II "Server Components default" pattern is honoured: `app/coming-soon/page.tsx` is async, reads config server-side, and embeds the existing client `<Countdown>` island.

---

## Architecture Decisions

### Frontend Approach

- **Page shell**: Server Component (`app/coming-soon/page.tsx`) — async. Calls `getEventConfig()` server-side, computes `const targetMs = config.startsAt?.getTime() ?? null`, and renders three elements: background image, the Vietnamese caption (passed into `<Countdown>` via the `subtitle` prop — see below), and `<Countdown targetMs={targetMs} subtitle={...} liveRegion />`. No header, no footer, no navigation chrome — this is a deliberately bare layout (see `spec.md` FR-008).
- **No new route group**: Place the page under `app/coming-soon/`, not under `app/(authenticated)/`. The page is public; per `spec.md` FR-009 it MUST render identically regardless of auth state, and per FR-010 it does not perform auth checks. The route group `(public)` is not yet a convention in this codebase — don't introduce one for a single route.
- **Countdown extraction**: Move [app/_components/countdown.tsx](app/_components/countdown.tsx) and [app/_components/countdown.test.tsx](app/_components/countdown.test.tsx) → `components/countdown/countdown.tsx` and `components/countdown/countdown.test.tsx`. No behavioural change in the move itself. Update the single existing import at [app/_components/hero.tsx](app/_components/hero.tsx). This mirrors the `KudosPromo` extraction shipped for the Awards page (commit `5503bd8`) and prepares for any future reuse of the countdown.
- **`visibilitychange` resync enhancement** (required by `spec.md` FR-003): Extend the `subscribe()` function in `<Countdown>` to also listen for `document.visibilitychange` and call its callback when the document returns to visible. With `useSyncExternalStore`, re-firing the callback triggers a fresh `getClientSnapshot()` read of `Date.now()`, which produces an immediate UI resync. The setInterval continues to fire at minute cadence as before. Clean up the listener in the unsubscribe path. **This change benefits the Homepage hero too** — it currently has the same throttling weakness; the spec just happens to be the one to surface it.
- **`subtitle` prop on `<Countdown>`**: The current subtitle is rendered as a styled `<p>` at [countdown.tsx:76–80](app/_components/countdown.tsx#L76-L80). Replace it with `subtitle?: ReactNode` prop semantics where the prop **replaces the entire `<p>` element**, not just its text content — otherwise passing `subtitle={<p>…</p>}` would produce nested `<p>` (invalid HTML) and unintentionally inherit the default styling.
  - `subtitle === undefined` (default) → render the existing default `<p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">{tHero('comingSoon')}</p>` (unchanged Homepage behaviour, preserves styling).
  - `subtitle` is a `ReactNode` (any non-null) → render that node directly with **no surrounding `<p>`**; the caller is responsible for any wrapper element and styling.
  - `subtitle === null` → render nothing in the subtitle slot.
  - The existing `showSubtitle` gate (hide once expired) still applies on top of all three modes.

  This keeps the Homepage call site unchanged and lets the Prelaunch page pass `subtitle={<p className="...">{t('prelaunchCaption')}</p>}` where `t = useTranslations('countdown')` — visual classes per `query_section` at implementation time.
- **Caption i18n key**: Add `countdown.prelaunchCaption` — vi: `"Sự kiện sẽ bắt đầu sau"`, en: `"The event starts in"`. Both bundles MUST be edited in the same commit per the project's existing parity convention. The key lives in the `countdown` namespace because the Prelaunch page resolves it via `useTranslations('countdown')` and passes the result through the new `subtitle` prop.
- **Accessibility live region**: `spec.md` requires a polite `aria-live` region announcing remaining time as plain language ("5 days, 3 hours, 42 minutes until SAA launches"). The existing `<Countdown>` does NOT yet do this. **Add a visually-hidden `<span aria-live="polite">` sibling inside `<Countdown>`** that announces a localized ICU template — gated behind a new optional prop `liveRegion?: boolean` (default `false`, opt-in by the Prelaunch page) so the Homepage hero behaviour is unchanged. The announcement uses **raw integers**, not the zero-padded display values (i.e. `"5 days"`, not `"05 days"`) — natural-language convention. This requirement maps directly to `spec.md` SC-005.
- **Background image**: A new asset under `public/assets/countdown/images/`. Render via Next.js `<Image>` with `fill` and `priority` so it counts toward LCP (per `spec.md` TR-001 / SC-003) and reserves layout (CLS).
- **Layout**: Tailwind utilities only. Image fills the viewport behind a darker overlay; caption + tiles centered. Specific values (overlay opacity, tile sizing, font treatment, the LED-style digit look) come from `query_section` against the relevant Node IDs at implementation time — they are intentionally not spelled out in `spec.md` and not in this plan either.

### Backend Approach

- **No new API endpoints, no new tables, no migrations.** `eventStart` flows from the existing `NEXT_PUBLIC_EVENT_STARTS_AT` env var through `getEventConfig()` ([lib/content/event.ts](lib/content/event.ts)) — TR-005's source-consistency requirement is met by reusing this helper unchanged.
- **No auth gate added in this PR.** Per `spec.md` FR-010 the routing-level pre-launch gate (PRELAUNCH_MODE flag + traffic funneling) is out of scope and is tracked under OQ-2 as a separate work item. This PR ships only the *screen*; it is reachable directly at `/coming-soon` regardless of the current time relative to `eventStart`. This is acceptable: visiting the page early just shows the countdown; visiting after launch shows `00 / 00 / 00`. Neither is harmful.
- **Middleware**: One line change in [middleware.ts](middleware.ts) to add `/coming-soon` to the public-path matcher set, so an unauthenticated visitor reaching the route is not redirected to `/login`. This is *not* the gate — it is the precondition for the page being reachable at all.

### Integration Points

- **Existing components**: `<Countdown>` (after extraction). No other shared components used — no header, no footer, by design.
- **Existing helpers**: `getEventConfig()` from [lib/content/event.ts](lib/content/event.ts). No changes.
- **Routes**: `ROUTES.comingSoon = '/coming-soon'` — new constant in `lib/routes.ts`. The constant is referenced by the eventual gate (in a separate PR); for this PR it's defined so middleware and tests can refer to it symbolically.
- **Asset directory**: `public/assets/countdown/images/` — new sub-folder per project convention (per-feature subfolders, as documented in research and matching `public/assets/homepage/`).

---

## Project Structure

### Documentation (this feature)

```text
.momorph/specs/8PJQswPZmU-countdown-prelaunch/
├── spec.md      # Feature specification (existing — small reconciliation update in Phase 1)
├── screen.md    # Per-screen flow file (existing, unchanged)
├── plan.md      # This file
└── tasks.md     # Generated next via /momorph.tasks
```

No `research.md` — the codebase findings are captured inline in this plan body (the Countdown reuse fact is the central architectural decision).
No `design-style.md` — visual specs are fetched on-demand via `query_section` at implementation time (per `spec.md` and the constitution).

### New Files

| File | Purpose |
|------|---------|
| `app/coming-soon/page.tsx` | Prelaunch page Server Component shell (background image + caption + `<Countdown>`) |
| `app/coming-soon/page.test.tsx` | Vitest integration test for the page shell — renders countdown with provided env, renders caption, renders bg image with `priority`, handles null eventStart |
| `components/countdown/countdown.tsx` | Moved from `app/_components/countdown.tsx`. Gains three changes: (a) `subscribe()` listens for `visibilitychange` and re-fires its callback on return-to-visible (FR-003); (b) new `subtitle?: ReactNode` prop overrides the hardcoded "Coming soon" subtitle; (c) new `liveRegion?: boolean` prop renders a visually-hidden `aria-live="polite"` announcement using `countdown.liveRegionTemplate` with raw integers (SC-005). |
| `components/countdown/countdown.test.tsx` | Moved from `app/_components/countdown.test.tsx`. Gains new test cases for: the visibilitychange resync, the `subtitle` prop's three modes (default/override/`null`), and the `liveRegion` prop (off by default, on when explicit, text reflects current values via the ICU template). |
| `public/assets/countdown/images/background.png` | Background key visual — sourced from Figma node `2268:35129` via `get_media_files` in Phase 0 |

### Modified Files

| File | Changes |
|------|---------|
| `app/_components/hero.tsx` | Update Countdown import path: `@/app/_components/countdown` → `@/components/countdown/countdown` |
| `middleware.ts` | Add `/coming-soon` to the `PUBLIC_PATHS` set at [middleware.ts:6](middleware.ts#L6). Single-line change: `new Set(['/', '/login', '/auth/callback', '/coming-soon'])`. |
| `middleware.test.ts` | Add a test case: unauthenticated GET to `/coming-soon` does NOT redirect to `/login` (Phase 1 step 7 Red) |
| `lib/routes.ts` | Add `comingSoon: '/coming-soon'` to the `ROUTES` constant |
| `lib/i18n/messages/vi.json` | Add `countdown.prelaunchCaption: "Sự kiện sẽ bắt đầu sau"`. Add ICU-templated aria-live key: `countdown.liveRegionTemplate: "Còn {days} ngày, {hours} giờ, {minutes} phút trước khi sự kiện bắt đầu"`. Placeholders are populated with raw integers, not zero-padded strings. |
| `lib/i18n/messages/en.json` | Add `countdown.prelaunchCaption: "The event starts in"` and `countdown.liveRegionTemplate: "{days} days, {hours} hours, {minutes} minutes until the event starts"`. Same placeholder convention. Both files MUST be updated in the same commit per project i18n parity convention. |
| `.momorph/specs/8PJQswPZmU-countdown-prelaunch/spec.md` | Reconciliation per the table above: FR-007 wording changed to `--` placeholders; OQ-3 marked resolved to `/coming-soon` |
| `.momorph/contexts/SCREENFLOW.md` | Update the Prelaunch row's URL column from "`/` or `/coming-soon` — TBD" to a definite `/coming-soon` |

### Deleted Files

| File | Reason |
|------|--------|
| `app/_components/countdown.tsx` | Moved to `components/countdown/countdown.tsx` |
| `app/_components/countdown.test.tsx` | Moved to `components/countdown/countdown.test.tsx` |

### Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| (none) | — | All required deps already present: `next`, `next-intl`, `tailwindcss`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom` |

---

## Implementation Strategy

### Phase 0: Asset Preparation

1. **Run `list_media_nodes` on `8PJQswPZmU`** — inventory the page's media. Expected: one background image (the brand key visual at node `2268:35129`).
2. **Run `get_media_files`** to download the background image into `public/assets/countdown/images/background.png`.
3. **Optimise**: if the source file is large (the Homepage's `keyvisual-homepage.png` is 4.4 MB and is an existing pain point for LCP), confirm with `ls -lh` and consider running the same compression step the homepage uses (or document a follow-up if no convention exists). For this PR, keep the original quality — Next.js `<Image>` will serve a responsive variant.
4. **Verify naming convention** — `public/assets/{feature}/images/{kind}.png` matches `public/assets/homepage/images/keyvisual-homepage.png`.

**Constitution §III is NON-NEGOTIABLE: Red → Green → Refactor.** Every implementation phase below is split into a *Red* step (write a failing test) and a *Green* step (implement minimum code to pass). A *Refactor* step is implicit when Green lands cleanly.

### Phase 1: Foundation

1. **Reconcile spec ↔ code mismatches** (FR-007 wording, OQ-3 route resolution). Update [spec.md](spec.md) and [SCREENFLOW.md](../../contexts/SCREENFLOW.md) in a single commit so reviewers see the change atomically.
2. **Add `ROUTES.comingSoon`** to [lib/routes.ts](lib/routes.ts). Run the existing Vitest suite — no test changes expected to fail.
3. **Extract `<Countdown>`** to `components/countdown/`:
   - Move `countdown.tsx` and `countdown.test.tsx` together (file rename via `git mv`).
   - Update the single import at [app/_components/hero.tsx](app/_components/hero.tsx).
   - Run Vitest — all existing Homepage countdown tests must pass unchanged. **This is a pure move; any test failure here is a bug in the move, not in the test.**
4. **Add `visibilitychange` resync to `<Countdown>` (TDD)** — required by `spec.md` FR-003:
   - **Red**: extend `components/countdown/countdown.test.tsx` with a case that mounts `<Countdown targetMs={now + 5*60_000} />`, advances fake timers by 4 minutes (without firing the interval — simulating a throttled background tab by NOT calling `vi.advanceTimersByTime` for the interval), dispatches a `document.visibilitychange` event with `Object.defineProperty(document, 'visibilityState', { value: 'visible' })`, and asserts the rendered MINUTES tile updates immediately to reflect the elapsed time. Also assert the cleanup function removes the listener on unmount.
   - **Green**: extend `subscribe()` to attach a `visibilitychange` listener that calls `cb()` when `document.visibilityState === 'visible'`. Remove the listener in the cleanup return. The setInterval continues unchanged. Re-run the existing Countdown tests — none should regress.
5. **Add `subtitle` prop to `<Countdown>` (TDD)**:
   - **Red**: extend `countdown.test.tsx` with four cases:
     (a) `subtitle` omitted → renders the existing default `<p>` with text "Coming soon" — must not regress Homepage (assert single `<p>` element and the existing className).
     (b) `subtitle={<p>Custom</p>}` → renders the passed node **directly**; the DOM contains exactly one `<p>Custom</p>` and NO outer wrapping `<p>` (guards against double-`<p>` nesting).
     (c) `subtitle={null}` → no subtitle element in the DOM at all.
     (d) `subtitle={<p>Custom</p>}` + expired countdown → existing `showSubtitle` gate hides the override too (no `<p>Custom</p>` in DOM once `parts.expired === true`).
   - **Green**: replace the hardcoded subtitle block at [countdown.tsx:76–80](app/_components/countdown.tsx#L76-L80) with prop-driven logic:
     ```tsx
     const subtitleNode = subtitle !== undefined
       ? subtitle
       : <p className="text-2xl/8 font-bold text-[var(--color-text-on-dark)]">{tHero('comingSoon')}</p>;
     // later in JSX:
     {showSubtitle && subtitleNode !== null && subtitleNode}
     ```
     Keep `useTranslations('homepage.hero')` only for the default branch. **No surrounding `<p>` around `subtitleNode`** — the prop owns its wrapper.
6. **Add `liveRegion` prop to `<Countdown>` (TDD)** — fulfills `spec.md` SC-005:
   - **Red**: extend `countdown.test.tsx` with three cases: (a) `liveRegion` omitted/false → no `[aria-live]` element in the DOM (default behaviour, must not regress Homepage), (b) `liveRegion={true}` → a visually-hidden element with `aria-live="polite"` is present, (c) the live element's text content equals `countdown.liveRegionTemplate` populated with the current **raw integer** values (e.g. with 5d 3h 42m remaining: `"Còn 5 ngày, 3 giờ, 42 phút trước khi sự kiện bắt đầu"`). Use the `vi` locale provider in the test wrapper.
   - **Green**: implement the prop and the live region inside the component. Read the template via `t('liveRegionTemplate', { days: parts.days, hours: parts.hours, minutes: parts.minutes })`. Reuse the existing `useSyncExternalStore` snapshot — no new tick mechanism, no new state. Use the project's screen-reader-only utility class (likely `sr-only` per Tailwind preflight) for the visually-hidden styling. When `parts === null` (fallback), suppress the live region (don't announce "-- days").
7. **Middleware public-path entry (TDD)**:
   - **Red**: add a case in [middleware.test.ts](middleware.test.ts) — GET `/coming-soon` with no Supabase session is passed through (200/render), NOT redirected to `/login`. Should fail because the path is not yet whitelisted at [middleware.ts:6](middleware.ts#L6).
   - **Green**: add `/coming-soon` to the `PUBLIC_PATHS` Set. Verify the existing protected-route tests still pass (no regression).
8. **Add i18n keys** in both `vi.json` and `en.json` in a single commit:
   - `countdown.prelaunchCaption` — the Vietnamese caption (vi) and an English fallback (en)
   - `countdown.liveRegionTemplate` — ICU template with `{days}` / `{hours}` / `{minutes}` placeholders (raw integers)

### Phase 2: US1 — See the time remaining until SAA launches (P1)

1. **Page shell (TDD)**:
   - **Red**: write [app/coming-soon/page.test.tsx](app/coming-soon/page.test.tsx) — mocks `getEventConfig()` via `vi.mock('@/lib/content/event')`. Assertions:
     - With `getEventConfig()` returning `{ startsAt: now + 5d 3h 42m, ... }`, the rendered DOM contains `05`, `03`, `42` in the DAYS / HOURS / MINUTES tiles.
     - The Vietnamese caption "Sự kiện sẽ bắt đầu sau" is rendered via the `countdown.prelaunchCaption` i18n key (passed through `<Countdown>`'s `subtitle` prop) — assert through the `vi` locale provider.
     - The default "Coming soon" subtitle is NOT in the DOM (guards against the subtitle conflict — proves the `subtitle` prop override works).
     - The background image is rendered as a Next.js `<Image>` with `priority` (use `screen.getByRole('img')` and inspect via the `next/image` test handling).
     - The visually-hidden live region with `aria-live="polite"` is present (proves `liveRegion={true}` is passed).
     - **No** header, footer, or navigation links are in the DOM (assert absence of `<nav>`, of header brand text, of footer copyright — guards FR-008).
   - **Green**: implement `app/coming-soon/page.tsx`:
     ```tsx
     // app/coming-soon/page.tsx (sketch — exact CSS classes via query_section at impl time)
     import Image from 'next/image';
     import { getTranslations } from 'next-intl/server';
     import { getEventConfig } from '@/lib/content/event';
     import { Countdown } from '@/components/countdown/countdown';

     export default async function ComingSoonPage() {
       const config = getEventConfig();
       const targetMs = config.startsAt?.getTime() ?? null;
       const t = await getTranslations('countdown');
       return (
         <main className="relative ...">
           <Image src="/assets/countdown/images/background.png" alt="" fill priority />
           <div className="relative ..."> {/* foreground container */}
             <Countdown
               targetMs={targetMs}
               subtitle={<p className="...">{t('prelaunchCaption')}</p>}
               liveRegion
             />
           </div>
         </main>
       );
     }
     ```
     Visual specifics (overlay opacity, tile sizing, exact spacing, dark cover treatment) come from `query_section` on Figma nodes `2268:35127` / `2268:35130` / `2268:35131` during the Green step.

### Phase 3: US2 — Countdown freezes correctly when the event starts (P1)

1. **Freeze behaviour is already covered** by existing tests in `components/countdown/countdown.test.tsx` (the move from `app/_components/`). The Prelaunch page does not add behaviour here — it consumes the existing freeze behaviour through `<Countdown>`. **Verify** by adding one assertion to `app/coming-soon/page.test.tsx`:
   - **Red**: assert that mounting the page with `eventStart` set to the past (e.g. now - 1h) renders three tiles all reading `00`.
   - **Green**: should pass on first run via the existing `partsFromMs()` zero-clamp. If it fails, the bug is in the move or in the page's prop wiring — fix the page, not the component.

### Phase 4: US3 — Invalid or out-of-range unit values render safely (P2) + US4 — Gate-agnostic render (P2)

1. **US3 verification (TDD)**:
   - **Red**: in `app/coming-soon/page.test.tsx`, assert that when `getEventConfig()` returns `null` (mocked malformed env), the page renders the `--` placeholders the existing Countdown supplies (per the FR-007 reconciliation in Phase 1). Note: the original `spec.md` text said `00 / 00 / 00`; the reconciled version says `--`. The test asserts `--`.
   - **Green**: should pass automatically — `<Countdown>` already renders `--` when `targetMs` is null. If the assertion fails, the page is mis-mapping config to props.
2. **US4 verification (TDD)**:
   - **Red**: in `app/coming-soon/page.test.tsx`, render the page three times with different `vi.mock('@/lib/supabase/server')` setups: (a) no session, (b) valid session, (c) expired session. Assert the rendered HTML is identical across all three (e.g. snapshot, or assert specific elements exist in all three).
   - **Green**: should pass automatically — the page never reads `supabase.auth.getUser()`. If it fails, an unwanted dependency was introduced. Remove it.
3. **The gate's redirect behaviour is NOT tested here** — per the SC-002 reconciliation, gate-side test cases (e6a59553, etc.) are owned by a future gate-spec test suite.

### Phase 5: Polish

1. **A11y review**:
   - Confirm the `<Image alt="">` is empty for the decorative background image (per `spec.md`).
   - Confirm the live region announces at most once per minute (this falls out of the minute-cadence tick — but verify by inspecting the test that `liveRegion` text updates on tick).
   - Confirm no element has `autoFocus` or calls `.focus()` on mount (per `spec.md` Behavioural & Accessibility Requirements).
   - Add an axe-core assertion in `app/coming-soon/page.test.tsx` if a project helper exists; otherwise file a follow-up.
2. **Performance check**:
   - Local Lighthouse run on `/coming-soon`. Target: FCP < 1.5s, CLS < 0.1, LCP element is the background image (per SC-003 / TR-001).
   - Verify the `<Image priority>` is in fact the LCP candidate.
3. **DAYS > 99 visual check (OQ-1)**:
   - Add a Vitest unit test that mounts `<Countdown targetMs={now + 100 days} />` and asserts the DAYS tile content is `"100"` (current behaviour, three digits). **This is not a fix — it documents that DAYS > 99 displays the raw value, no clamp.** If the visual design breaks at three digits, OQ-1 must be resolved before launch. The test exists so a future regression (e.g. someone adds a clamp without thinking) is caught.
4. **Verify TR-005 source consistency**: write one assertion that the page imports `getEventConfig` from the same module the Homepage uses (`@/lib/content/event`), not a fork. A simple `expect` in `page.test.tsx` or a static-analysis check via a comment + grep in the PR description.

### Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| DAYS > 99 visual overflow (OQ-1) | Low for v1 | Medium | Phase 5 step 3 adds a documentation test. v1 assumes the planned go-live is within 99 days; if launch slips, resolve OQ-1 before the count crosses into 99+ days. Not blocking this PR. |
| Gate (PRELAUNCH_MODE) not implemented in this PR (OQ-2) | Certain (by design) | Low | Page is reachable directly at `/coming-soon`; this is harmless (read-only content). Gate is tracked under OQ-2 as a separate follow-up; this PR's middleware change is only the public-path entry, not the gate. Document explicitly in the PR description. |
| Visibility-resync change breaks Homepage hero behaviour | Low | Medium | Phase 1 step 4 Green re-runs all existing Countdown tests; any regression on Homepage's existing tick semantics blocks the merge. The change is additive — `setInterval` still fires at minute cadence; the listener only *adds* an extra `cb()` call on return-to-visible. |
| Prelaunch tile visual treatment differs from Homepage hero | Medium | Medium | The Figma tiles for Prelaunch (`2268:35139` / `35144` / `35149`) may have different sizing/styling than the Homepage hero tile component. The plan keeps the Homepage Countdown's hardcoded Tailwind classes as the v1 visual treatment. If `query_section` during Phase 2 Green reveals significant divergence, add a `variant?: 'hero' \| 'prelaunch'` prop to `<Countdown>` (mirror the Awards menu-rail variant pattern). Defer to Phase 2 Green step — do not pre-emptively add the prop. |
| `<Countdown>` move breaks the Homepage hero | Low | High | Phase 1 step 3: run the existing tests **immediately after** the move; revert if anything goes red. The move is a single rename + one import update — atomic. |
| Background image file too large → LCP regression | Medium | Medium | Phase 0 step 3 inspects file size; Phase 5 step 2 verifies SC-003 via Lighthouse. If LCP is degraded vs the Homepage baseline, file a follow-up to optimise. |
| New `liveRegion` prop accidentally enabled on Homepage hero | Low | Low | The prop defaults to `false`. Phase 1 step 6 Red case (a) explicitly asserts the default. |
| `subtitle` prop API misused by future caller (e.g. passing a string when a ReactNode is expected) | Low | Low | TypeScript strict mode + the explicit `ReactNode \| undefined \| null` typing catches this at compile time. Test case (c) (`subtitle={null}` hides element) locks behaviour. |
| i18n parity drift between `vi.json` and `en.json` | Low | Low | Both bundles edited in the same commit (Phase 1 step 8). The project has no automated parity check; if drift recurs, file a follow-up similar to the one noted in the Awards plan. |
| TDD ordering slips under deadline pressure | Medium | Medium | Each implementation phase explicitly lists Red before Green. Reviewers should reject PRs where test and implementation land in the same commit — split into two commits so the failing-test commit is visible. |

### Estimated Complexity

- **Frontend**: **Low–Medium**. One new page (a Server Component with three children); one component extraction (Countdown → `components/countdown/`); three small enhancements to the shared Countdown component (`visibilitychange` resync, `subtitle` prop, `liveRegion` prop); two i18n key pairs; one route constant; one middleware entry. The countdown's tick / parts / freeze / pad logic is reused as-is.
- **Backend**: **None**. No API, no DB, no migrations, no schema.
- **Testing**: **Low–Medium**. Existing countdown tests cover FR-001..FR-006 already. New tests cover: `visibilitychange` resync (1 case), `subtitle` prop (4 cases), `liveRegion` prop (3 cases), middleware public-path (1 case), page shell rendering (~6 assertions), past-eventStart freeze, malformed-config fallback, auth-invariance (3 renders), DAYS > 99 non-regression. Roughly two dozen new assertions, all using existing project test patterns.

---

## Integration Testing Strategy

### Test Scope

- [x] **Component / Module interactions**: `<Page>` ↔ `getEventConfig()` ↔ `<Countdown>` (via `targetMs`, `subtitle`, `liveRegion` props) ↔ visually-hidden live region
- [x] **External dependencies**: env var read at server-render via `getEventConfig()` — mocked in tests; `document.visibilityState` driven via `Object.defineProperty` in the visibilitychange test
- [ ] **Data layer**: N/A
- [x] **User workflows**: Mount with valid eventStart → tiles render; mount with past eventStart → tiles read `00`; mount with malformed env → tiles read `--`; backgrounded tab returning to visible → tiles resync immediately

### Test Categories

| Category | Applicable? | Key Scenarios |
|----------|-------------|---------------|
| UI ↔ Logic | Yes | Page reads config, passes `targetMs` to Countdown; live region announces template |
| Service ↔ Service | Partial | Middleware public-path entry verified; auth read is intentionally absent |
| App ↔ External API | No | No external API call |
| App ↔ Data Layer | No | No DB read |
| Cross-platform | Partial | Tile layout legibility at mobile/tablet/desktop — covered by Tailwind responsive classes; verified manually on resize |

### Test Environment

- **Environment type**: Vitest (jsdom) for unit/integration; manual on the dev server for the visual check and the Lighthouse run.
- **Test data strategy**: Mock `getEventConfig()` with various return values (Date in the future, Date in the past, null). Mock `vi.useFakeTimers()` + `vi.setSystemTime()` for tick-cadence assertions, mirroring the existing pattern at [countdown.test.tsx](app/_components/countdown.test.tsx).
- **Isolation approach**: Fresh DOM per `test()` (Vitest default with RTL `cleanup`).

### Mocking Strategy

| Dependency Type | Strategy | Rationale |
|-----------------|----------|-----------|
| `getEventConfig()` | Mock (`vi.mock('@/lib/content/event')`) | The page reads it; tests need to drive `eventStart` values |
| Supabase SSR client | Not mocked here | The page does not read it — US4 test asserts this is true |
| `next/image` | Use Next.js's built-in test handling (it renders a plain `<img>` in jsdom) | Standard pattern |
| `next-intl` | Real, with `NextIntlClientProvider` wrapping the test render and the project's vi/en bundles | Exercises real strings — guards against missing-key regressions on the new caption + live-region keys |
| System time | `vi.useFakeTimers()` + `vi.setSystemTime(REFERENCE_NOW)` | Existing pattern at [countdown.test.tsx:18–25](app/_components/countdown.test.tsx#L18-L25) |

### Test Scenarios Outline

1. **Happy Path**
   - [ ] Visitor opens `/coming-soon` with eventStart 5d 3h 42m in the future → tiles render `05 / 03 / 42`; caption present; background image present
   - [ ] After 60s tick, MINUTES tile decrements
   - [ ] Live region text reflects the current `{days, hours, minutes}` via the localized template
2. **Boundary / Zero**
   - [ ] Mount with past eventStart → all three tiles read `00`
   - [ ] Mount with `eventStart = now + 90s` → at t=0 tiles read `00 / 00 / 01`; at t=60s tiles read `00 / 00 / 00`; assert no negative or out-of-range value ever appeared (mirrors `spec.md` US2 Independent Test)
3. **Malformed config**
   - [ ] Mount with `getEventConfig()` returning `null` → tiles render `--` (reconciled FR-007 behaviour)
4. **Auth invariance (US4)**
   - [ ] Render with three different Supabase session states → identical DOM in all three
5. **Middleware**
   - [ ] Unauthenticated GET to `/coming-soon` returns 200, NOT a redirect to `/login`

### Tooling & Framework

- **Test framework**: Vitest 3.x + React Testing Library 16.x (existing project setup; no changes)
- **Supporting tools**: `vi.useFakeTimers()` for tick assertions; `vi.mock` for `getEventConfig` and (where needed) Supabase server module
- **CI integration**: Existing Vitest CI step (`npm run test`); no changes needed

### Coverage Goals

| Area | Target | Priority |
|------|--------|----------|
| Page shell rendering | ≥ 90% | High |
| `visibilitychange` resync on `<Countdown>` | 100% (single new branch in `subscribe()`) | High |
| `subtitle` prop on `<Countdown>` (default / override / `null` / expired-gated) | 100% (4 cases) | High |
| `liveRegion` prop on `<Countdown>` (off / on / template-population) | 100% (3 cases) | High |
| Middleware public-path entry | 100% (the single new branch) | High |
| Existing `<Countdown>` behaviour | unchanged from current | Medium (verify, do not regress) |

---

## Dependencies & Prerequisites

### Required Before Start

- [x] `constitution.md` reviewed and understood
- [x] `spec.md` reviewed (with 2-point reconciliation list above — applied in Phase 1)
- [x] `screen.md` reviewed
- [x] `SCREENFLOW.md` updated to register the Prelaunch screen (already done in the specify pass)
- [x] Codebase research completed (Explore agent output captured inline above)
- [ ] API contracts defined → **N/A** (no API)
- [ ] Database migrations planned → **N/A** (no DB changes)
- [ ] Phase 0 asset inventory (`list_media_nodes` + `get_media_files`) — first step of implementation

### External Dependencies

- None. All dependencies already installed.

### Environment

- `NEXT_PUBLIC_EVENT_STARTS_AT` MUST be set in the deployed environment for the countdown to render meaningful values. If unset, the page renders `--` placeholders (per the reconciled FR-007) and a server-side warning is logged. This is the same dependency the Homepage hero already has — no new deployment requirement.

---

## Next Steps

After plan approval:

1. **Run `/momorph.reviewplan`** to validate this plan
2. **Run `/momorph.tasks`** to generate `tasks.md` with parallel-ready task IDs
3. **Phase 0** (asset prep) opens the implementation work

---

## Notes

### Why reuse `<Countdown>` instead of writing a new component

Three reasons:

1. **The contract is already met.** The existing component already implements minute-cadence ticks via `useSyncExternalStore`, integer-modulo arithmetic via `partsFromMs()`, zero-clamping via `expired: true`, and two-digit zero-padding. Writing a parallel component would duplicate logic that is already tested.
2. **TR-005 (source consistency) is a hard requirement.** The Prelaunch countdown MUST match the Homepage countdown to within 1 minute. The cheapest way to guarantee that is to share the component, not just the data source.
3. **The Awards page already established the extraction pattern.** Commit `5503bd8` moved `KudosPromo` from `app/_components/` to `components/promotions/` when the Awards page needed to reuse it. This plan applies the same pattern to `<Countdown>`. The codebase is converging, not fanning out.

### Why not implement the pre-launch gate in this PR

`spec.md` FR-010 is explicit: the gate is owned outside this screen. The gate has three open questions of its own (OQ-2 mechanism, OQ-3 route swap, the unanswered "should we auto-redirect at `eventStart` or wait for an ops flip"). Bundling gate work here would expand scope past what `momorph.specify` produced and would block the Prelaunch page on decisions that don't affect its rendering.

The middleware change in this PR is **only** the public-path entry for `/coming-soon` — the minimum needed for the page to be reachable. The traffic-funneling logic (redirect `/`, `/login`, `/awards`, etc. → `/coming-soon` when `PRELAUNCH_MODE` is on) is a separate follow-up.

### Live region as a `<Countdown>` enhancement vs a page-level wrapper

The Prelaunch page needs an aria-live announcement; the Homepage hero does not. Two options:

- **(a)** Add `liveRegion?: boolean` prop to `<Countdown>` and gate the announcement inside the component (the chosen approach).
- **(b)** Have the Prelaunch page render its own live-region wrapper around `<Countdown>` and read the same time externally.

Option (a) wins because the live region must announce the *current* tile values, and only the Countdown component owns those values (they live in the `useSyncExternalStore` snapshot, not in any prop visible to a wrapper). A wrapper would need its own subscription to the same ticker, duplicating the snapshot logic. The prop-based opt-in keeps the live-region logic co-located with the values it announces and keeps the Homepage hero unchanged.

### Inherited from spec.md

- **OQ-1 (DAYS > 99)**: not blocking; documented as a non-regression test in Phase 5.
- **OQ-2 (gate mechanism)**: deferred to a separate work item.
- **OQ-3 (pre-launch route)**: resolved in this plan to `/coming-soon` (see Reconciliation table).
