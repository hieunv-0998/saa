# Feature Specification: Hệ thống giải (Awards Information)

**Frame ID**: `zFYDgyj_pD` (node `313:8436`)
**Frame Name**: `Hệ thống giải`
**File Key**: `9ypp4enmFmdK3YAFJLIu6C`
**Created**: 2026-05-11
**Status**: Draft

---

## Overview

The Awards Information page is the canonical reference describing the **six award categories** of Sun* Annual Awards 2025 (SAA 2025). It is the landing target for every "Awards Information" entry across the application: the Homepage header/footer navigation, the Homepage hero CTA "ABOUT AWARDS", and each individual award card / "Chi tiết" tap on the Homepage.

The page is auth-gated — unauthenticated visitors are redirected to `/login`. Logged-in Sunners see:

1. A **hero title block** ("Sun* Annual Awards 2025" / "Hệ thống giải thưởng SAA 2025") on top of the Root Further key visual.
2. A **two-column award catalogue** with a left-rail sticky menu of six items and a long-scroll list of six award info blocks. Each award block shows the medal artwork, a Vietnamese description of judging criteria, the number of prizes available (`Số lượng giải thưởng`) and the prize amount (`Giá trị giải thưởng`).
3. A **Sun* Kudos promo block** identical to the one on the Homepage, with a "Chi tiết" CTA into the Sun* Kudos page.
4. The **shared header and footer** organisms.

The page is read-only (no forms, no user input besides navigation), so the primary product concerns are: correct content, accurate prize/quantity values, accessible navigation between the six awards, hash-anchor support so Homepage card clicks land on the right section, and a polished active-section indicator on scroll.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View all six SAA 2025 award categories on one page (Priority: P1)

As a Sunner I want to read the official description of each of the six SAA 2025 awards — what the award honours, how many prizes exist, and the prize value — on a single dedicated page so that I can decide which categories I want to compete for or nominate someone for.

**Why this priority**: This is the page's reason for existing. Without it, the Awards Information links scattered across the rest of the product (Homepage header, footer, hero CTA, every award card) have no destination, and Sunners have no canonical place to learn the awards.

**Independent Test**: Sign in to the app, navigate to `/awards` (or click the Homepage header link "Awards Information"). Verify the page renders with all six award info blocks in catalogue order — Top Talent, Top Project, Top Project Leader, Best Manager, Signature 2025 - Creator, MVP — and each block shows the correct title, description, prize count, and prize value.

**Acceptance Scenarios**:

1. **Given** a signed-in Sunner on the Homepage, **When** they click the header link "Awards Information", **Then** the browser navigates to `/awards` and the Awards Information page renders with the hero title, left-rail menu, all six award info blocks, and the Sun* Kudos promo block visible after scroll.
2. **Given** a signed-in Sunner on the Awards Information page, **When** they read each of the six info blocks, **Then** the page shows the values documented in the design (Top Talent → 10 đơn vị / 7.000.000 VNĐ; Top Project → 02 tập thể / 15.000.000 VNĐ; Top Project Leader → 03 cá nhân / 7.000.000 VNĐ; Best Manager → 01 cá nhân / 10.000.000 VNĐ; Signature 2025 - Creator → 01 / 5.000.000 VNĐ cá nhân + 8.000.000 VNĐ tập thể; MVP → 01 / 15.000.000 VNĐ).
3. **Given** a Sunner clicks a specific award card on Homepage (e.g. "Top Project Leader"), **When** the browser opens `/awards#top-project-leader`, **Then** the page mounts, scrolls smoothly to the Top Project Leader section, and the "Top Project Leader" menu item is marked active.

---

### User Story 2 - Jump between award categories using the left-rail menu (Priority: P1)

As a Sunner I want a persistent left-side menu listing all six awards so I can jump directly to any award's detail without scrolling through unrelated sections.

**Why this priority**: The catalogue is long — six full-width info blocks stacked vertically. Without quick navigation the page is unusable on its own — and any link that targets a specific award from elsewhere in the product would have nowhere to land.

**Independent Test**: From the top of the page, click each of the six menu items in any order. Each click smoothly scrolls the right column to the matching section, replaces the URL hash with the matching slug, and updates the active menu item.

