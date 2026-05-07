# Feature Specification: Homepage SAA

**Frame ID**: `i87tDx10uM`
**Frame Name**: `Homepage SAA`
**File Key**: `9ypp4enmFmdK3YAFJLIu6C`
**Created**: 2026-05-07
**Status**: Draft

---

## Overview

The Homepage is the landing screen of **Sun Annual Awards 2025 (SAA 2025)** — the post-login destination after the user signs in via Google OAuth, and also the public face of the program for any visitor who arrives at `/`. It frames the gala with three things in DOM order:

1. A **hero with a live countdown** to the gala's start time, plus the date/venue and two CTAs (`ABOUT AWARDS`, `ABOUT KUDOS`).
2. A **"Root Further" intro paragraph**.
3. A **6-card awards grid** linking to the Awards Information page (with `#<slug>` anchors), and a **Sun* Kudos promo block** linking to the Kudos page.

Around all of this sits a **global header** (logo, primary nav, language switcher, notification bell, account menu), a **floating quick-action widget**, and a **footer** with the same primary nav plus a `Tiêu chuẩn chung` link and copyright.

**Target users**:
- Sun* employees who completed Google OAuth sign-in (authenticated; sees personalised affordances — bell, account menu, admin entry if applicable).
- Public visitors who reach `/` directly (unauthenticated; sees the same content but auth-only affordances are hidden or replaced with a sign-in entry — see Q1).

**Business context**: The Homepage is the central hub for the SAA 2025 program. It builds anticipation (the countdown), introduces the program (Root Further), surfaces the six award categories, and cross-promotes the recognition movement (Sun* Kudos). Every other screen in the application is reachable from here.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View the Homepage and the gala countdown (Priority: P1)

A signed-in user (or a public visitor) lands on `/` and immediately sees the hero with the live countdown to the gala, the event date/venue, and the two primary CTAs.

**Why this priority**: The Homepage IS the landing page. If this story doesn't work, the application has no front door. It also has to render correctly for **both** authenticated and public visitors per test cases ID-0/ID-1.

**Independent Test**: Visit `/` (authenticated and unauthenticated). Verify the hero, countdown (3 tiles with `DAYS`/`HOURS`/`MINUTES` labels and 2-digit values), `Coming soon` label, event info text (`Thời gian: 18h30`, `Địa điểm: Nhà hát nghệ thuật quân đội`, `Tường thuật trực tiếp tại Group Facebook Sun* Family`), Root Further intro paragraph, awards grid header, awards grid (6 cards), and Sun* Kudos promo block all render. Verify the countdown auto-updates (the minutes tile decrements after one minute of waiting).

**Acceptance Scenarios**:

1. **Given** the user opens `/`, **When** the page loads before the gala start time, **Then** the hero displays `ROOT FURTHER`, the `Coming soon` subtitle, three countdown tiles showing the remaining days / hours / minutes (each as a 2-digit, zero-padded number), and the event info block with time/venue/live-stream note.
2. **Given** the page is loaded, **When** one minute passes (real time), **Then** the minutes tile decrements (rolling into the hours tile and days tile when those boundaries are crossed) without a full page reload.
3. **Given** the gala start time has passed, **When** the page loads, **Then** the countdown shows `00 00 00`, the `Coming soon` subtitle is hidden, and no further updates happen.
4. **Given** a single-digit countdown value (e.g., 5 days remaining), **When** the page renders, **Then** the displayed value is zero-padded (`05`), never `5`.
5. **Given** the configured event datetime is invalid (unparseable, past `Number.MAX_SAFE_INTEGER`, etc.), **When** the page loads, **Then** the system shows a fallback (e.g., dashes `--` in the tiles or hidden countdown block) without crashing the page (per test case ID-60).
6. **Given** the page is loaded on desktop, **When** the user scrolls, **Then** the awards grid is rendered as 3 columns (test ID-15); on tablet/mobile widths, as 2 columns (test ID-16).

---

### User Story 2 - Browse awards from the homepage grid (Priority: P1)

A user clicks any of the 6 award cards (or the matching CTA `ABOUT AWARDS`) and lands on the **Awards Information** page, with the browser auto-scrolled to the section that describes that specific award.

**Why this priority**: The awards grid is the primary content delivery of the screen — without it, the homepage is a glorified landing page. This is the screen's main job-to-be-done.

**Independent Test**: From `/`, click the `Top Talent` card (image, title, or `Chi tiết` link — all three are click targets). Verify the browser navigates to `/awards-information#top-talent` (or equivalent slug), the page scrolls to the section whose `id` matches `top-talent`, and that section is visible in the viewport.

**Acceptance Scenarios**:

1. **Given** the homepage is displayed, **When** the user clicks the `Top Talent` card image, title, or `Chi tiết` link, **Then** the browser navigates to the Awards Information page with `#top-talent` (or the configured slug) and auto-scrolls to that section.
2. **Given** the user clicks any of the other 5 award cards (`Top Project`, `Top Project Leader`, `Best Manager`, `Signature 2025 - Creator`, `MVP`), **When** the navigation completes, **Then** the Awards Information page scrolls to the corresponding section identified by that card's slug.
3. **Given** the user clicks the hero CTA `ABOUT AWARDS` or the header link `Awards Information` or the footer `Awards Information` link, **When** the navigation completes, **Then** the Awards Information page is shown (no hashtag — landing at the top of that page).
4. **Given** an award card has no slug configured (data error), **When** the user clicks it, **Then** the browser navigates to the Awards Information page WITHOUT auto-scroll (test case ID-62) — never to a broken URL.
5. **Given** the user hovers an award card, **When** the hover state activates, **Then** the card has a visible hover affordance (the spec deliberately avoids stating exactly which — see test case ID-51 — implementation pulls the visual from Figma).

---

### User Story 3 - Switch interface language (Priority: P2)

A user clicks the language selector in the header (default `VN`) and switches to `EN` (or back). All localised strings on the page re-render in the chosen language.

