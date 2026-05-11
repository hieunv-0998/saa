# Feature Specification: Countdown — Prelaunch Page

**Frame ID**: `8PJQswPZmU`
**Frame Name**: `Countdown - Prelaunch page`
**File Key**: `9ypp4enmFmdK3YAFJLIu6C`
**Created**: 2026-05-11
**Status**: Draft

---

## Overview

A pre-launch "coming soon" page that gates the SAA application before the event starts. The page renders a background image, a Vietnamese caption ("Sự kiện sẽ bắt đầu sau" — supplied by the design), and three two-digit countdown tiles labelled **DAYS**, **HOURS**, **MINUTES** (no seconds tile). The countdown reads a single `eventStart` datetime, updates client-side at minute cadence, and freezes at `00` for every tile once the target time is reached.

The screen is deliberately minimal: the Figma frame contains **no** header, footer, email-capture input, notify-me button, social links, language switcher, or any other interactive control. It is a display-only screen whose only job is to show users how long is left until SAA opens; routing users onward when the launch time arrives is the job of the gate (see [SCREENFLOW.md](../../contexts/SCREENFLOW.md)), not this screen.

**Locale note**: the caption above the tiles is Vietnamese; the three unit labels rendered on the tiles themselves are English (`DAYS`, `HOURS`, `MINUTES`) per the design's own copy. This mixed-locale state is intentional for v1.

Target users: any visitor to the SAA application during the pre-launch window — both unauthenticated visitors hitting the public URL and previously-authenticated users whose session lands while the pre-launch gate is still active.

Business context: the prelaunch page is the **public face of SAA** while the system is dark. The countdown's correctness (in particular: matching the homepage countdown in [i87tDx10uM-homepage-saa](../i87tDx10uM-homepage-saa/)) is the only behavioural requirement that matters to stakeholders, since there is no way for users to interact with the page beyond viewing it.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — See the time remaining until SAA launches (Priority: P1)

A visitor opens the SAA URL during the pre-launch window and immediately sees how many days, hours, and minutes remain before the event starts.

**Why this priority**: This is the entire purpose of the screen. Without it, the pre-launch page conveys no information and the gate becomes a dead-end.

**Independent Test**: Mount the screen with a fixed `eventStart` set to "now + 5d 3h 42m"; assert the three tiles render `05`, `03`, `42`. Advance the clock by 1 minute; assert tiles re-render to `05`, `03`, `41`.

**Acceptance Scenarios**:

1. **Given** the current time is more than 1 day before `eventStart`, **When** the page loads, **Then** the DAYS tile shows the integer count of remaining days as two digits (e.g. `05`), and HOURS / MINUTES show the remainder within their respective ranges.
2. **Given** the page is mounted and the countdown is running, **When** one minute of wall-clock time elapses, **Then** the MINUTES tile decrements by 1 (with rollover into HOURS / DAYS on boundaries), without a page reload.
3. **Given** `eventStart` is less than 24 hours away, **When** the page is loaded, **Then** the DAYS tile shows `00` and HOURS shows the remaining hours (00–23).
4. **Given** any unit's computed value is a single digit (0–9), **When** the page renders it, **Then** the tile displays it left-padded to two digits (e.g. `05`, `09`, `00`).

---

### User Story 2 — Countdown freezes correctly when the event starts (Priority: P1)

A user keeps the prelaunch page open as the countdown reaches zero. The countdown stops decrementing and all tiles show `00`; no negative values are ever rendered.

**Why this priority**: Without a defined zero/negative behaviour, the countdown would either flash gibberish or display impossible values (`-1`, `99` rollovers, etc.) right at the moment the largest audience is watching — i.e. event launch.

**Independent Test**: Mount the screen with `eventStart` set to "now + 90s". On first paint, tiles read `00 / 00 / 01`. Wait until 30s past `eventStart` (i.e. 120s after mount) and assert all three tiles read `00` and stay at `00`; assert no negative or out-of-range value ever appeared during the transition through zero.

**Acceptance Scenarios**:

1. **Given** the current time has reached or passed `eventStart`, **When** the countdown evaluates, **Then** DAYS, HOURS, and MINUTES all display `00`.
2. **Given** the countdown has reached zero, **When** time continues to elapse, **Then** the displayed values do not go negative — they remain `00`.
3. **Given** `eventStart` is in the past at the time of initial page load, **When** the page mounts, **Then** all three tiles render `00` on first paint (no flash of correct-looking-but-wrong values).

---

### User Story 3 — Invalid or out-of-range unit values render safely (Priority: P2)

If, due to a clock skew, a malformed `eventStart`, or a transient calculation glitch, a unit value falls outside its valid range, the UI never exposes the bad value to the user.

**Why this priority**: Defensive — addresses the explicit test cases shipped with the design (HOURS = -1 → `00`; HOURS = 25 → `00`; MINUTES = -1 → `00`; MINUTES = 60 → `00`). Important for trust but not a blocker for the happy path.

**Independent Test**: Inject mocked computed values (-1, 0, 12, 23, 25) for HOURS and (-1, 0, 30, 59, 60) for MINUTES. Assert the rendered tile content for each input matches the table in FR-005.

**Acceptance Scenarios**:

1. **Given** HOURS resolves to a value outside `00..23`, **When** the tile renders, **Then** it shows `00`.
2. **Given** MINUTES resolves to a value outside `00..59`, **When** the tile renders, **Then** it shows `00`.
3. **Given** DAYS resolves to a value below 1 (e.g. fractional days, negative, NaN), **When** the tile renders, **Then** it shows `00`.

---

### User Story 4 — Visitors arriving without a session are handled by the gate (Priority: P2)

A user visits the SAA application during the pre-launch window. Whether they have a valid session or no session, the prelaunch screen renders the same way and shows the same countdown — authentication state is irrelevant to what is displayed.

**Why this priority**: The prelaunch page is the visible part of a routing gate. The gate logic itself (whether to redirect, whether to require auth) is handled at the middleware / route layer (see [SCREENFLOW.md](../../contexts/SCREENFLOW.md)), but the screen MUST behave identically regardless of who is viewing it.

**Independent Test**: Render the page with (a) no Supabase session, (b) a valid Supabase session, (c) an expired session. Assert in all three cases the same DOM is rendered with the same countdown values. Session-related redirect behaviour is verified in the gate's tests, not here.