**Acceptance Scenarios**:

1. **Given** the user is on `/awards`, **When** they click "MVP" in the left rail, **Then** the page scrolls smoothly to the MVP info block, the URL hash updates to `#mvp`, the "MVP" item enters its active state (component variant `186:1501`), and the previously active item ("Top Talent") returns to its default state (component variant `186:1433`).
2. **Given** the user is mid-scroll viewing the Best Manager block, **When** the Best Manager block crosses the 30% viewport threshold, **Then** the left-rail active state moves to "Best Manager" without any user click and without re-triggering a smooth-scroll.
3. **Given** the user hovers over a menu item that is not currently active, **When** the pointer is over it, **Then** the item shows a highlight state (per `list_design_items` hover spec on each `C.N` node).
4. **Given** a section ID in the URL hash that doesn't match any of the six known slugs, **When** the page mounts, **Then** no JavaScript error occurs, the hash is cleared silently, the page lands at the top of the catalogue, and "Top Talent" is the active item (test case ID-13).

---

### User Story 3 - Discover Sun* Kudos from the awards page (Priority: P2)

As a Sunner reading award info I want to learn about the related Sun* Kudos recognition programme without leaving and coming back, so I can take action on appreciation immediately.

**Why this priority**: The Sun* Kudos promo is reused from the Homepage and is part of the same product narrative. It's not the page's primary purpose, but it's the only outbound CTA on the page besides global navigation, so it must work.

**Independent Test**: Scroll to the bottom of the awards catalogue. Verify the Sun* Kudos promo block renders the wordmark "KUDOS", the "Phong trào ghi nhận" label, the description, and the "Chi tiết" button. Click the button; verify navigation to the Sun* Kudos page.

**Acceptance Scenarios**:

1. **Given** a Sunner on `/awards`, **When** they scroll to the bottom of the award catalogue, **Then** the Sun* Kudos promo block is visible with the KUDOS wordmark, the "Phong trào ghi nhận" label, the description copy, and the "Chi tiết" CTA.
2. **Given** the Sun* Kudos promo block is visible, **When** the user clicks "Chi tiết", **Then** the browser navigates to the Sun* Kudos screen (currently TBD; eventual route).
3. **Given** the Sun* Kudos navigation target is unavailable (404 or network error), **When** the user clicks "Chi tiết", **Then** the application shows a friendly error page (404) or routes to the standard error boundary rather than crashing (test case ID-14).

---

### User Story 4 - Be redirected to login when not authenticated (Priority: P1)

As a security stakeholder I want unauthenticated visitors who hit `/awards` to be sent to `/login` so that award information stays inside the authenticated event experience.

**Why this priority**: Test case ID-1 explicitly defines this behavior at "High" priority. The route guard is shared infrastructure with other auth-gated pages, but the spec needs to assert it for this page.

**Independent Test**: Open the app in a fresh incognito window, navigate to `/awards`, observe that the application redirects to `/login` without rendering any award content.

**Acceptance Scenarios**:

1. **Given** no active session, **When** the user navigates directly to `/awards` (or any deep link of the form `/awards#top-talent`), **Then** the application redirects to `/login` and does not flash any award catalogue content (test case ID-1).
2. **Given** the user is signed in, **When** they navigate to `/awards`, **Then** the page renders (test case ID-0).
3. **Given** the user signs out from the account menu while on `/awards`, **When** the logout action completes, **Then** the user is redirected to `/login` per the standard sign-out flow.

---

### User Story 5 - Use shared header and footer global navigation (Priority: P2)

As a Sunner I want the standard SAA header and footer on the Awards Information page so I can reach the Homepage, the Sun* Kudos page, the Tiêu chuẩn chung page, notifications, language toggle, and my account menu from here.

**Why this priority**: The header/footer are shared across all auth surfaces. Re-using the same components on this page is what makes the navigation system consistent, but most of the behavior is already specified in the Homepage spec — here we only need to confirm parity.

**Independent Test**: From `/awards`, exercise every header and footer control in sequence and verify each navigates to the same destination as on the Homepage.

**Acceptance Scenarios**:

1. **Given** a signed-in Sunner on `/awards`, **When** they click the header logo or "About SAA 2025", **Then** they are routed to the Homepage (`/`).
2. **Given** they click the header bell icon, **When** the popover opens, **Then** notifications load just as they do from the Homepage (same `/notifications` request).
3. **Given** they click the language toggle, **When** they select a new locale, **Then** the page re-renders with the chosen language's strings (including award descriptions and prize labels).
4. **Given** they click the account avatar, **When** the dropdown opens, **Then** the same Dropdown-profile options appear (Profile / Sign out / Admin Dashboard for admins).
5. **Given** they click the footer "Tiêu chuẩn chung" link, **When** the navigation completes, **Then** they reach the Tiêu chuẩn chung page (route TBD, target screen not yet in scope).

---

### Edge Cases

- **Hash anchor for an unknown slug**: Strip the hash silently, scroll to top, leave "Top Talent" active. Do not log to user-facing error UI (test case ID-13).
- **`/awards` endpoint failure**: Render the page chrome (hero, menu rail, footer, Kudos promo) and replace the catalogue area with an inline retry block. Do not crash the page or hide the Sun* Kudos promo.
- **Catalogue payload returns fewer than six awards**: Render whatever is returned in the canonical order; log a soft warning to telemetry. There is no "empty catalogue" UI by product definition — the six-award structure is fixed.
- **Language switch mid-scroll**: Preserve scroll position and active section; only the strings refresh.
- **User keyboard-navigates the menu**: Each menu item is `<a href="#slug">`; pressing Enter triggers the same smooth-scroll + active-state update as a click. The hash routes via standard browser behavior (right-click "Open in new tab" yields a usable URL).
- **Active state with reduced-motion preference**: The smooth-scroll falls back to an instant jump when the user has `prefers-reduced-motion: reduce`.
- **Very short viewport (mobile landscape, where the sticky vertical rail would obscure the catalogue)**: The sticky menu collapses to a horizontal pill scroller pinned below the hero; behavior otherwise unchanged.
- **Loading state**: While `/api/awards` is in flight, render skeleton placeholders for the six award blocks. The left-rail menu renders immediately because its labels come from `i18n/{locale}.json` and are not gated on the API.
- **Concurrent menu clicks**: If the user clicks a second menu item while a smooth-scroll triggered by an earlier click is still in flight, cancel the in-flight scroll and start a new one targeting the most recent click. The scroll-spy active-state observer MUST remain disabled until the new smooth-scroll completes to avoid a flicker chain.
- **Payload contains MORE than six awards (defensive)**: Render only the first six entries in `displayOrder`; log a warning to telemetry. This protects the hash-anchor contract — extra slugs would not match the i18n bundle.

---

## UI/UX Requirements *(from Figma)*

### Screen Components

| Component | Description | Interactions |
|-----------|-------------|--------------|
| Header (`I313:8440`) | Shared SAA header — logo, "About SAA 2025", "Awards Information" (active here), "Sun* Kudos", language toggle, notification bell, account avatar | Same as Homepage |
| Hero Title block (`313:8453`) | Static title pairing "Sun* Annual Awards 2025" with "Hệ thống giải thưởng SAA 2025" on top of the Root Further key visual | Display-only |
| Award Catalogue body (`313:8458`) | Two-column container with sticky left rail (`313:8459`) and scrolling content (`313:8466`) | Internal scroll |
| Catalogue Menu Item — active variant (`186:1501`) | C.1 default state for "Top Talent" on page load | Click → smooth-scroll + hash update + active state |
| Catalogue Menu Item — default variant (`186:1433`) | C.2…C.6 default state; also the state C.1 returns to when another item becomes active | Click → smooth-scroll + hash update + active state. Hover → highlight |
| Award Info Block — image-left (`214:2554`) | Layout used for D.1 (Top Talent), D.3 (Top Project Leader), D.5 (Signature 2025 - Creator) | Display-only |
| Award Info Block — image-right (`214:2646`) | Mirror layout used for D.2 (Top Project), D.4 (Best Manager), D.6 (MVP) | Display-only |
| Award Medal asset (`81:2443`) | Shared circular medal artwork reused by all six awards | Decorative; `alt=""` |
| Sun* Kudos promo (`335:12023` → component `335:11943`) | Same promo component as Homepage; contains KUDOS wordmark, label, description, and "Chi tiết" button | Click "Chi tiết" → navigate to Sun* Kudos |
| Footer (`I354:4323`) | Shared SAA footer — logo, About SAA 2025, Awards Information, Sun* Kudos, Tiêu chuẩn chung, copyright | Same as Homepage |