**Why this priority**: Localisation is an inclusivity / marketing requirement; the page is functional in `vi` only.

**Independent Test**: On `/`, click the language switcher → click `EN`. Verify hero copy, event info labels (`Thời gian` → `Time`), Root Further intro, award card titles/descriptions, Sun* Kudos block, and footer copyright all render in English. Reload the page; the choice persists.

**Acceptance Scenarios**:

1. **Given** the page is displayed with default locale `vi` (display label `VN`), **When** the user clicks the language selector, **Then** a menu opens listing the supported locales (`VN` / `EN`).
2. **Given** the language menu is open, **When** the user selects `EN`, **Then** the menu closes, the selector updates to display `EN`, and all localised strings re-render in English.
3. **Given** the user has chosen a non-default language, **When** the user reloads `/`, **Then** the chosen language is restored from the persisted preference.
4. **Given** the user clicks outside an open language menu, **When** the click registers, **Then** the menu closes without changing the locale.

> **Note**: this story shares the `LanguageSwitcher` component already shipped for the Login screen (`app/(auth)/login/language-switcher.tsx`). It should be promoted to a shared location (likely `components/ui/` or `components/layout/`) when this screen is implemented.

---

### User Story 4 - Open the notifications panel (Priority: P2, auth-only)

A signed-in user clicks the bell icon in the header to see their notifications.

**Why this priority**: Notifications are valuable engagement but the page works without them. Hidden entirely for unauthenticated visitors.

**Independent Test**: While signed in with at least one unread notification, open `/`. Verify the bell shows a badge. Click the bell; the notifications panel opens with the user's items.

**Acceptance Scenarios**:

1. **Given** an authenticated user with unread notifications visits `/`, **When** the page renders, **Then** the bell icon is visible and a badge marker is shown.
2. **Given** an authenticated user with no unread notifications, **When** the page renders, **Then** the bell icon is visible without a badge.
3. **Given** the bell icon is visible, **When** the user clicks it, **Then** a notifications panel opens listing the user's notifications.
4. **Given** an unauthenticated visitor reaches `/`, **When** the page renders, **Then** the bell icon is NOT shown (or is replaced by an auth affordance — see Q1).

---

### User Story 5 - Open the account menu (Priority: P2, auth-only)

A signed-in user clicks the avatar/account icon in the header to see Profile, Sign out, and (admin only) Admin Dashboard.

**Why this priority**: Sign-out is required for any session UX; admin entry is a privileged affordance gated on role.

**Independent Test**: Sign in as a regular user → click the account icon → verify the menu shows `Profile` and `Sign out` (no Admin Dashboard). Sign in as an admin → repeat → verify the menu also shows `Admin Dashboard`.

**Acceptance Scenarios**:

1. **Given** an authenticated regular user, **When** the user clicks the account icon, **Then** the menu opens with `Profile` and `Sign out`.
2. **Given** an authenticated admin user, **When** the user clicks the account icon, **Then** the menu opens with `Profile`, `Sign out`, AND `Admin Dashboard`.
3. **Given** the account menu is open, **When** the user clicks the icon again OR clicks outside the menu OR presses Esc (with focus on the trigger), **Then** the menu closes (test cases ID-31/ID-32/ID-35).
4. **Given** focus is on the account icon, **When** the user presses Enter or Space, **Then** the menu opens (test cases ID-33/ID-34).
5. **Given** the menu is open, **When** the user clicks `Sign out`, **Then** the session is cleared on the server and the user is redirected to `/login`.
6. **Given** an unauthenticated visitor, **When** the page renders, **Then** the account icon is NOT shown (or is replaced by a `Sign in` affordance — see Q1).

---

### User Story 6 - Open the Sun* Kudos promo (Priority: P2)

A user clicks the `Chi tiết` button inside the Kudos promo block (or the hero CTA `ABOUT KUDOS`, or the header `Sun* Kudos` link) and lands on the Sun* Kudos page.

**Why this priority**: Kudos is a sister product cross-promoted on the homepage but optional for the awards journey.

**Independent Test**: From `/`, click the Kudos block's `Chi tiết` button → verify navigation to the Sun* Kudos page.

**Acceptance Scenarios**:

1. **Given** the homepage is displayed, **When** the user clicks the Kudos `Chi tiết` button, **Then** the Sun* Kudos page is shown.
2. **Given** the user clicks the hero CTA `ABOUT KUDOS` or the header `Sun* Kudos` link or the footer `Sun* Kudos` link, **When** the navigation completes, **Then** the Sun* Kudos page is shown.

---

### User Story 7 - Floating widget quick actions (Priority: P3)

A user clicks the floating widget pill (bottom-right, fixed) to open a small menu of quick actions (the actions themselves are NOT in this frame — out of scope).

**Why this priority**: Convenience affordance; not required for any awards-related task.

**Independent Test**: From `/`, click the floating widget. Verify SOME panel/menu opens.

**Acceptance Scenarios**:

1. **Given** the homepage is displayed, **When** the user clicks the floating widget, **Then** a menu of quick-action options opens (action set TBD per Q4).
2. **Given** the menu is open, **When** the user clicks outside, **Then** the menu closes.

---

### Edge Cases