**Acceptance Scenarios** *(screen-level only; gate-side redirect behaviour is covered by FR-010 and lives in the gate's own test suite)*:

1. **Given** an unauthenticated visitor lands on the prelaunch URL while the pre-launch gate is active, **When** the page renders, **Then** the same countdown UI is shown as for any other visitor.
2. **Given** a user with an expired session lands on the prelaunch URL while the pre-launch gate is active, **When** the page renders, **Then** the same countdown UI is shown (the screen itself does not perform a session check or redirect).
3. **Given** the user's session state changes during a single mount (e.g. session expires in another tab), **When** the prelaunch page next re-renders, **Then** the rendered DOM and countdown values do not change as a result of the auth-state change.

---

### Edge Cases

- `eventStart` is missing or malformed in the data source → render all tiles as `--` placeholders (matching the Homepage countdown's existing fallback at `countdown.fallback`) and log a server-side warning; do not show a broken UI or error state to users.
- Browser tab is left open for hours/days → tick handler MUST continue to update at minute cadence without leaking timers across remounts.
- User's device clock is wrong → no special handling required; the displayed value reflects the device's notion of "now". (Server-time correction is a future enhancement — see Out of Scope.)
- User opens the page in a tab they leave backgrounded → on `visibilitychange` back to visible, the countdown MUST resync to the correct value immediately (browsers throttle background timers).
- DST transitions between "now" and `eventStart` → the underlying delta MUST be computed in UTC / via absolute timestamps; the human-readable DAYS / HOURS / MINUTES breakdown MUST NOT shift by ±1 hour at a DST boundary.
- DAYS exceeds 99 (unlikely but possible if launch is delayed for months) → behaviour undefined; the design only specifies two digits per tile. See OQ-1 in [Open Questions](#open-questions).

---

## Screen Composition & Navigation *(from Figma)*

### Screen Components

| Component | Node ID | Type | Description | Interactions |
|-----------|---------|------|-------------|--------------|
| Background image | `2268:35129` | Rectangle (image fill) | Brand background image. Decorative only — must expose `alt=""` to assistive tech. | None |
| Cover overlay | `2268:35130` | Rectangle | Overlay sitting between the background image and the foreground content; its purpose is to keep the caption and tiles readable against the image. Display-only. | None |
| Foreground container ("Bìa") | `2268:35131` | Frame | Layout container holding the caption and the countdown row. Structural only. | None |
| Caption (TEXT) | inside `2268:35131` / `Frame 487` | Text | Vietnamese caption "Sự kiện sẽ bắt đầu sau". Static, non-interactive. Final string supplied by the design at implementation time. | None |
| DAYS tile | `2268:35139` | Frame | Two-digit numeric display + label `DAYS` (English, uppercase). | None. Auto-updates from `eventStart`. |
| HOURS tile | `2268:35144` | Frame | Two-digit numeric display + label `HOURS` (English, uppercase). Display range: `00`–`23`. | None. Auto-updates from `eventStart`. |
| MINUTES tile | `2268:35149` | Frame | Two-digit numeric display + label `MINUTES` (English, uppercase). Display range: `00`–`59`. | None. Auto-updates from `eventStart`. |

> `list_design_items(8PJQswPZmU)` returns **only** the three tiles. The background image, cover, and "Bìa" container come from `get_overview` and are structural / decorative. **There are NO buttons, links, inputs, dropdowns, or other interactive controls on this screen.**

### Navigation Flow

- **From**: Any public route while the pre-launch gate is active — login route, homepage route, awards routes, deep links, etc. The gate (middleware) redirects all routes to the prelaunch URL while `PRELAUNCH_MODE` is on.
- **To**: Nothing — there is no user-driven navigation from this screen. Once the gate is flipped off (event has started OR ops disables `PRELAUNCH_MODE`), subsequent loads are redirected away from this URL by the same gate.
- **Triggers**: None inside this screen. All transitions in/out are gate-driven.

See [SCREENFLOW.md](../../contexts/SCREENFLOW.md) for the full transition map.

### Behavioural & Accessibility Requirements *(non-visual)*

- Tile content (two digits + label) MUST NOT wrap, truncate, or overflow at any supported viewport size — keep the three tiles on a single row across mobile / tablet / desktop, per constitution principle V.
- No horizontal scroll at any supported viewport size.
- The countdown MUST be exposed to assistive tech as a polite live region (e.g. `aria-live="polite"` on a visually-hidden text node) announcing remaining time as plain language — e.g. "5 days, 3 hours, 42 minutes until SAA launches". The live region MUST update at most once per minute; it MUST NOT announce on every internal tick if the rendered value did not change.
- The decorative background image MUST be exposed as `alt=""` (or equivalent ARIA hidden) so it is not announced.
- Keyboard nav: nothing to focus on this screen — there are no interactive controls, so no focus order or trap is required. The page MUST NOT call `.focus()` on any element on mount.

> Colors, typography, the LED digit treatment, exact spacing, the cover opacity, breakpoint-specific layout values, and any other visual specifics are owned by the implementation step (fetched via `query_section` against the node IDs above). They are intentionally not specified here.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render three countdown tiles in this order: **DAYS**, **HOURS**, **MINUTES**. No SECONDS tile.
- **FR-002**: System MUST compute remaining time as the delta between the current time and the configured `eventStart` datetime, broken down into days / hours / minutes using absolute (UTC) arithmetic so DST transitions cannot shift the displayed value.
- **FR-003**: System MUST update the displayed values at minute cadence without a page reload, matching the existing Homepage countdown convention. Internal ticking MAY be more frequent (e.g. to compute remaining time accurately and to handle minute-boundary crossings cleanly), but rendered output MUST change at most once per minute. On tab focus / `visibilitychange` returning to visible, the countdown MUST resync immediately so a backgrounded tab catches up on its next display.
- **FR-004**: System MUST display each unit as exactly two digits, left-padded with `0` for single-digit values (e.g. `09`, `00`).
- **FR-005**: System MUST clamp out-of-range or invalid computed values to `00` per the rules below:

  | Unit | Valid display range | Render `00` when (valid `eventStart`); `--` when |
  |------|---------------------|--------------------------------------------------|
  | DAYS | `00`–`99` *(behaviour for `> 99` is unspecified — see [OQ-1](#open-questions))* | computed < 1 day, negative, NaN; `--` when `eventStart` is missing/malformed (per FR-007) |
  | HOURS | `00`–`23` | computed value outside `0..23`, negative, NaN; `--` when `eventStart` is missing/malformed |
  | MINUTES | `00`–`59` | computed value outside `0..59`, negative, NaN; `--` when `eventStart` is missing/malformed |

- **FR-006**: System MUST, once `eventStart` is reached or passed, freeze the display at `DAYS=00, HOURS=00, MINUTES=00` and stop further decrement updates (no negative values).
- **FR-007**: System MUST treat a missing or malformed `eventStart` as the same `--` placeholder used by the Homepage countdown component (consistency requirement; `<Countdown>` renders `--` per `countdown.fallback` when `targetMs` is `null`). It SHOULD log a server-side warning when reading malformed config. The UI MUST NOT show a broken or empty state — `--` is a deliberate placeholder, not a broken state.
- **FR-008**: The screen MUST be display-only — there MUST be no interactive controls (no buttons, no inputs, no links) inside the prelaunch content area. The presence of any future interactive control requires a spec amendment.
- **FR-009**: The screen MUST render the same DOM regardless of authentication state. The screen MUST NOT perform its own auth check or redirect (that is the gate's job — out of scope for this screen).
- **FR-010**: Routing-level access behaviour (which routes redirect *to* this page, when the gate flips off, what happens to deep links once launched) is owned by the pre-launch gate. This screen MUST NOT duplicate that logic. See [SCREENFLOW.md](../../contexts/SCREENFLOW.md) for the gate's transitions.

### Technical Requirements

- **TR-001 (Performance)**: First Contentful Paint < 1.5s on a mid-tier mobile device over 4G. Cumulative Layout Shift < 0.1 — the background image and the tile container MUST reserve dimensions before image load.
- **TR-002 (Security)**: `eventStart` is a non-sensitive, read-only configuration value. It MUST be safe to expose to the client bundle (it is the launch date — public by definition). No authenticated endpoints are needed to render this page.
- **TR-003 (Architecture)**: Per constitution principle II, the page itself SHOULD be a Server Component that reads `eventStart` from server-side config and passes it as a prop into a small `'use client'` countdown component (the only reason for client-side code is the ticker). The countdown component MUST clean up its interval on unmount.
- **TR-004 (Reliability)**: The countdown timer MUST NOT leak intervals across hot reloads / route changes. Use a single `useEffect` with a cleanup function. The countdown MUST resync on `visibilitychange` returning to visible (per FR-003); pausing the timer while the document is hidden is an optional optimisation — required behaviour is correct value on return-to-visible, not the underlying mechanism.
- **TR-005 (Source consistency)**: `eventStart` MUST come from the same source of truth as the homepage countdown in [i87tDx10uM-homepage-saa](../i87tDx10uM-homepage-saa/). Two divergent countdowns showing different times is a P1 bug.

### Key Entities

- **EventConfig**: Project-wide event configuration. Used by this screen for `eventStart` only.
  - `eventStart` *(ISO-8601 datetime in UTC, required, read-only at runtime)* — the moment SAA opens. The single value driving the countdown.
  - `prelaunchMode` *(boolean, optional, owned by the gate not this screen)* — toggles whether the gate is active. Listed here only for cross-reference; this screen does not read it.

---

## State Management

### Local component state

- `eventStart` — passed as a prop from the Server Component wrapper (the page) to the client countdown island. Immutable for the lifetime of the mount.
- `now` (or equivalent derived "remaining" state) — updated by the client interval on a minute cadence. The derived `{ days, hours, minutes }` triple is computed from `eventStart` and `now`, then clamped per FR-005.
- `frozen` — once `now >= eventStart`, the interval MUST stop scheduling further updates (the tiles are already at `00 / 00 / 00`) so the component does no further work for the rest of the session.

### Global / shared state

- **None.** This screen does not read or write any global store (no auth store, no notifications store, no locale store). The Vietnamese caption is a static string supplied by the design.

### Loading states

- **None visible to the user.** Because `eventStart` is resolved at server-render time and embedded in the initial HTML, there is no skeleton / spinner / suspense fallback to render. If `eventStart` is missing or malformed at server-render time, the page renders the freeze state (`00 / 00 / 00`) per FR-007 — there is no separate error state.

### Error states

- **None visible to the user.** Malformed `eventStart` is treated as the freeze state with a server-side log line (FR-007). The page MUST stay presentable; a broken-state UI on the public-facing pre-launch page is not acceptable.

### Cache / invalidation

- The page MAY be statically rendered or ISR-cached. If cached, the cache key MUST include `eventStart` so a config change invalidates correctly. The minute-cadence countdown is computed entirely client-side from the embedded `eventStart` — server cache lifetime does not affect display accuracy.
- No mutations originate from this screen, so there is no client-side cache to invalidate.

### Cleanup

- The client island MUST clear its interval (or equivalent ticker) on unmount. Per constitution principle II and TR-004, no intervals may leak across hot reloads, route changes, or remounts.

---

## API Dependencies

The screen is purely client-rendered from a single config value. No mutating endpoints.

| Endpoint | Method | Purpose | Status | Triggered by |
|----------|--------|---------|--------|--------------|
| `/api/event/config` *(or equivalent server config read)* | GET | Read `eventStart` for the countdown. Shared with homepage countdown — must return the same value. | Predicted — confirm vs. existing homepage implementation | Server render of the prelaunch page |

> **Predicted, not confirmed.** The homepage spec ([i87tDx10uM-homepage-saa](../i87tDx10uM-homepage-saa/)) is the existing consumer; implementation MUST reuse its config-reading helper rather than introducing a parallel one. If the homepage reads `eventStart` from an env var or a static JSON, use the same mechanism here — do not add a new API surface just for this screen.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The DAYS / HOURS / MINUTES values shown on the prelaunch page match the homepage countdown ([i87tDx10uM-homepage-saa](../i87tDx10uM-homepage-saa/)) to within 1 minute at any sampled time during pre-launch.
- **SC-002**: 100% of the *screen-applicable* test cases sourced from `get_frame_test_cases(8PJQswPZmU)` pass — i.e. the User Interface (GUI) and Normal_Others (FUNCTION) cases covering boundary values for DAYS < 1, HOURS ∈ {-1, 0, 23, 25}, MINUTES ∈ {-1, 0, 59, 60}, leading-zero padding, two-digit display, auto-update, and timer-reaches-zero. The missing/malformed `eventStart` case renders `--` (not `00 / 00 / 00`) per FR-007. The four Access control and security test cases (`68d82c58`, `e6a59553`, `1c266552`, `17aa9e0d`) test the **gate**, not this screen, and are tracked against the gate's spec — they are explicitly out of scope for SC-002.
- **SC-003**: First Contentful Paint < 1.5s and Cumulative Layout Shift < 0.1 on a throttled mid-tier mobile device (per TR-001).
- **SC-004**: No JavaScript console errors are emitted during a 10-minute live observation of the page (no leaked intervals, no React state-update-on-unmounted-component warnings, no missing-key warnings, no malformed-date errors).
- **SC-005**: Screen reader exposes a meaningful "X days, Y hours, Z minutes until SAA launches" announcement (verified manually with VoiceOver or NVDA).

---

## Out of Scope

- **Seconds tile**. The design intentionally omits a SECONDS unit. Do not add one.
- **Email capture / notify-me / subscribe form**. None exists in the design. Adding one requires a new spec.
- **Social links, language switcher, header, footer, navigation menu**. None exists in the design.
- **The pre-launch gate / redirect logic itself**. Owned by middleware. This spec documents only the rendered screen. See [SCREENFLOW.md](../../contexts/SCREENFLOW.md).
- **Server-time synchronisation / device-clock correction**. The displayed value reflects the device's notion of "now". A future enhancement may resync against a server timestamp.
- **Animations on tile-value change** (digit flip, fade, etc.). The Figma frame does not specify any. May be added as a future enhancement.
- **DAYS values greater than 99** *(for v1)*. The tile is two digits. v1 assumes the planned go-live is within 99 days; if that assumption holds, no work is required here. If launch is more than 99 days out at implementation time, [OQ-1](#open-questions) must be resolved first — it may add scope to this spec.
- **Localisation of the caption text and unit labels** (currently appear in mixed Vietnamese/English in the design). Treat the strings as design-supplied for v1; i18n is a future enhancement unless explicitly required.

---

## Dependencies

- [x] Constitution document exists (`.momorph/constitution.md`)
- [ ] API specifications available (`.momorph/API.yml`) — *not strictly required; this screen has no new endpoints. Reuse homepage's `eventStart` reader.*
- [ ] Database design completed (`.momorph/database.sql`) — *not required; `eventStart` is config, not a DB entity.*
- [x] Screen flow documented (`.momorph/contexts/SCREENFLOW.md`) — updated with prelaunch entry/exits in the same task that produced this spec.
- [x] Per-screen flow file (`.momorph/specs/8PJQswPZmU-countdown-prelaunch/screen.md`)
- [ ] Existing homepage countdown helper located and reused — implementation prerequisite, owned by `momorph.plan` / `momorph.implement`.

---

## Open Questions

These are flagged for the planner. None block authoring of `plan.md`, but several block final implementation choices.

- **OQ-1 (DAYS > 99 rendering)**: The DAYS tile is two digits per the design. Spec defers behaviour when `eventStart` is more than 99 days away. Resolution path: confirm the planned go-live date when this spec is consumed; if the gap to launch is ≤ 99 days the question is moot, otherwise decide (a) widen the tile to 3+ digits, (b) clamp the rendered value at `99`, or (c) freeze the page at `99` until the count crosses into the 99-day window. *Owner: product/design.*
- **OQ-2 (Pre-launch gate mechanism)** — *out of scope for this screen, surfaced for planner awareness*: the gate that funnels traffic to this page may be implemented as (a) an env flag (`PRELAUNCH_MODE`), (b) a `/event/config` runtime flag, or (c) a pure `now >= eventStart` middleware check. Choice does not affect this screen's behaviour but affects the surrounding routing layer. *Owner: ops/backend.* See [screen.md](./screen.md).
- **OQ-3 (Pre-launch route)** — **RESOLVED to `/coming-soon`** (2026-05-11, per plan.md). The page is implemented at `/coming-soon` for this PR. If product later wants prelaunch at `/`, the gate's redirect logic (OQ-2) is the right place to handle that swap, not this page. See [screen.md](./screen.md).

OQ-1 is the only one whose resolution can change the contents of this spec. OQ-2 remains genuinely open; OQ-3 is resolved.

---

## Notes

- The frame's design item list (`list_design_items` on `8PJQswPZmU`) contains **only** the three tiles. There are zero `BUTTON`, `INPUT`, or navigation items. Any future request to "add a notify-me button" or similar MUST start with a design update in Figma + a spec amendment — implementers must not invent controls.
- Test-case ID `e6a59553-...` from `get_frame_test_cases` notes that access for unauthenticated users is "as per application configuration" — i.e. the gate decides. Encode this as: the **screen** does not gate; the **gate** does. Verified by US4.
- Test-case IDs `33fe648b-...`, `1bd69f78-...`, `8dc4bba6-...` enumerate the two-digit padding behaviour per unit; these map directly to FR-004 + FR-005.
- Test-case ID `50fc4021-...` covers timer-reaches-zero; this maps to FR-006 / US2.
- Constitution compliance:
  - Principle I (clean code): countdown component is one file < 300 lines, kebab-case filename, PascalCase component name.
  - Principle II (Next.js + Supabase): page = Server Component; ticker = client island with cleanup. No client-side fetch needed.
  - Principle III (TDD): the existing MoMorph test cases are the test contract — write them as Vitest/React Testing Library tests first.
  - Principle IV (OWASP): nothing to secure on this screen (no inputs, no sensitive data).
  - Principle V (responsive): mobile-first layout; tiles must remain on one row and legible at the smallest supported viewport.