### Navigation Flow

- **From**:
  - Homepage SAA — header link, footer link, hero CTA "ABOUT AWARDS", any award card click, any "Chi tiết" inside a Homepage award block (each carries the corresponding `#<slug>` hash).
  - Direct URL (`/awards` or `/awards#<slug>`) — provided the user is authenticated.

- **To** (internal):
  - Self with hash change (`#top-talent`, `#top-project`, `#top-project-leader`, `#best-manager`, `#signature-2025-creator`, `#mvp`) via left-rail clicks.

- **To** (cross-page):
  - Sun* Kudos — via the promo block "Chi tiết" or via header/footer "Sun* Kudos".
  - Homepage SAA — header logo, "About SAA 2025", footer logo, footer "About SAA 2025".
  - Tiêu chuẩn chung — footer-only link.
  - Notification panel — header bell.
  - Dropdown-profile — header avatar.
  - Login — when the user signs out from the account menu, or when an unauthenticated user hits the route.

### Behavior Requirements

- Responsive behavior: mobile-first per constitution §V; left rail switches between desktop (sticky vertical rail) and mobile (sticky horizontal pill scroller) layouts at the appropriate Tailwind breakpoint.
- Animations / Transitions:
  - Smooth-scroll between menu items, with a perceptibly continuous (not instantaneous) motion.
  - Menu item hover highlight applied within a perceptual-instant window.
  - Active state transition driven by CSS (no JS animation loop).
- Accessibility: WCAG 2.1 AA. Heading order `h1` (page title) → `h2` (per award). Skip-to-content link. `aria-current="true"` on the active menu item. All actionable items reachable via keyboard with a visible focus ring. Reduced-motion preference (`prefers-reduced-motion: reduce`) disables smooth-scroll in favor of an instant jump.

> Visual tokens (colors, spacing, fonts, dimensions, breakpoint pixel values) are deliberately omitted; the implementation phase fetches them via `query_section` / `get_node` on demand. The behavior-relevant facts are that the active menu variant is a distinct component (`186:1501` vs `186:1433`) and the two award-card variants are sourced from the same set (`214:2647`).

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render `/awards` only to authenticated users. Unauthenticated requests MUST redirect to `/login` (test case ID-1).
- **FR-002**: System MUST display all six award categories in the order: Top Talent → Top Project → Top Project Leader → Best Manager → Signature 2025 - Creator → MVP (test case ID-6).
- **FR-003**: System MUST display, for each award, the title, description, prize count (`Số lượng giải thưởng`) with subject classifier (`Cá nhân` / `Tập thể` / `Đơn vị`), and prize value (`Giá trị giải thưởng`) per the figures captured in the design (test case ID-6).
- **FR-004**: System MUST present a left-rail menu with six items mirroring the six awards, in the same order, including the icon for each item (test case ID-5).
- **FR-005**: System MUST render the **active** menu item with the active component variant (`186:1501`) and inactive items with the default variant (`186:1433`), and MUST ensure exactly one item is active at any time (test cases ID-9, ID-11).
- **FR-006**: System MUST default the active item to "Top Talent" when the page is loaded with no hash, or to the slug-matched item when a known hash is present.
- **FR-007**: System MUST smoothly scroll the right-column content to the matching section when a menu item is clicked, and MUST update the URL hash to the matching slug without a page reload (test case ID-9).
- **FR-008**: System MUST update the active menu item as the user scrolls so that the item corresponding to the section currently in view is marked active (test case ID-11).
- **FR-009**: System MUST display a hover state on inactive menu items (test case ID-10).
- **FR-010**: System MUST handle unknown / invalid hash slugs without throwing JavaScript errors; the page remains usable and "Top Talent" stays active (test case ID-13).
- **FR-011**: System MUST display the Sun* Kudos promo block at the end of the award catalogue with the KUDOS wordmark, the "Phong trào ghi nhận" label, descriptive copy, and a "Chi tiết" CTA (test case ID-8).
- **FR-012**: System MUST navigate the user to the Sun* Kudos page when the "Chi tiết" CTA in the promo block is clicked (test case ID-12).
- **FR-013**: System MUST show a friendly error / 404 page when the Sun* Kudos navigation target is unavailable (test case ID-14).
- **FR-014**: System MUST reuse the shared Header and Footer organisms and ensure all of their controls (logo, primary nav, language toggle, notification bell, account menu, footer links) function identically to the Homepage.
- **FR-015**: System MUST set the "Awards Information" link in the header and footer to an active state while the user is on this page.
- **FR-016**: System MUST be content-static within a single session: the six award definitions MUST NOT change between page loads unless the locale changes or the upstream content is updated.
- **FR-017**: System MUST keep the left-rail menu within the viewport while scrolling the right column (sticky behavior on tablet+ viewports).
- **FR-018**: System MUST collapse the left rail into a horizontal sticky pill scroller on mobile viewports and preserve all menu behaviors (active state, click-to-scroll, hover).