- **Direct URL access while unauthenticated**: per test ID-0, the homepage MUST render successfully with all public content. The middleware authored for the Login feature redirects unauthenticated traffic from protected routes to `/login?next=…` — `/` MUST be added to the public allow-list (see Q1).
- **Logged-in user navigating from another page via header logo**: per test ID-2/ID-18, the homepage is shown AND the page is scrolled to the top.
- **Logged-in user clicking `About SAA 2025` (the active link)**: per test ID-3/ID-20, the page either scrolls to the corresponding section or simply remains at the top — the link is a same-page anchor.
- **Notification badge timing**: badge presence is derived from a count fetched at page load. If a notification arrives mid-session, the badge updates only on next refresh / navigation OR via a real-time subscription — the spec leaves the freshness model open (see Q3).
- **Locale change for unauthenticated users**: the language switcher must work without a session (it persists to a cookie, not a server-side preference).
- **Award card without a slug**: per test ID-62, navigation falls through to the Awards Information page WITHOUT an anchor — never a 404.
- **Invalid event datetime**: per test ID-60, fallback gracefully — do not crash the page.
- **Footer `Tiêu chuẩn chung` (component 7.5)** has no documented destination (Q5). For now treat it as a placeholder anchor; do not ship a 404.
- **Active nav link click**: clicking the currently-selected primary-nav item scrolls to the top of the current page (per A1.2 description). This is the convention across the application.
- **Concurrent rapid-clicks** on language selector / account menu / notification bell: the menus must not flicker — one open-state per menu, ignore extra opens until the menu has rendered.
- **Awards data load failure**: if `/api/awards` (or the static content source) cannot be loaded at server-render time, the section MUST degrade gracefully — render the C1 header and either a) fall back to a hard-coded list of the 6 known categories with empty descriptions, or b) hide the C2 grid entirely with a polite "Đang cập nhật" placeholder. NEVER render an error banner that breaks the rest of the page. (Final policy decided alongside Q3.)
- **Notification list load failure**: if the user opens the bell panel and the list cannot be fetched, the panel shows a localised retry message; the badge count (if any) is preserved from its last known value rather than reset to zero.
- **Countdown tick alignment**: the countdown updates "every minute" — the spec is open about whether the tick aligns to wall-clock minute boundaries (so all visitors see the same value at the same time) or to a 60s interval offset from page mount (drift between visitors). See **Q14**.
- **Esc-to-close scope** for popovers (account menu, language menu, notification panel, widget menu): Esc closes the popover when focus is anywhere within the popover OR on its trigger — standard a11y combobox / popover pattern.

---

## UI/UX Requirements *(from Figma)*

### Screen Components

Each row references the Figma `Node ID` (where the design tool exposes one) so implementers can fetch CSS/assets via `query_section`, `get_node`, or `list_media_nodes` at implementation time.

| Node ID            | No.    | Component                                | Type     | Brief                                                                  |
| ------------------ | ------ | ---------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `2167:9091`        | A1     | mms_A1_Header                            | INSTANCE | Global top header (logo + primary nav + bell + language + account)     |
| `I2167:9091;178:1033` | A1.1 | mms_A1.1_LOGO                          | INSTANCE | SAA logo, top-left of header                                           |
| `I2167:9091;186:1579` | A1.2 | mms_A1.2_Button-Selected state         | INSTANCE | Primary nav item — `About SAA 2025` (selected, current page)           |
| `I2167:9091;186:1587` | A1.3 | mms_A1.3_Button Hover State            | INSTANCE | Primary nav item — `Awards Information`                                |
| `I2167:9091;186:1593` | A1.5 | mms_A1.5_Button-Normal state           | INSTANCE | Primary nav item — `Sun* Kudos`                                        |
| `I2167:9091;186:2101` | A1.6 | mms_A1.6_Notification                  | INSTANCE | Bell icon (auth-only); shows red badge when unread > 0                  |
| `I2167:9091;186:1696` | A1.7 | mms_A1.7_Language                      | INSTANCE | Language switcher (default `VN`); same component as Login screen        |
| `I2167:9091;186:1597` | A1.8 | mms_A1.8_Button-IC                     | INSTANCE | Account/avatar icon (auth-only); opens dropdown linked at `721:5223`   |
| `2167:9027`        | 3.5    | mms_3.5_Keyvisual                        | GROUP    | Hero banner artwork (`ROOT FURTHER` + decorative root motif)           |
| `2167:9035`        | B1     | mms_B1_Countdown time                    | FRAME    | Countdown container — title `Coming soon` + 3 tiles                    |
| `2167:9036`        | B1.2   | mms_B1.2_Coming soon                     | TEXT     | Subtitle text `Coming soon`                                            |
| `2167:9037`        | B1.3   | mms_B1.3_Countdown                       | FRAME    | The 3 tiles (Days / Hours / Minutes) row                               |
| `2167:9038`        | B1.3.1 | mms_B1.3.1_Days                          | FRAME    | Days tile (2-digit number + `DAYS` label)                              |
| `2167:9043`        | B1.3.2 | mms_B1.3.2_Hours                         | FRAME    | Hours tile (2-digit number + `HOURS` label)                            |
| `2167:9048`        | B1.3.3 | mms_B1.3.3_Minutes                       | FRAME    | Minutes tile (2-digit number + `MINUTES` label)                        |
| `2167:9053`        | B2     | mms_B2_Thông tin sự kiện                 | FRAME    | Event info block: time, venue, live-stream note                        |
| `2167:9062`        | B3     | mms_B3_Call-To-Action                    | FRAME    | CTA pair (about awards + about kudos)                                  |
| `2167:9063`        | B3.1   | mms_B3.1_Button-IC About                 | INSTANCE | `ABOUT AWARDS` button → Awards Information                             |
| `2167:9064`        | B3.2   | mms_B3.2_Button-IC Kudos                 | INSTANCE | `ABOUT KUDOS` button → Sun* Kudos                                      |
| `5001:14827`       | B4     | mms_B4_content                           | GROUP    | "Root Further" intro paragraph (display only)                          |
| `2167:9069`        | C1     | mms_C1_Header Giải thưởng                | FRAME    | Awards section header (caption + title + description, display only)    |
| `5005:14974`       | C2     | mms_C2_Award list                        | GROUP    | Award grid container (6 cards)                                         |
| `2167:9075`        | C2.1   | mms_C2.1_Top Talent Award                | INSTANCE | Award card — Top Talent                                                |
| `2167:9076`        | C2.2   | mms_C2.2_Top Project Award               | INSTANCE | Award card — Top Project                                               |
| `2167:9077`        | C2.3   | mms_C2.3_Top Project Leader Award        | INSTANCE | Award card — Top Project Leader                                        |
| `2167:9079`        | C2.4   | mms_C2.4_Best Manager Award              | INSTANCE | Award card — Best Manager                                              |
| `2167:9080`        | C2.5   | mms_C2.5_Signature 2025 - Creator Award  | INSTANCE | Award card — Signature 2025 (Creator)                                  |
| `2167:9081`        | C2.6   | mms_C2.6_MVP Award                       | INSTANCE | Award card — MVP (Most Valuable Person)                                |
| `3390:10349`       | D1     | mms_D1_Sunkudos                          | INSTANCE | Sun* Kudos promo block (label + title + description + image + CTA)     |
| `I3390:10349;313:8419` | D2 | mms_D2_Content                           | FRAME    | Inner content of D1                                                    |
| `I3390:10349;313:8426` | D2.1 | mms_D2.1_Button-IC                       | INSTANCE | Kudos `Chi tiết` button → Sun* Kudos page                              |
| `5022:15169`       | 6      | mms_6_Widget Button                      | INSTANCE | Floating quick-action widget (bottom-right, fixed)                     |
| `5001:14800`       | 7      | mms_7_Footer                             | INSTANCE | Footer (logo + nav + standards link + copyright)                       |
| `I5001:14800;342:1408` | 7.1| mms_7.1_LOGO                             | INSTANCE | SAA logo (footer); same target as A1.1                                 |
| `I5001:14800;342:1410` | 7.2| mms_7.2_Button-IC                        | INSTANCE | Footer nav — `About SAA 2025`                                          |
| `I5001:14800;342:1411` | 7.3| mms_7.3_Button-IC                        | INSTANCE | Footer nav — `Awards Information`                                      |
| `I5001:14800;342:1412` | 7.4| mms_7.4_Button-IC                        | INSTANCE | Footer nav — `Sun* Kudos`                                              |
| `I5001:14800;1161:9487` | 7.5| mms_7.5_Button-IC                       | INSTANCE | Footer link — `Tiêu chuẩn chung` (destination TBD, see Q5)             |

### Component Behavior Detail

#### A1 — Global Header

- **Layout**: logo (left), primary-nav row (centre), controls cluster (right): bell + language + account.
- **Authenticated**: bell + account icons render; account icon opens the dropdown frame `721:5223`.
- **Unauthenticated** (per test ID-0): controls cluster behaviour TBD — see **Q1**. Default assumption: bell + account hidden; language switcher remains.
- **Active state**: the primary-nav item that matches the current route is highlighted (e.g., `About SAA 2025` on `/`). Clicking the active item scrolls the page to the top.
- **Hover state**: non-active primary-nav items show a hover affordance (highlight or background tint — implementation pulls from Figma).

#### A1.1 / 7.1 — Logo
- **Click**: navigates to `/` and scrolls to the top (test cases ID-2, ID-18, ID-19).

#### A1.2–A1.5 — Primary nav text links
- A1.2 `About SAA 2025` — the homepage IS the "About SAA 2025" content. Click semantics depend on the user's current location:
  - **From any other page** → navigate to `/` (which lands at the top, showing the About SAA 2025 hero/intro section by virtue of being at the top of the page).
  - **From `/` itself** (active state) → scroll to the top of the page (no navigation). Test ID-20 says "Page scrolls to About SAA 2025 section or reloads homepage" — see **Q11** for which of these is canonical.
- A1.3 `Awards Information` → navigate to the Awards Information page (separate route).
- A1.5 `Sun* Kudos` → navigate to the Sun* Kudos page (separate route).
- **Active state**: only ONE primary-nav item is active at a time, matching the user's current page. The match rule is **path-prefix on the URL pathname (ignoring query string and hash fragment)**:
  - `/` → A1.2 `About SAA 2025` is active.
  - `/awards-information`, `/awards-information#<slug>`, or `/awards-information/...` → A1.3 `Awards Information` is active.
  - `/sun-kudos`, `/sun-kudos/...` → A1.5 `Sun* Kudos` is active.
  - Other routes (`/profile`, etc.) → none active.
  
  Active items receive both a visible style affordance (per Figma) and `aria-current="page"` so screen readers announce the active state.

#### A1.6 — Notification bell (auth-only)
- **Visibility**: rendered only for authenticated users; the design item also documents an `enabled/disabled` state, which we interpret as the same auth gate (disabled ≡ unauthenticated ≡ not rendered). No other reason for the bell to be disabled is documented.
- **Click**: opens a notifications panel listing the user's items.
- **Badge**: shown when unread count > 0; absent otherwise. Badge content (numeric count vs. plain dot) — see **Q12**.
- **A11y**: regardless of whether the badge renders a number or a plain dot, the bell button MUST expose a localised `aria-label` that includes the unread state (e.g., `Thông báo (3 chưa đọc)` / `Notifications (3 unread)`, or `Thông báo` / `Notifications` when zero). The badge element itself MUST be `aria-hidden="true"` so screen readers don't read it twice.
- **Keyboard**: focusable; Enter / Space opens the panel; Esc closes the panel and returns focus to the bell.

#### A1.7 — Language switcher
- Reuses the LanguageSwitcher Client Component shipped for the Login screen (`app/(auth)/login/language-switcher.tsx` — to be promoted to a shared location e.g. `components/layout/language-switcher.tsx` when this Homepage is implemented). Default `VN`; supported locales `VN` / `EN`.
- **Design scope (mouse-driven)**: click selector to toggle, click option to select, outside-click to dismiss.
- **§V baseline (keyboard a11y, per constitution)**: Enter/Space opens, Arrow/Home/End navigate, Enter/Space selects, Esc closes — same model the Login feature ships.
- **Persistence**: the chosen internal locale code (`vi` / `en`) is persisted to the `saa_locale` cookie (already implemented by `setLocaleAction` Server Action). The Homepage doesn't add a new persistence layer.