### Technical Requirements

- **TR-001**: Initial load Largest Contentful Paint MUST be ≤ 2.5s on a 4G connection. The medal artwork and key visual MUST be served via `next/image` so that the framework handles layout-stable rendering automatically.
- **TR-002**: Auth check MUST occur server-side via Supabase SSR before the page renders; client-side flashing of catalogue content for unauthenticated users is forbidden (per constitution §IV and FR-001).
- **TR-003**: Award **structural data** (slug, prizeCount, prizeAudience, prizeTiers, medalImageUrl, layout, displayOrder, hasAdditionalNotes) MUST be sourced from a single backend endpoint (`/api/awards`). Award **display copy** (name, description, prize-audience labels, additional notes) MUST live in `i18n/{locale}.json` keyed by award `slug` (e.g. `awards.top-talent.name`, `awards.top-talent.description`). Strings MUST NOT be embedded in component source.
- **TR-004**: All in-page navigation MUST use anchors (`<a href="#slug">`) rather than synthetic `scroll-to` handlers, so that right-click / open-in-new-tab yields a working URL.
- **TR-005**: Scroll-spy active-state syncing MUST use `IntersectionObserver` (not a `scroll` event listener) and be disabled while a programmatic smooth-scroll is in flight to avoid flicker.
- **TR-006**: Page MUST render correctly at the mobile, tablet, and desktop viewport breakpoints defined in constitution §V (test case ID-3).
- **TR-007**: No client-side `fetch` to the application's own API routes — data fetching MUST happen in Server Components or Server Actions (constitution §II).
- **TR-008**: Page MUST honor `prefers-reduced-motion: reduce` by replacing smooth-scroll with an instant jump.

### Key Entities

> **Localized strings are NOT stored on these entities.** Per the decided i18n strategy (see TR-003), the backend / `/api/awards` endpoint returns only structural fields. All display copy (award name, description, prize-tier labels, additional notes) is resolved client-side from `i18n/{locale}.json`, keyed by award `slug` and field path.

- **Award**: One of the six SAA 2025 awards. Fields:
  - `id` (string, UUID) — stable identifier
  - `slug` (string, enum of the six confirmed slugs: `top-talent`, `top-project`, `top-project-leader`, `best-manager`, `signature-2025-creator`, `mvp`) — used in hash anchors, Homepage card targets, and i18n lookup keys. Slugs are confirmed but may be renamed in the future; renames MUST ship with a server-side redirect from the old slug to the new slug so existing links do not break.
  - `prizeCount` (integer ≥ 0) — number of prizes available
  - `prizeAudience` (enum: `individual` | `team` | `unit`) — subject classifier (maps to "Cá nhân" / "Tập thể" / "Đơn vị" in the i18n bundle)
  - `prizeTiers` (array of `PrizeTier`, length ≥ 1) — one or more prize amounts. Awards with a single tier (Top Talent, Top Project, Top Project Leader, Best Manager, MVP) have `prizeTiers.length === 1`; Signature 2025 - Creator has two tiers (individual + team).
  - `medalImageUrl` (string, URL) — circular medal artwork served via `next/image` at implementation time
  - `layout` (enum: `image-left` | `image-right`) — alternation across the catalogue
  - `displayOrder` (integer) — canonical position (1–6); the FE re-sorts by this field defensively so a mis-ordered payload still renders correctly
  - `hasAdditionalNotes` (boolean) — when `true`, the FE looks up `awards.{slug}.additionalNotes` in the i18n bundle (currently only `signature-2025-creator`)

- **PrizeTier**: One prize-amount line on an award.
  - `amount` (integer ≥ 0) — prize amount in the smallest unit of `currency` (i.e. raw integer VND)
  - `currency` (enum: `VND`) — currency code; only `VND` is in scope, but the field is enumerated so future currencies can be added without a schema change
  - `audience` (enum: `individual` | `team` | `unit`) — who the tier targets. For single-tier awards, this matches `Award.prizeAudience`. For Signature 2025 - Creator, the two tiers differ (`individual` vs `team`).

- **AwardsCatalogue**: Wrapper response from `/api/awards`.
  - `awards` (array of `Award`, length === 6) — ordered by `displayOrder`. FE re-sorts defensively (see `Award.displayOrder` above).

---

## API Dependencies

| Endpoint | Method | Purpose | Status |
|----------|--------|---------|--------|
| `/api/auth/session` (or Supabase SSR helper) | GET | Verify session before rendering | Predicted — exists in shared auth infra |
| `/api/awards` | GET | Fetch the six award definitions (`AwardsCatalogue`) | Predicted — shared with Homepage SAA |
| `/api/users/me` | GET | Resolve user role for auth-gated header affordances | Predicted — exists |
| `/api/kudos/promo` | GET | Provide the promo block content (label, title, description, CTA href) | Predicted — same as Homepage SAA |
| `/api/notifications/unread-count` | GET | Bell badge | Predicted — exists |
| `/api/notifications` | GET | Notification list (on bell click) | Predicted — exists |
| `/api/users/me/preferences` | PATCH | Persist locale preference (optional) | Predicted — same as Homepage SAA |
| `/api/auth/logout` | POST | Account menu sign-out | Predicted — exists |

> No new endpoints are introduced by this page beyond what Homepage SAA already requires. The page is a new *consumer* of `/api/awards` with the same contract.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of test cases ID-0 through ID-14 (from `get_frame_test_cases`) MUST pass before the page is marked complete.
- **SC-002**: Time from clicking a Homepage award card to landing at the correct `#slug` section in the catalogue MUST be ≤ 1.5s on a 4G connection (network + scroll-into-view).
- **SC-003**: ≥ 95% of Sunners who reach `/awards` use at least one left-rail menu item during their session (engagement metric — captured by the optional `awards_menu_click` analytics event).
- **SC-004**: Zero JavaScript errors logged on `/awards` under fuzz-tested hash anchors (target: 1000 random hashes; passes if 100% of attempts result in a clean page with "Top Talent" active).
- **SC-005**: Page passes WCAG 2.1 AA automated checks (axe-core or equivalent) at the mobile, tablet, and desktop viewport breakpoints defined in constitution §V.
- **SC-006**: No measurable Cumulative Layout Shift (CLS ≤ 0.1) when the medal artwork loads on a fresh page view.

---

## Out of Scope

- **Editing or administering award definitions** — the page is read-only; admin tooling for managing award copy and prize values lives in the Admin Dashboard (not yet in scope).
- **Per-award detail pages** — the six anchors on this page are the canonical detail; there is no separate `/awards/<slug>` route.
- **Award winners list** — this page documents the awards themselves, not who won or who has been nominated. The winners gallery is a separate future surface.
- **Submitting a Kudos** — the Sun* Kudos promo only navigates; the actual write-a-Kudos action lives on the Sun* Kudos page (not yet in scope).
- **Visual styling specification** — colors, fonts, spacing, shadows, and pixel measurements are deferred to the implementation phase via `query_section` / `get_node`. This spec captures behavior only.
- **Asset preparation** — medal images, key visual, and background textures are downloaded by the implementation phase via `get_media_files` / `list_media_nodes`.
- **Public access** — unauthenticated visitors are redirected, not given a read-only public mode, per FR-001.