#### A1.8 — Account menu (auth-only)
- **Trigger**: avatar / account icon button (size set per Figma at implementation time).
- **Click / Enter / Space**: opens dropdown frame `721:5223`.
- **Menu contents** (depend on the role on `users.me`):
  - Regular user: `Profile`, `Sign out`.
  - Admin: `Profile`, `Sign out`, `Admin Dashboard`.
- **Sign out**: clears the Supabase session server-side and redirects to `/login`.
- **Profile**: navigates to a user-profile page (TBD — out of scope for this frame).
- **Admin Dashboard** (admin only): navigates to the admin landing page (TBD).
- **Close**: click trigger again, click outside, or press Esc returns focus to the trigger.

#### B1 — Countdown
- **Source of truth**: a configured event datetime in ISO-8601 format. Spec describes this as an env var; plan-time decision: fetch via `/event/config` API for runtime configurability (see Q2).
- **Tick rate**: minute granularity (per test cases ID-12, ID-39 — "Wait 1 minute… Minutes value decreases by 1").
- **Display**: each tile shows its number as a 2-digit zero-padded string (`05`, never `5`).
- **Past event time**: tiles show `00 00 00`, `Coming soon` is hidden (per ID-41/ID-42).
- **Invalid datetime**: graceful fallback (per ID-60) — display `--` placeholders or hide the countdown block; never crash.
- **Time zone**: event time is stored with timezone (ISO-8601 includes offset, e.g., `+07:00`). Client renders against the user's local clock — but the comparison "has the event started?" uses absolute UTC.

#### B2 — Event info
- Static, non-interactive text: time, venue, live-stream note. The note "Tường thuật trực tiếp tại Group Facebook Sun* Family" is **plain text only** — NOT a hyperlink (per the design item description: "Static: Chỉ hiển thị, không interactive"). Localised in `vi` / `en`.

#### B3.1 — `ABOUT AWARDS` CTA → Awards Information page (no anchor).
#### B3.2 — `ABOUT KUDOS` CTA → Sun* Kudos page.

#### B4 — Root Further intro paragraph
- Static localised text. Display only.

#### C1 — Awards section header
- Static localised text:
  - Caption: `Sun* annual awards 2025`
  - Title: `Hệ thống giải thưởng`
  - Description: `Các hạng mục sẽ được trao giải theo TOP những người xuất sắc nhất.`

#### C2.1–C2.6 — Award cards
Each card has a thumbnail (square image with light/glow effect), title, 1–2 line description (clamped with ellipsis if longer), and a `Chi tiết` link with arrow icon.

| Card     | Title                          | Slug (default — see Q6)   | Description (vi)                                                  |
| -------- | ------------------------------ | -------------------------- | ----------------------------------------------------------------- |
| C2.1     | Top Talent                     | `top-talent`               | Vinh danh top cá nhân xuất sắc trên mọi phương diện               |
| C2.2     | Top Project                    | `top-project`              | (description from CMS / per Awards Information page)              |
| C2.3     | Top Project Leader             | `top-project-leader`       | (description from CMS)                                            |
| C2.4     | Best Manager                   | `best-manager`             | (description from CMS)                                            |
| C2.5     | Signature 2025 - Creator       | `signature-creator-2025`   | (description from CMS)                                            |
| C2.6     | MVP (Most Valuable Person)     | `mvp`                      | (description from CMS)                                            |

- **Click target** (image, title, OR `Chi tiết` link): all three navigate to `/awards-information#<slug>`.
- **Hover state**: card lifts/glow per Figma.
- **Missing slug** (data error): navigate to `/awards-information` without anchor (per ID-62).

#### D1 / D2 — Sun* Kudos promo
- Block with label (`Phong trào ghi nhận`), title (`Sun* Kudos`), short description, illustrative image, and `Chi tiết` button.
- **D2.1 Click**: navigates to the Sun* Kudos page.

#### 6 — Floating widget
- Fixed pill anchored to the viewport's bottom-right corner (size, padding, and icon set per Figma at implementation time).
- **Click**: opens a quick-actions menu (action set out of scope for this frame — see Q4).
- **Mobile visibility**: see **Q13** — typically hidden or shrunk on small viewports to avoid covering content.

#### 7 — Footer
- Logo (left, returns to `/` and scrolls to top), primary nav (`About SAA 2025` / `Awards Information` / `Sun* Kudos` / `Tiêu chuẩn chung`), copyright (`Bản quyền thuộc về Sun* © 2025`).
- The first three nav items mirror the header. `Tiêu chuẩn chung` (7.5) destination is currently undefined (Q5).

### Navigation Flow

- **Entry**:
  - From Login OAuth callback (post-sign-in destination: `POST_LOGIN_DEFAULT_PATH = '/'`).
  - From any application page via the header / footer logo.
  - Direct URL `/`.
- **Exit** (every CTA / link in DOM order):
  - A1.2 `About SAA 2025` → `/` (this page; if already here, scroll-to-top).
  - A1.3 `Awards Information` → Awards Information page.
  - A1.5 `Sun* Kudos` → Sun* Kudos page.
  - A1.6 bell → opens notifications panel (modal/popover overlay).
  - A1.7 language → opens language menu (popover).
  - A1.8 account → opens account menu (popover); menu items navigate to Profile / Admin Dashboard / clear session and go to `/login`.
  - B3.1 `ABOUT AWARDS` → Awards Information.
  - B3.2 `ABOUT KUDOS` → Sun* Kudos.
  - C2.x card → Awards Information `#<slug>`.
  - D2.1 Kudos `Chi tiết` → Sun* Kudos.
  - 6 widget → opens quick-actions menu (overlay).
  - 7.1 footer logo → `/` (top).
  - 7.2 `About SAA 2025` → `/` (top).
  - 7.3 `Awards Information` → Awards Information.
  - 7.4 `Sun* Kudos` → Sun* Kudos.
  - 7.5 `Tiêu chuẩn chung` → TBD (Q5).

### Layout & Accessibility Behavior

- **Section order in DOM**: Header → Hero (key visual + countdown + event info + CTAs) → Root Further intro → Awards section header → Awards grid (6 cards) → Sun* Kudos block → Floating widget (fixed-position, last in DOM) → Footer.
- **Awards grid responsive**: 3 columns at desktop, 2 columns at tablet/mobile (test cases ID-15/ID-16). Header/hero/footer adapt per Figma — implementers fetch breakpoint-specific Tailwind classes from Figma.
- **Floating widget**: fixed to the viewport regardless of scroll; remains accessible above all content.
- **WCAG 2.1 AA behaviour** (per constitution §V):
  - All interactive controls keyboard-operable.
  - Account menu, language menu, notification panel: ARIA combobox/listbox or button + popover patterns with `aria-expanded`, `aria-haspopup`, focus return to trigger on close, Esc to close (test cases ID-33–ID-35).
  - Visible focus indicators on every focusable element.
  - Logo image has alt text (`Sun Annual Awards 2025`).
- **Active link**: the active primary-nav item is conveyed BOTH visually (highlight/underline) AND via `aria-current="page"`.

> **Note**: specific colours, fonts, paddings, radii, shadow values, and exact Tailwind breakpoint classes are intentionally NOT documented here — they are fetched from Figma at implementation time via `query_section` and `get_node` against the Node IDs above.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render the Homepage at `/` for both authenticated and unauthenticated visitors. The auth middleware allow-list MUST include `/`.
- **FR-002**: System MUST display a countdown to the configured event datetime, with three tiles (Days / Hours / Minutes), 2-digit zero-padded values, updated every minute on the client.
- **FR-003**: System MUST hide the `Coming soon` subtitle and freeze the countdown at `00 00 00` once the configured event datetime has passed.
- **FR-004**: System MUST gracefully handle an invalid configured event datetime (no crash; show fallback placeholder).
- **FR-005**: Users MUST be able to navigate to the Awards Information page from any of: the hero `ABOUT AWARDS` CTA, the header `Awards Information` link, the footer `Awards Information` link, or any of the 6 award cards.
- **FR-006**: Award cards MUST navigate to `/awards-information#<slug>` (or the equivalent route + hash) where `<slug>` is the award's configured slug. If the slug is missing, navigate without a hash.
- **FR-007**: Users MUST be able to navigate to the Sun* Kudos page from any of: the hero `ABOUT KUDOS` CTA, the header `Sun* Kudos` link, the footer `Sun* Kudos` link, or the Kudos block's `Chi tiết` button.
- **FR-008**: System MUST treat clicking the active primary-nav item as a "scroll-to-top" intent on the current page (no navigation).
- **FR-009**: System MUST treat the logo (header AND footer) as a link to `/` with scroll-to-top.
- **FR-010**: For authenticated users, system MUST show the bell icon and account icon. For unauthenticated users, system MUST hide these (or replace with a `Sign in` affordance — see Q1).
- **FR-011**: For authenticated users, the bell icon MUST display a badge when the user has at least one unread notification.
- **FR-012**: Clicking the bell MUST open a notifications panel.
- **FR-013**: Clicking the account icon MUST open a menu containing `Profile` and `Sign out`. Admins MUST also see `Admin Dashboard`.
- **FR-014**: Clicking `Sign out` MUST clear the Supabase session server-side and redirect to `/login`.
- **FR-015**: System MUST default the language to `vi` (display label `VN`) and let the user switch to `en` (display label `EN`); the choice persists in the `saa_locale` cookie.
- **FR-016**: All popovers (account menu, language menu, notification panel) MUST close on click-outside, Esc, and a re-click of the trigger.
- **FR-017**: System MUST render the awards grid in 3 columns at desktop widths and 2 columns at tablet/mobile widths.
- **FR-018**: System MUST render the floating quick-action widget fixed to the viewport's bottom-right; clicking it MUST open a quick-action menu (action set TBD — Q4).
- **FR-019**: System MUST provide a footer with the logo, primary nav, `Tiêu chuẩn chung` link, and the copyright line `Bản quyền thuộc về Sun* © 2025` (hardcoded gala year per Figma — see **Q16**).
- **FR-020**: When the awards data source fails at server-render time, the page MUST still render successfully (header / hero / Root Further intro / Kudos / footer) and degrade the awards section as documented in Edge Cases ("Awards data load failure"). The page MUST NOT 500 on awards-fetch failure.
- **FR-021**: When the notification list fetch fails after the bell panel is opened, the panel MUST show a localised retry message; the bell badge state MUST remain unchanged.

### Technical Requirements

- **TR-001 (Performance)**: First Contentful Paint of `/` MUST be < 1.5s on a typical broadband connection. The page MUST be a Server Component; only the countdown, language switcher, account menu, notification panel, and floating widget are `'use client'` islands.
- **TR-002 (Security)**:
  - The auth middleware allow-list MUST include `/` (public route).
  - The bell + account affordances MUST be conditionally rendered server-side based on `getUser()` — the client never sees the auth-only DOM if there's no session.
  - Admin role checks MUST happen server-side; the `Admin Dashboard` menu item is NOT rendered for non-admin users (no client-side gating).
  - All inputs at the OAuth callback boundary already validated by the Login feature; no new server-action boundaries on this screen except sign-out.
  - Outbound navigation targets are static / known routes; no dynamic open-redirect risk.
- **TR-003 (Integration)**: Authentication state read via `@supabase/ssr`. Notification count + list, awards list, and event config are predicted endpoints (see API Requirements) — final shapes confirmed during `momorph.apispecs`.
- **TR-004 (Styling)**: Tailwind utilities only; design tokens via CSS variables in `app/globals.css` (already established by the Login feature).
- **TR-005 (Accessibility)**: Per constitution §V, all popovers + the active-link indicator + the floating widget MUST be keyboard-operable with appropriate ARIA. WCAG 2.1 AA verified via axe in E2E.
- **TR-006 (Testing)**: Per constitution §III, behaviour described in the acceptance scenarios above MUST have failing tests written before implementation. Coverage MUST include the route's auth-mode branching (FR-001/FR-010), the countdown state machine (FR-002–FR-004), and the slug-to-anchor navigation (FR-006).