---

## Dependencies

- [x] Constitution document exists (`.momorph/constitution.md`) — confirmed; this spec aligns with §I–§V
- [ ] API specifications available (`.momorph/API.yml`) — `/api/awards` contract to be ratified via `momorph.apispecs`
- [ ] Database design completed (`.momorph/database.sql`) — `award` table contract to be added during database design
- [x] Screen flow documented (`.momorph/contexts/SCREENFLOW.md`) — entry added 2026-05-11
- [x] Screen-detail spec exists (`.momorph/contexts/screen_specs/he-thong-giai.md`) — created 2026-05-11
- [ ] Shared Header / Footer / Kudos promo components implemented (carried over from Homepage SAA work) — should be ready before this page is implemented

---

## Notes

### Behavior-relevant observations from the design pass

- **Two card-layout variants come from one component set** (`214:2647`). Implementation should treat `layout` as a per-award property rather than two different components.
- **D.5 (Signature 2025 - Creator) is the structural outlier**: its content frame contains 7 sub-rows whereas D.1–D.4 and D.6 contain 5. The extra rows are where the per-individual vs per-team prize split is documented, which is why `Award.prizeTiers` is modeled as an array (length ≥ 1) — `signature-2025-creator` is the only award where `prizeTiers.length === 2`.
- **D.4 is labeled "Thông tin giải" in Figma but maps to Best Manager** by menu position. The design intent is Best Manager — confirmed by the test cases ("Best Manager: 01 Cá nhân, 10tr VNĐ" in ID-6). Implementation should rely on `slug` / `displayOrder`, not on the Figma frame name.
- **Sun* Kudos promo is a shared component instance** (`335:11943`). Using the same component on this page and on Homepage means visual / copy parity comes for free if both pages render the same instance.

### Resolved decisions (2026-05-11 with product)

- **Canonical URL**: `/awards`. The upstream test cases (which reference `/he-thong-giai`) MUST be regenerated to match, or a server-side redirect from `/he-thong-giai` → `/awards` MUST be added before the test cases are re-run.
- **Prize value shape**: structured `prizeTiers: PrizeTier[]` (amount + currency + audience), not a freeform string. See Key Entities.
- **i18n strategy**: static `i18n/{locale}.json` files, keyed by slug. Backend returns only structural fields. See TR-003 and Key Entities.
- **Slug stability**: the six current slugs (`top-talent`, `top-project`, `top-project-leader`, `best-manager`, `signature-2025-creator`, `mvp`) are the working contract. Future renames are permitted but MUST ship a server-side redirect from the old slug to the new slug so existing hash links (`/awards#<old-slug>`) keep working.

### Remaining open questions

- `TODO(REDIRECT_OWNER)`: Decide whether the slug-rename redirect mapping lives in middleware, route config, or a database table. Affects how non-engineers can ship a rename.
- `TODO(I18N_SCHEMA)`: Specify the exact JSON shape for `i18n/{locale}.json` (whether `awards.{slug}` is an object with per-field keys, or a flat dotted-key structure). This is a small but worth-deciding-once-then-not-revisiting choice; pin it before implementation begins.

### Constitution alignment

- §I (Clean Code): page lives at `app/(authenticated)/awards/page.tsx`; reusable elements at `components/awards/` (info block, medal); business types in `lib/awards/` and `types/award.ts`.
- §II (Next.js + Supabase): auth check via `@supabase/ssr`; data fetching in the Server Component; `next/image` for the medal artwork and key visual; Tailwind only for styling.
- §III (Test-First): Playwright tests for all 15 test-case scenarios authored before the page goes green; unit tests for the active-section observer hook and the slug-resolution helper.
- §IV (OWASP): auth-only route (FR-001) prevents anonymous reconnaissance of award copy; the page does not accept user input so injection/XSS surface is limited to the `hash` value which is sanitized against the known slug whitelist (FR-010).
- §V (Responsive): mobile-first; menu rail collapses to a sticky horizontal pill scroller on mobile (FR-018); validated at the mobile, tablet, and desktop viewport breakpoints defined in constitution §V per TR-006.