### Key Entities *(if feature involves data)*

- **User session** (existing): from Supabase Auth. Fields: `id`, `email`, `role` (regular | admin). Derived from server-side `getUser()`.
- **Award category**: `{ id, slug, name (localised), shortDescription (localised), thumbnail }`. Source — see API Requirements / Q3. Six categories at launch (Top Talent, Top Project, Top Project Leader, Best Manager, Signature 2025 - Creator, MVP).
- **Event config**: `{ startsAt: ISO-8601 string, venue (localised), liveStreamUrl? }`. Source — see Q2. Single record (singleton).
- **Notification** (auth-only): `{ id, message (localised), createdAt, read }`. Source — see API Requirements.
- **Locale preference** (existing from Login feature): `vi` | `en`, persisted in `saa_locale` cookie.

---

## API Dependencies

| Endpoint                          | Method | Purpose                                                                                                                                  | Status (predicted) |
| --------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `getUser()` via Supabase SSR      | (server) | Gate auth-only header items + admin entry                                                                                                | Existing           |
| `/api/event/config` OR env var    | GET    | Returns ISO-8601 event datetime + venue + live-stream URL. Drives countdown + event info                                                  | New (Q2)           |
| `/api/awards`                     | GET    | Returns the 6 award categories with `id`, `slug`, `name`, `shortDescription`, `thumbnail`                                                  | New (Q3)           |
| `/api/notifications/unread-count` | GET    | Drives bell badge presence (auth-only)                                                                                                   | New                |
| `/api/notifications`              | GET    | List notifications when bell panel opens (auth-only); paginated                                                                           | New                |
| Supabase signOut Server Action    | (server) | Clear session and redirect to `/login`                                                                                                  | New                |
| `/api/kudos/promo`                | GET    | (Optional) Localised copy + image for the Sun* Kudos promo block — could just be a static i18n string                                     | Predicted          |

> All endpoints are predictions based on observed component behavior. Final endpoint shapes are confirmed during `momorph.apispecs`.

---

## State Management

- **Server-rendered (Server Component)**: hero copy, event info text, awards grid, Root Further intro, footer copyright, header skeleton, the auth-gate decision (whether to render bell + account icons).
- **Local component state**:
  - `Countdown` Client Component: `{ now: number, target: number }`; ticks every minute via `setInterval` (cleared on unmount). Past-event branch derived from `now > target`.
  - `LanguageSwitcher` (existing): `isOpen: boolean`, `focusedIndex` (per the §V baseline).
  - `AccountMenu` Client Component: `isOpen: boolean`, focus-return ref to the trigger.
  - `NotificationPanel` Client Component: `isOpen: boolean`, `notifications: Notification[]`, `loading`, `error`.
  - `FloatingWidget` Client Component: `isOpen: boolean`.
- **Global / app state**:
  - **Authenticated session**: managed by Supabase Auth + `@supabase/ssr` (existing).
  - **Locale preference**: `saa_locale` cookie (existing).
- **Caching / invalidation**:
  - `/api/awards` and `/api/event/config` are heavily cacheable (rare changes); use `fetch` with `next: { revalidate: 3600 }` or static export.
  - `/api/notifications/unread-count` is per-user, per-session; do NOT cache.
  - On sign-out, all auth-derived caches MUST be invalidated.
- **Optimistic updates**: not applicable on this screen (no user-submitted writes from the homepage itself).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Homepage reaches First Contentful Paint < 1.5s at the 75th percentile on broadband (Web Vitals).
- **SC-002**: 100% of public visits to `/` render the page successfully without auth (no redirect to `/login`).
- **SC-003**: Countdown error rate (e.g., displaying `NaN` or crashing on bad config) MUST be 0 in production (validated via Sentry / equivalent).
- **SC-004**: Award-card click-through rate to Awards Information sections is tracked (analytics event below) — baseline established in the first month.
- **SC-005**: Zero accessibility violations of WCAG 2.1 AA on the Homepage as reported by automated audits (axe / Lighthouse), measured for both authenticated and unauthenticated states.

---

## Out of Scope

- The Awards Information page itself (a separate screen).
- The Sun* Kudos page itself (a separate screen).
- The Profile page (account-menu destination).
- The Admin Dashboard (account-menu destination, admin-only).
- The notifications back-end implementation (just the bell affordance + panel UI here).
- The floating widget's quick-action set (the menu opens; the actions themselves are out of frame).
- The `Tiêu chuẩn chung` destination page.
- Real-time notification updates (polling / WebSocket / Supabase Realtime) — initial release is fetch-on-mount.
- Server-side language detection from `Accept-Language` (initial release uses default `vi` + user-selected override only — same policy as Login).
- Visual / CSS specification — handled at implementation time via `query_section` and `get_node` against the Node IDs in this spec.
- Asset preparation (key visual artwork, award card thumbnails, Kudos image, logo, icons) — handled at implementation time via `list_media_nodes` / `get_media_files`.

---

## Dependencies

- [x] Constitution document exists (`.momorph/constitution.md`) — Next.js App Router + Supabase Auth + Tailwind constraints applied.
- [x] Login feature shipped — provides Supabase SSR helpers, middleware, i18n scaffold, language switcher.
- [ ] API specifications available (`.momorph/contexts/api-docs.yaml`) — to be produced by `momorph.apispecs`.
- [ ] Database design completed (`.momorph/contexts/database-schema.sql`) — to be produced by `momorph.database`. Adds `awards`, `event_config`, `notifications` tables (predicted).
- [x] Screen flow updated (`.momorph/contexts/SCREENFLOW.md` and `.momorph/contexts/screen_specs/homepage-saa.md`).
- [ ] Awards Information screen specified (this Homepage links to it via `#<slug>` anchors; the destination must implement the matching anchors).
- [ ] Sun* Kudos screen specified.
- [ ] Profile and Admin Dashboard screens specified (account-menu targets).

---

## Clarification Needed

The following items could not be resolved from the design source, screen flow, test cases, or existing project documentation. They MUST be answered before this spec is considered ready for `momorph.plan`.

**Business Logic / Auth:**
- **Q1**: Unauthenticated visitors at `/` — should the header swap the bell/avatar for a `Sign in` affordance, or hide them entirely? Test ID-0 says "Homepage displayed successfully with all public content" (implying visible and functional) but doesn't specify whether sign-in re-entry is exposed here.
- **Q2**: Event datetime source — test case ID-56 mentions an environment variable, but a runtime `/api/event/config` endpoint is more flexible (admins could update without redeploys). Which is canonical? If env var, the value is build-time and this can stay a static Server Component; if API, the page becomes dynamic.
- **Q3**: Awards data source — are the 6 categories stored in a database table (admin-editable) or hard-coded as a content-management-light approach (e.g., a `lib/content/awards.ts` constant)? This drives whether a `/api/awards` endpoint exists.

**Data / Validation:**
- **Q4**: Floating widget action set — what are the quick actions? Figma shows a pen icon and an SAA-logo icon, hinting at "Write a Kudos" + "Awards rules" but the menu itself is not in the frame.
- **Q5**: `Tiêu chuẩn chung` (footer item 7.5) destination — is this a standalone page (`/standards`?), an anchor on Awards Information, or a PDF download?
- **Q6**: Award category slugs — are kebab-case slugs (`top-talent`, `top-project`, etc.) confirmed by the Awards Information page, or do they differ? Slug mismatches between the homepage cards and the Awards Information anchors would silently break navigation.

**Technical:**
- **Q7**: Notification freshness — is the bell badge updated only on page load (mount-time fetch), or via real-time subscription (Supabase Realtime / SSE)? The latter is heavier infra but gives a better UX.
- **Q8**: Account menu's `Admin Dashboard` route — does this destination exist as a Next.js route in this codebase, or is it an external URL?
- **Q9**: Sign-out flow — clicking `Sign out` should call a Server Action that invokes `supabase.auth.signOut()` and `redirect('/login')`. Confirm this is the intended UX (versus, say, redirecting to `/` after sign-out).
- **Q10**: Admin role source — is `role` carried on the Supabase `auth.users.user_metadata`, on the `profiles` table, or computed from a third source (e.g., a Sun* directory integration)? This drives the role check in TR-002.
- **Q11**: A1.2 `About SAA 2025` click on `/` — does it scroll to the top, or does it scroll to a named "About SAA 2025" section (which would imply the homepage has a section anchor like `#about-saa-2025`)? Test case ID-20's "or" wording leaves this open.
- **Q12**: Notification badge content — numeric unread count or plain dot? Affects the `/api/notifications/unread-count` response shape.
- **Q13**: Floating widget on small viewports — visible (but smaller), hidden, or relocated? The current frame only shows desktop layout.
- **Q14**: Countdown tick alignment — wall-clock-minute (every visitor sees the same value at the same time, requires `setInterval` aligned to the next minute boundary) or 60s-offset-from-mount (simpler, but drifts between visitors)?
- **Q15**: Award card descriptions for C2.2–C2.6 — are the short descriptions stored alongside the categories (then served by `/api/awards` or a static `lib/content/awards.ts`), or pulled from the CMS that powers the Awards Information page? Card C2.1's description is documented in the Figma data (`Vinh danh top cá nhân xuất sắc trên mọi phương diện`); the others are blank in the design source.
- **Q16**: Footer copyright year — hardcoded `2025` (the gala year, matching the Figma) or `{currentYear}` interpolation (which is what the Login footer currently does, rendering `2026` today)? Recommend hardcoding `2025` for both screens to match the design.
- **Q17**: Profile route name — currently spec assumes `/profile` (used in the active-state match rule). Confirm this path or pick the canonical route (e.g., `/me`, `/account/profile`, etc.). The Profile screen itself is out of scope here, but the route name affects the active-link match policy on the header.
- **Q18**: Downstream route names — this spec asserts `/awards-information` (header link, footer link, hero CTA, award-card hash navigation) and `/sun-kudos` (header link, footer link, hero CTA, Kudos `Chi tiết` button) as the routes for the matching screens. These routes are owned by their own specs (Awards Information, Sun* Kudos) which haven't been written yet. If those screens choose different paths (e.g., `/awards`, `/kudos`), every link from the Homepage breaks silently. Recommend either confirming the names now, OR centralising them in a `lib/routes.ts` constant so all four call sites stay in sync.

---

## Notes

- The screenflow agent (run as a sub-step of this specify command) updated `.momorph/contexts/SCREENFLOW.md` and created `.momorph/contexts/screen_specs/homepage-saa.md`. The detailed per-screen file there is the authoritative navigation reference; this spec focuses on behavior, data, and API contracts.
- 60+ test cases for this frame (`get_frame_test_cases` returned id 613) have been incorporated into the acceptance scenarios above (auth-mode rendering, countdown behaviour incl. zero-state and invalid datetime, language switching, awards-grid responsive layout, navigation paths, hover states, account menu role gating).
- The Homepage is the resolution of the Login spec's **Q1** (post-login destination route) — answer: `/`. This spec confirms `/` is also the public landing page for unauthenticated visitors, so the auth middleware allow-list (currently `{ '/login', '/auth/callback' }`) MUST be extended to include `/`.
- The `LanguageSwitcher` Client Component already shipped for the Login feature is reused here. When implementing this screen, that component should move from `app/(auth)/login/language-switcher.tsx` to a shared location (likely `components/layout/language-switcher.tsx` or `components/ui/language-switcher.tsx`).
- All Node IDs above are stable references for implementation; implementers fetch styles and assets on demand and SHOULD NOT re-derive them from this spec.
