# Feature Specification: Sun* Kudos — Live Board

**Frame ID**: `MaZUn5xHXZ`
**Frame Name**: `Sun* Kudos - Live board`
**File Key**: `9ypp4enmFmdK3YAFJLIu6C`
**Figma Node ID (root)**: `2940:13431`
**Created**: 2026-05-11
**Status**: Draft

---

## Overview

The **Sun\* Kudos Live Board** is the recognition surface of the SAA 2025 program. It lets any Sun\* employee publicly thank a colleague (a "Kudos"), browse the top-liked Kudos of the event, see a live spotlight of every recipient, scroll the full Kudos feed, and track their own give/receive/heart/secret-box stats. The board is the **landing screen for the Sun\* Kudos product** and is reachable from the Homepage SAA's `ABOUT KUDOS` CTA / header / footer / Kudos promo, and from the Awards Information page's header / footer / Kudos promo.

The screen has five major regions (top → bottom, in DOM order):

1. **Global header** (shared with Homepage SAA / Awards Information) — logo, primary nav, language switcher, notification bell, account menu.
2. **A — KV Kudos banner + dual-CTA row** — hero with the title `Hệ thống ghi nhận và cảm ơn` plus the `Button chuc nang` row (`2940:13448`) holding two pill CTAs side-by-side: a write-Kudos pill (`A.1`, `2940:13449`) that opens the send-Kudos dialog, and a `Tìm kiếm profile Sunner` pill (`A.2`, `2940:13450`) that opens the user-search overlay (server-backed via `GET /api/users/search`).
3. **B — Highlight Kudos + Spotlight board** — top-5 most-liked Kudos in a carousel, plus an interactive name-cloud of every recipient (the Spotlight) with a live activity ticker (`HH:MMPM <Sunner> đã nhận được một Kudos mới`) and an inline `Tìm kiếm sunner` input that filters the on-canvas Spotlight nodes client-side; the Highlight Kudos carousel and the All Kudos feed share the same Hashtag / Phòng ban filter pair.
4. **C — All Kudos feed** — incremental list of every Kudos card with a manual `Load more` button at the bottom (resolved Q7 revamp 2026-05-12).
5. **D — Sidebar** — personal stats (Kudos received/sent, hearts, secret boxes opened/unopened), `Mở quà` button, and the `D.3` "10 SUNNER NHẬN QUÀ MỚI NHẤT" leaderboard. The `D` design item description also names a second "10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT" rank-up leaderboard, but no `D.2` node is present in the current frame tree — see **Q13**.
6. **Global footer** (copyright `Bản quyền thuộc về Sun* © 2025`).

**Target users**:
- Sun\* employees authenticated via Google OAuth — the sole intended audience. They get full read + write access (send Kudos, like, copy link, open secret box, view stats).
- Unauthenticated visitors who reach `/kudos` are **redirected to `/login`** by the middleware auth gate — same convention as Awards Information (test case ID-1). The board itself is never rendered to anonymous traffic; per-action gating is not used.

**Business context**: The Live Board is the centrepiece of the Sun\* Kudos product line, sister to the Awards programme. It celebrates peer recognition, drives engagement throughout the event (the carousel + spotlight surface activity), and creates a reward loop (hearts and Secret Boxes). Liking a Kudos earns the original sender +1 heart (or +2 on admin-configured "special days") — heart counts feed into rankings and Secret Box rewards.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Send a new Kudos (Priority: P1)

A signed-in Sunner clicks the "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?" input below the banner, the **send-Kudos dialog** opens, they compose a message (and pick a recipient, hashtags, attachments — covered by the dialog spec, out of this frame's scope), and on submit the Kudos is persisted and appears in the All Kudos feed.

**Why this priority**: The Live Board's primary job-to-be-done is enabling recognition. Without sending, the board is read-only and the product has no content.

**Independent Test**: As a signed-in user, click the pill input at the top of the board → the send-Kudos dialog opens. Type a valid kudos message → submit → verify the new Kudos appears as the first card in the **All Kudos** feed (C section) and the dialog closes.

**Acceptance Scenarios**:

1. **Given** an authenticated user on the board, **When** the user clicks the `A.1` input (`Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?`), **Then** the send-Kudos dialog opens (target dialog frame is out-of-scope for this spec — render whatever dialog is wired up to `A.1_Button ghi nhận`).
2. **Given** the dialog is open with an empty message, **When** the user attempts to submit, **Then** the submit is blocked and the submit button is disabled (test case `f183a3e4-249b-4db2-9380-131408583c10`).
3. **Given** the dialog is open with a valid message, **When** the user submits, **Then** the Kudos is persisted server-side (`POST /api/kudos`) and the All Kudos feed renders the new entry at the top of the list (test case `ca8f60b3-3e33-4623-8349-dbb96ebaee82`).
4. **Given** an unauthenticated request reaches `/kudos`, **Then** middleware redirects to `/login` before the board is ever rendered — the input (and every other interactive element) is unreachable from anonymous sessions.
5. **Given** the input is shown on initial page load, **Then** the placeholder displays the Vietnamese copy `Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?` (test case `b35d40c1-84c2-48e2-99d7-188c2b6e4261`) and the left pencil icon is visible (test case `0578e8ef-aec5-4772-94ac-154f0009c18c`).

---

### User Story 2 — Browse the Highlight Kudos carousel (Priority: P1)

A user views the top-5 most-liked Kudos of the event in a carousel and can scroll backward/forward, with the page indicator (e.g. `2/5`) updating accordingly.

**Why this priority**: Highlight Kudos is the "what's hot" entry-point to the screen; it draws the eye to the most-engaged-with content and provides the social proof that drives further engagement (and likes).

**Independent Test**: On page load, verify the carousel renders the **top 5** Kudos cards (server-ranked by like count). The active card is visually prominent in the centre; flanking cards are faded. Click the `Next` arrow → the carousel advances and the indicator updates to `2/5`; on slide 5 the `Next` arrow is disabled. Click `Prev` → mirror behaviour at slide 1.

**Acceptance Scenarios**:

1. **Given** Highlight Kudos has ≥1 entry, **When** the section renders, **Then** **up to** 5 Kudos cards are shown with the most-liked card centred and inactive cards faded (test case `86092c3a-e230-4741-bcb3-48346c8ac132`).
2. **Given** the carousel is on slide 1, **When** the user clicks `B.2.1_Button lùi` (Prev), **Then** nothing happens — the Prev arrow is disabled (test case `81446f61-8109-4cca-866d-97374d132b0f`).
3. **Given** the carousel is on slide 5, **When** the user clicks `B.2.2_Button tiến` (Next), **Then** nothing happens — the Next arrow is disabled (same test case).
4. **Given** the carousel is on slide `n` where `1 < n < 5`, **When** the user clicks Next or Prev, **Then** the carousel advances/retreats by one and the `B.5.2_số trang` indicator updates to `n+1/5` or `n-1/5`.
5. **Given** Highlight Kudos has zero entries (event opening day), **When** the section renders, **Then** the carousel either hides or shows an empty state — implementation pulls the empty-state copy from the dialog/spotlight conventions (see Q2).
6. **Given** the page is loaded, **When** the user clicks a card's `Xem chi tiết` link, **Then** the system navigates to that Kudos' detail page (test case `31693bb7-b22e-4874-9dae-378b2dcd1f9b`).

---

### User Story 3 — Filter Highlight + All Kudos by Hashtag or Phòng ban (Priority: P1)

A user clicks the `Hashtag` button (or `Phòng ban` button) to open a dropdown of available tags / departments (sourced live from the database), selects one, and **both** the Highlight Kudos carousel AND the All Kudos feed re-render filtered to that tag / department. Clearing the filter restores the full lists.

**Why this priority**: Filters are the primary way to slice the volume of content during an event. Per the Figma description, the filter applies to **both** Highlight and All Kudos simultaneously — they share filter state.

**Independent Test**: From `/kudos`, click `B.1.1_ButtonHashtag` → a dropdown of hashtags opens (linked frame `1002:13013` per the design). Select `#Dedicated` → verify the Highlight carousel re-ranks to top-5 Dedicated Kudos and the All Kudos feed shows only Dedicated Kudos. Clear the filter (deselect / "All") → both lists restore. Repeat with `B.1.2_Button Phong ban` (linked frame `721:5684`).

**Acceptance Scenarios**:

1. **Given** the Hashtag dropdown is closed, **When** the user clicks the `Hashtag` button, **Then** the hashtag-picker dropdown opens (test case `0e56cacb-fbc4-4b15-9a92-dd865a6d545d`).
2. **Given** the Hashtag dropdown is open with hashtags loaded from the database, **When** the user selects a hashtag, **Then** the Highlight carousel and the All Kudos feed both re-fetch / re-render to display only Kudos containing that hashtag.
3. **Given** a Hashtag filter is active, **When** the user clears it, **Then** both lists return to the unfiltered view; if the filtered result is empty, both lists show their respective empty-state messages (US10 + test case `926d92a5-ab21-4027-9177-1d9e087f9c0f`).
4. **Given** the Phòng ban dropdown is closed, **When** the user clicks `Phòng ban`, **Then** the department-picker opens (test case `159fed13-4827-4496-8d67-b3516d4a6cdc`).
5. **Given** Both `Hashtag` and `Phòng ban` filters can be active, **When** both are active, **Then** the lists show Kudos that match **both** filters (logical AND) — to be confirmed (see Q3).
6. **Given** a Kudos card displays its hashtags (`B.4.3` / `C.3.7`), **When** the user clicks one of those tags, **Then** the Hashtag filter is **set** to that tag and both lists re-render accordingly (test case `d01729d4-e2cb-426c-9425-31f1db7bc214`).
7. **Given** a filter is selected, **When** the dropdown is closed, **Then** the filter button shows its active visual state with the selected value as its label (test case `b03a3b4e-cbe1-4a70-841c-3752fc05b8b8`).

---

### User Story 4 — Like / Unlike a Kudos (Priority: P1)

A user clicks the heart icon on a Kudos card to toggle their like. Liking increments the public count and the sender's heart balance; unliking decrements both. A sender cannot like their own Kudos. A user can only like a given Kudos once.

**Why this priority**: Hearts drive the entire ranking/ordering of Highlight Kudos and feed into Secret-Box reward eligibility. They are the core engagement loop.

**Independent Test**: Sign in as user A. Find a Kudos sent by user B. The heart is grey. Click it → the heart turns red and the count increments by 1. Click again → the heart returns to grey and the count decrements by 1. Find a Kudos sent by user A → verify the heart is disabled and cannot be toggled.

**Acceptance Scenarios**:

1. **Given** the user is viewing a Kudos card they did **not** send, **When** the user clicks the heart icon, **Then** the heart toggles state, the displayed like count increments (or decrements on a second click), and the sender's heart balance updates by +1 / -1 server-side (test cases `7a7ec63e-be1a-40eb-b379-f96d77d7780d`, `91e102ba-d28f-46f5-ab90-f0752b173019`).
2. **Given** the user is viewing a Kudos **they** sent, **When** the heart is rendered, **Then** the heart is disabled and clicking it does nothing (test case `63645b03-c4ed-420a-9cf3-549fad9ace84`).
3. **Given** the user has already liked a Kudos in a prior session, **When** the page renders, **Then** the heart is in the "active" (red) state.
4. **Given** a Kudos was posted on an admin-configured "special day", **When** another user likes it, **Then** the sender's heart balance increments by **2** (instead of 1) (test case `31936b72-9c0f-4e01-b022-cd8e22a18677`).
5. **Given** the page-wide middleware auth gate, **Then** an unauthenticated visitor never reaches a Kudos card to click the heart — they're redirected to `/login` first.
6. **Given** the heart state has been toggled, **When** the user navigates away and returns, **Then** the new state persists (the toggle is server-backed, not local-only).

> **Bookkeeping note**: special-day vs. normal likes must be **distinguishable** in the data so that an unlike refunds the correct number of hearts (per the database note on `C.4.1`: *"Cần phân biệt lượt thả tim bình thường và lượt thả tim đặc biệt …"*). Naïvely decrementing by 1 on every unlike will desync the heart balance after special-day events.

---

### User Story 5 — Copy a Kudos share link (Priority: P2)

A user clicks `Copy Link` on a Kudos card, the canonical URL of that Kudos is written to the clipboard, and a toast `Link copied — ready to share!` confirms the action.

**Why this priority**: Sharing Kudos out-of-band (Slack, email, etc.) is a soft growth lever — useful but not blocking.

**Independent Test**: On any Kudos card (Highlight or All Kudos), click `Copy Link` → paste from the clipboard into a text field → verify the URL is the public detail URL of that specific Kudos. Verify the toast appears with the exact copy and auto-dismisses.

**Acceptance Scenarios**:

1. **Given** a Kudos card is rendered, **When** the user clicks `Copy Link`, **Then** the Kudos' canonical URL is written to the clipboard and the toast `Link copied — ready to share!` is displayed (test case `0adfd7ce-be03-4c4a-b8ae-27fde904d17f`).
2. **Given** the browser's clipboard API is unavailable (older browser / blocked permission), **When** the user clicks `Copy Link`, **Then** the system shows a fallback error toast and does NOT silently no-op (see Q4 for exact copy).
3. **Given** the toast is displayed, **When** ~3 seconds pass, **Then** the toast auto-dismisses without user interaction.

---

### User Story 6 — Open a Kudos detail (Priority: P1)

A user clicks `Xem chi tiết` on a Highlight card, or clicks the body of a Kudos card in the All Kudos feed, or clicks a node in the Spotlight word cloud, and lands on the **Kudos detail page** for that specific Kudos.

**Why this priority**: Detail navigation is the bridge into the rest of the Kudos product (full Kudos view, full image gallery, comment-style affordances — out of this frame's scope).

**Independent Test**: From the Highlight carousel, click any card's `Xem chi tiết` link → verify the URL transitions to `/kudos/:id` (or equivalent). Return → click the body of any All Kudos card → verify the same navigation. Return → click any name in the Spotlight word cloud → verify the same navigation.

**Acceptance Scenarios**:

1. **Given** the user is on a Highlight Kudos card, **When** the user clicks `Xem chi tiết` (per `B.4.4_Action`), **Then** the browser navigates to that Kudos' detail page (test case `8c0d1781-6605-44e7-97ec-5661c19d7ccc`).
2. **Given** the user is on an All Kudos card, **When** the user clicks the body of the card (per `C.3.5_Content` / `C.2_Danh sách lời cảm ơn`), **Then** the browser navigates to that Kudos' detail page.
3. **Given** the user is on the Spotlight board, **When** the user clicks a recipient name node, **Then** the browser navigates to that Kudos' detail page (test case `33ca8f8a-4500-434e-bbd1-9ed30ba6f568`).
4. **Given** an unauthenticated visitor performs any of the above clicks, **Then** the system redirects to `/login` (test case `71b3ef43-7247-48c7-9dde-8d9d4fd1e369`).

---

### User Story 7 — Open a user profile from a Kudos card or leaderboard (Priority: P2)

Clicking any sender / recipient avatar or name (in a Highlight card, an All Kudos card, the sidebar leaderboards, or a Spotlight tooltip) opens that user's profile page. Hovering shows a profile preview.

**Why this priority**: Profile navigation is supporting context — not the primary task but expected per the test cases.

**Independent Test**: On a Highlight Kudos card, click the sender avatar → profile page opens. Click the recipient name → profile page opens. Hover either → a profile preview popover appears (linked frame `721:5827`).

**Acceptance Scenarios**:

1. **Given** the user clicks `B.3.2_Thông tin người gửi` (sender info) on a Kudos card, **Then** the sender's profile page opens (test case `2cd77a0c-05c5-48fe-a0fe-e5c9d3fc5cec`).
2. **Given** the user clicks `B.3.6_Thông tin người nhận` (recipient info), **Then** the recipient's profile page opens (test case `630f42a3-90c8-4d36-a50e-50883369a6c1`).
3. **Given** the user hovers a sender / recipient avatar or name, **When** the hover delay elapses, **Then** the profile-preview popover (frame `721:5827`) is rendered with the user's avatar, name, department, and rank info.
4. **Given** the user hovers a sender / recipient `số hoa thị` (star count) badge, **When** the hover delay elapses, **Then** a tooltip is shown explaining the star-level logic per `B.3.2` / `B.3.6` descriptions:
   - 1 star: ≥10 Kudos received
   - 2 stars: ≥20 Kudos received
   - 3 stars: ≥50 Kudos received
   - (Additional levels TBD — see Q5)
5. **Given** the user clicks an avatar in `D.3_10 SUNNER nhận quà` (sidebar leaderboard), **Then** the profile page opens (test case `6b1e2359-9ff1-46c7-8d27-e827a3cdb7f6`).

---

### User Story 8 — Explore the Spotlight board (Priority: P2)

The Spotlight is an interactive name-cloud of every Kudos recipient in the system, accompanied by an activity ticker that surfaces the most recent Kudos events. The user can pan/zoom (via the `B.7.2_Pan zoom` icon button or mouse), hover a node to see a tooltip (name + time received Kudos), click a node to open the corresponding Kudos detail, watch the activity ticker, and filter the Spotlight nodes in place by typing in the `B.7.3_Tìm kiếm sunner` input.

**Why this priority**: Spotlight is a marquee visualisation — high engagement value, but the screen still works without it; the All Kudos list covers the same data textually.

**Independent Test**: On page load, verify `B.7.1` shows `388 KUDOS` (or the live total queried from DB). Verify the canvas renders names as nodes. Click `B.7.2` → pan/zoom toggles. Hover any node → tooltip with name + Kudos time. Click a node → Kudos detail opens. Verify the activity ticker streams entries in the format `HH:MMPM <Sunner> đã nhận được một Kudos mới` as new Kudos are sent. Type a name into the search bar → matching nodes are highlighted (or the canvas pans to them — see **Q6**). Type `>100 chars` → input is rejected with a validation error (test case `9e689933-2c0b-4b85-b13e-b3f7832e98ce`).

**Acceptance Scenarios**:

1. **Given** the Spotlight section is on screen, **When** the data has loaded, **Then** the total `<N> KUDOS` label shows the live total from the database, and the canvas renders recipient names as interactive nodes (test cases `ddf67e52-ad09-458e-a9e0-2e0ce086aee3`, `d035e3b8-5346-41f2-b33d-78d7b09a1f85`).
2. **Given** the spotlight is loading, **When** the user opens the section, **Then** a loading indicator is shown until data arrives.
3. **Given** the spotlight has zero recipients, **When** the section renders, **Then** an empty state is shown (copy TBD — re-use `Hiện tại chưa có Kudos nào.` or a Spotlight-specific message — see **Q2**).
4. **Given** the user hovers a node, **When** the hover delay elapses, **Then** a tooltip shows the recipient name and the time of their most-recent Kudos.
5. **Given** the user clicks a node, **Then** the system navigates to the corresponding Kudos detail page.
6. **Given** the user clicks `B.7.2_Pan zoom`, **Then** the spotlight toggles between pan-mode and zoom-mode (test case `cac4b7a3-df74-4f18-a15a-408fc9d7414a`).
7. **Given** the user types in `B.7.3_Tìm kiếm sunner`, **When** the text length is `≤100`, **Then** the Spotlight nodes are filtered **in place on the canvas** (matching names highlighted, others dimmed) — **no API call is made** (resolved per Q14). **When** the text length is `>100`, **Then** the input shows a validation error and the filter does not run (test case `9e689933-2c0b-4b85-b13e-b3f7832e98ce`).
8. **Given** the search input is empty and the user submits, **Then** the system shows a "required" validation message and does not filter (same test case).
9. **Given** the search input placeholder is rendered, **Then** it reads `Tìm kiếm` (test cases `1ce82447-f8ce-48cf-bc63-afb08c276a20`, `d3877e54-f919-4af8-9b05-d9920fd04b32`).
10. **Given** the user clears `B.7.3`, **Then** all Spotlight nodes restore to their full visibility.
11. **Given** the Spotlight section is visible on page load, **Then** the activity ticker renders the most recent N rows from `GET /api/kudos/activity` in the format `HH:MMPM <Sunner> đã nhận được một Kudos mới`, newest at the top.
12. **Given** the user returns to the tab after leaving (browser `visibilitychange` → `visible`), **Then** the page revalidates the activity ticker (and other server-cached lists — Highlight, All Kudos, stats, leaderboard) via the React Query `refetchOnWindowFocus` mechanism. No real-time channel is opened; new rows surface on the next focus or manual refresh.
13. **Given** the user clicks a manual "refresh" affordance on the Spotlight section (if shipped — see **Q15**), **Then** the activity ticker re-fetches and re-renders.
14. **Given** the activity ticker overflows its container, **When** new rows arrive on revalidation, **Then** the oldest visible rows are removed (FIFO) so the ticker height stays constant.
15. **Given** the activity ticker references a Kudos / Sunner that has since been deleted, **When** the row renders, **Then** the row degrades gracefully (avatar/name placeholder, or the row is suppressed) — never a broken link.
16. **Given** the activity ticker has not received any rows for a long period (e.g., overnight), **When** the section renders, **Then** the most recent rows from the historical feed are shown so the ticker is never visually empty (unless the system has zero Kudos at all, in which case the empty state from scenario 3 applies).

---

### User Story 9 — Browse the All Kudos feed (Priority: P1)

A user browses the All Kudos list, which loads an initial batch on page mount and exposes a **`Load more` button** at the bottom that appends the next batch on click. The pattern is "load more" (manual click only, no auto-trigger / IntersectionObserver), so it's keyboard- and reduced-motion-friendly out of the gate.

**Why this priority**: The All Kudos feed is the canonical browsing surface for every Kudos sent. It must support thousands of entries without paying the cost of a single page load.

**Independent Test**: On page load with ≥21 Kudos in the system (batch size 20), verify the first 20 Kudos render plus a `Load more` button. Click `Load more` → 20 additional cards append at the bottom, the button stays (or hides when all loaded). When all batches are loaded, the button disappears entirely (no "No more" sentinel). Verify the sidebar (`D`) scrolls independently (per `D` description: "Sidebar có scroll độc lập").

**Acceptance Scenarios**:

1. **Given** the All Kudos feed renders on page load, **When** the user clicks the `Load more` button, **Then** the next batch is fetched from `GET /api/kudos?page=N` and appended to the existing list without re-rendering the cards already on screen (test case `9dfda316-d4e0-4e30-a453-9733c8d22849`).
2. **Given** the user has loaded every batch (`items.length >= total`), **When** the feed renders, **Then** the `Load more` button is hidden.
3. **Given** the user changes a filter (Hashtag / Phòng ban / hashtag-chip click), **Then** the accumulator resets — only the first batch under the new filter is visible, the `Load more` button reappears if more batches exist, and the URL search-params reflect the new filter.
4. **Given** the system has zero Kudos (overall or under the active filter), **When** the feed renders, **Then** the empty-state message `Hiện tại chưa có Kudos nào.` is shown and the `Load more` button is hidden (test cases `9dfda316-d4e0-4e30-a453-9733c8d22849`, `926d92a5-ab21-4027-9177-1d9e087f9c0f`).
5. **Given** the feed is rendered, **When** the user scrolls the sidebar `D`, **Then** the sidebar scrolls **independently** of the main feed (its own scroll container).
6. **Given** an All Kudos card renders, **When** the user clicks any image thumbnail in `C.3.6_Image đính kèm`, **Then** the full-size image opens in a lightbox (test case `f9b68ffa-2c91-4dbc-9b89-12e3c398025c`).
7. **Given** an All Kudos card has more text than fits in 5 lines (`C.3.5_Content`), **When** it renders, **Then** the content is truncated with `…` and clicking the card opens the detail page (per `C.3.5` description).
8. **Given** an All Kudos card has more than 5 hashtags, **When** it renders, **Then** only 5 hashtags are shown on one line followed by `…` (per `B.4.3` / `C.3.7` descriptions).
9. **Given** the user clicks `Load more`, **When** the fetch is in flight, **Then** the button is disabled and shows a localised loading label (`Đang tải…` / `Loading…`); the previously-loaded cards stay visible.
10. **Given** the `GET /api/kudos` request fails (5xx / network), **When** the failure resolves, **Then** the button returns to its idle label and a localised error toast appears so the user can retry.

---

### User Story 10 — View personal stats and open a Secret Box (Priority: P2)

The sidebar (`D`) shows the signed-in user's overall stats (Kudos received, Kudos sent, hearts received, Secret Boxes opened, Secret Boxes unopened) and a `Mở quà` button that opens the Secret Box dialog.

**Why this priority**: Stats and Secret Box drive return visits and the reward loop, but the board still functions for browsing/sending without them.

**Independent Test**: As a signed-in user, verify `D.1_Thống kê tổng quat` renders 5 labelled values: `Số Kudos bạn nhận được`, `Số Kudos đã gửi`, `Số tim bạn nhận được`, `Số Secret Box bạn đã mở`, `Số Secret Box chưa mở`. Click `D.1.8_Button mở quà` → the Secret Box dialog opens (linked frame `1466:7676`). Unauthenticated traffic does not reach this screen (page-wide gate), so no "anonymous sidebar" rendering is required.

**Acceptance Scenarios**:

1. **Given** the user is authenticated, **When** the sidebar renders, **Then** all 5 stats display the user's live values (test cases `99ade8e6-516e-479f-b092-5a09d75a4e66`).
2. **Given** the user clicks `D.1.8_Button mở quà`, **Then** the Secret Box dialog opens (linked frame `1466:7676`, test case `43b54c29-1ff5-4f51-b500-e3d8f42d07b5`).
3. **Given** the page-wide middleware auth gate, **Then** the sidebar is only ever rendered to authenticated users — there is no "anonymous" view to design for.

---

### User Story 11 — Sidebar leaderboards (Priority: P3)

Below the stats, the sidebar shows leaderboard list(s). The `D` design item description names two: `10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT` (rank-ups) and `10 SUNNER NHẬN QUÀ MỚI NHẤT` (gift recipients, `D.3`). Only the second is present in the current Figma frame tree — the rank-up leaderboard's existence in v1 is gated on **Q13**. Each leaderboard lists 10 entries (avatar, name, small description). Clicking an entry opens that user's profile; hovering shows a preview.

**Why this priority**: Engagement amplifier; visually delightful but not on the critical path.

**Independent Test**: With ≥10 gift recipients in the database, verify `D.3` renders 10 list items. Click an item → profile page opens. Hover an item → profile preview appears. If the rank-up leaderboard (`D.2`) ships per Q13, repeat against ≥10 rank-up entries.

**Acceptance Scenarios**:

1. **Given** the `D.3` gift-recipients leaderboard has ≥10 entries, **When** the sidebar renders, **Then** the list shows exactly 10 list items (avatar + name + description) (test case `99ade8e6-516e-479f-b092-5a09d75a4e66`).
2. **Given** a leaderboard list is empty, **When** the sidebar renders, **Then** the empty-state message `Chưa có dữ liệu` is shown for that list (test case `d662780b-344f-48c2-a621-26384ddf60b1`).
3. **Given** the leaderboard list overflows its allotted height, **When** the user scrolls, **Then** the list scrolls within its container (per `D.3_10 SUNNER nhận quà` description: "Scroll: cho phép cuộn khi vượt chiều cao khung").
4. **Given** the rank-up leaderboard ships (Q13 resolves "in scope"), **When** the sidebar renders, **Then** it MUST behave identically to `D.3` (same row schema, same empty state, same independent scroll).

---

### User Story 12 — Header / footer global affordances (Priority: P2, shared with Homepage SAA & Awards Information)

The Kudos Live Board uses the same global header (logo, primary nav, language switcher, notification bell, account menu) and footer (copyright) as Homepage SAA and Awards Information. The `Sun* Kudos` nav item is the **active** state when the user is on this screen.

**Why this priority**: Consistency requirement — the screen MUST reuse the existing shared header / footer / language / notification / account components and surface this screen as their active nav.

**Independent Test**: Land on the board → verify the `Sun* Kudos` nav item is rendered in selected state (per the conventions of `A1.2_Button-Selected state` from Homepage SAA spec). Click `About SAA 2025` → navigates to Homepage SAA. Click `Awards Information` → navigates to Awards Information. Click the bell / language / account icons → behaviour matches Homepage SAA US3/US4/US5.

**Acceptance Scenarios**:

1. **Given** the user is on `/kudos`, **When** the header renders, **Then** the `Sun* Kudos` nav item is in its **selected** state.
2. **Given** the user clicks `About SAA 2025` in the header, **Then** the browser navigates to Homepage SAA (`/`).
3. **Given** the user clicks `Awards Information` in the header, **Then** the browser navigates to Awards Information (`/awards`).
4. **Given** the user clicks the logo or the active `Sun* Kudos` link, **Then** the page scrolls to the top of the board (same-page anchor convention from Homepage SAA US2).
5. **Given** the user clicks the language switcher, bell, or account icon, **Then** the existing shared component behaviour applies (sign-out from the account menu redirects to `/login`).
6. **Given** the page renders, **Then** the footer shows `Bản quyền thuộc về Sun* © 2025` and the same primary nav links as Homepage SAA.

---

### User Story 13 — Search for a Sunner from the top CTA (Priority: P2)

A user clicks the `Tìm kiếm profile Sunner` pill CTA (`A.2`, `2940:13450`) sitting next to the write-Kudos pill, the user-search overlay opens, the user types a name, picks a Sunner from the matched list, and lands on that Sunner's profile page.

**Why this priority**: Direct profile navigation accelerates "find someone I want to thank or look at" — a sister flow to sending a Kudos. The same lookup can be done implicitly via the Spotlight (US8) but a dedicated top-of-page CTA shortens the path.

**Independent Test**: Click the second pill CTA (`A.2`) under the hero → the user-search overlay opens. Type the first three letters of a known Sunner's name → matches appear. Click a match → the browser navigates to `/users/:id` (or the equivalent profile route). Close the overlay → the page returns to its prior state.

**Acceptance Scenarios**:

1. **Given** the user is authenticated and the page is loaded, **When** the user clicks the `A.2_Tìm kiếm sunner` pill, **Then** the user-search overlay opens.
2. **Given** the search overlay is open, **When** the user types ≥1 character, **Then** a debounced request (`GET /api/users/search?q=…`) returns matching Sunners and they are listed in the overlay.
3. **Given** the overlay shows a list of matched Sunners, **When** the user clicks a row, **Then** the overlay closes and the browser navigates to that Sunner's profile page.
4. **Given** the search returns zero matches, **When** the overlay renders, **Then** an empty-state message is displayed (e.g., `Không tìm thấy Sunner phù hợp.` — exact copy TBD).
5. **Given** the user closes the overlay (click outside, Esc, dedicated close affordance), **Then** the overlay closes without navigation.
6. **Given** the page-wide middleware auth gate, **Then** an unauthenticated user is redirected to `/login` before reaching `A.2`; no per-action gate is needed.
7. **Given** `A.2` and `B.7.3` look the same but behave differently (see Resolutions: A.2 calls `/api/users/search` and shows results in an overlay; `B.7.3` filters the Spotlight nodes in place without an API call), **When** the user opens `A.2`, **Then** the overlay UX is its own contract — it does NOT mirror `B.7.3`.

---

### Edge Cases

- **Unauthenticated direct access to `/kudos`**: middleware auth gate redirects to `/login` before the board is rendered (resolved; same convention as Awards Information / test case `71b3ef43`).
- **Empty system on launch day**: zero Kudos and zero Spotlight nodes. Highlight carousel must hide or empty-state; All Kudos shows `Hiện tại chưa có Kudos nào.`; Spotlight shows an empty state; sidebar leaderboards show `Chưa có dữ liệu`; the `Ghi nhận` input remains the prominent CTA — the screen MUST still feel inviting, not broken.
- **Sender clicking heart on own Kudos**: heart is rendered disabled (`63645b03`).
- **Repeat-like spam**: per test case `91e102ba-d28f-46f5-ab90-f0752b173019` a user can only like a Kudos once — server-side dedup required (a unique constraint on `(user_id, kudos_id)` in the likes table).
- **Special-day likes**: per test case `31936b72-9c0f-4e01-b022-cd8e22a18677` and the `C.4.1` DB note, every like on a "special day" awards +2 hearts to the sender (configured by admin). When the user **unlikes**, the system MUST refund the same amount that was credited — store the credit amount per like row, do not assume 1.
- **Filter intersection**: if both Hashtag and Phòng ban filters are active, behaviour must be defined (AND vs OR) — see **Q3**. Default expectation: AND.
- **Hashtag from card click**: clicking a tag on a card SETS the Hashtag filter to that tag (per `B.4.3` / `C.3.7`) — does not toggle, does not append. Open: whether clicking the same tag again clears the filter — see **Q3**.
- **Search bar 100-char limit**: `B.7.3_Tìm kiếm sunner` rejects strings >100 chars (test case `9e689933`). The input MAY enforce this via `maxLength` HTML attribute, but the system MUST also validate on submit and show a localised error.
- **Clipboard API unavailable**: `Copy Link` MUST show a localised error toast rather than silently no-op (Q4).
- **Freshness model**: the board does NOT use Supabase Realtime in v1. New Kudos / likes / leaderboard changes surface on (a) initial page load, (b) tab-focus revalidation (`refetchOnWindowFocus`), and (c) explicit user actions (filter change, manual refresh affordance — see **Q15**). Optimistic local updates still apply for the heart toggle and "send Kudos" flows so the actor sees their own change instantly.
- **Locale handling**: every label sourced from Figma is in Vietnamese; the screen MUST support `vi` (default) and `en`. Hashtags and department names are **data** and stay as-is across locales.
- **Load-more boundaries**: the `Load more` button is hidden once `items.length >= total`. Pressing the button while a previous fetch is in flight is a no-op (the button is disabled during loading). A 5xx / network error returns the button to its idle state and surfaces a localised retry toast — the previously-loaded batches stay on screen.
- **Carousel < 5 entries**: if Highlight has 1–4 entries, the indicator must read `n/n`, both arrows disabled when only one card exists, etc.
- **Sidebar overflow**: the sidebar must support its own scroll container (per `D` description) so the leaderboards do not push the main feed.
- **Top search CTA opened with no auth**: not reachable — the page-wide gate redirects to `/login` before `A.2` is rendered.
- **Activity ticker references stale data**: if a ticker row points to a Kudos / user that has since been deleted, the row degrades gracefully (placeholder name + non-clickable, or the row is silently suppressed). Never a broken link.
- **Activity ticker idle**: if no new Kudos arrive for an extended period, the ticker keeps showing the most recent historical rows; it does not collapse to empty (unless the system has zero Kudos overall).
- **Second "rank-up" leaderboard (`D.2`)** described in the `D` design item (`10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT`) is **not present** in the current Figma frame tree (only `D.1` stats and `D.3` gift-recipients leaderboard are direct children of `D_Thống menu phải`). See **Q13** — decide whether to scope this leaderboard in or out for v1.
- **Search component overload**: `A.2` and `B.7.3` use the same Figma component (`186:2757`) but back **different experiences** — `A.2` opens a server-backed user-search overlay; `B.7.3` filters Spotlight nodes client-side. Implementation MUST NOT collapse them into one. The documented client-side validation (max 100 chars, non-empty submit) comes from `B.7.3`'s test case (`9e689933`); `A.2`'s overlay has no separately documented client-side validation, but its server endpoint (`/api/users/search`) enforces a 1–100 char `q` bound so the contract is consistent (resolved per Q14).

---

## UI/UX Requirements *(from Figma)*

### Screen Components

Each row references the Figma **Node ID** so the implementer can fetch CSS/asset details via `query_section`, `get_node`, or `list_media_nodes`. The screen also reuses the shared **Header** (`2940:13433`) and **Footer** (`2940:13522`) instances from Homepage SAA / Awards Information — those are documented in their respective spec files and only the high-level behaviour is captured here.

#### Section A — KV Kudos banner + dual-CTA row

| Node ID       | No.  | Component             | Type     | Behaviour                                                                                                                                                                                                                                                  |
| ------------- | ---- | --------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2940:13437`  | A    | `A_KV Kudos`          | FRAME    | Hero banner. Title `Hệ thống ghi nhận và cảm ơn` and the SAA 2025 KUDOS wordmark/logomark. **Read-only**.                                                                                                                                                  |
| `2940:13448`  | —    | `Button chuc nang`    | FRAME    | Layout container directly below the hero, holding the two pill CTAs (`A.1`, `A.2`) side-by-side. Non-interactive container.                                                                                                                                  |
| `2940:13449`  | A.1  | `A.1_Button ghi nhận` | INSTANCE | Pill-shaped text input (component `186:2757`) with placeholder `Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?` and a left pencil icon. **Click** opens the **send-Kudos dialog** (out-of-scope frame). Auth-required: unauthenticated click → redirect to `/login`. Required string. |
| `2940:13450`  | A.2  | `Tìm kiếm sunner`     | INSTANCE | Pill-shaped search CTA (same component `186:2757` as `A.1`) labelled `Tìm kiếm profile Sunner` with a left magnifier icon. **Click** opens the **user-search overlay** (a `Dropdown search user`-style overlay; out-of-scope frame). The overlay calls `GET /api/users/search?q=…` (debounced) and lists matches; selecting a Sunner navigates to that user's profile. This is a **server-backed directory search** — distinct from `B.7.3`, which is a client-side filter of already-loaded Spotlight nodes (resolved per Q14). (Note: not present in the `list_design_items` dump — sourced from `get_overview` + screenflow detail file.) |

#### Section B — Highlight Kudos + filters + Spotlight

| Node ID                              | No.    | Component                  | Type     | Behaviour                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------ | ------ | -------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2940:13451`                         | B      | `B_Highlight`              | FRAME    | Container for header + filters + carousel.                                                                                                                                                                                                                                                                                             |
| `2940:13452`                         | B.1    | `B.1_header`               | FRAME    | Subtitle `Sun* Annual Awards 2025` + title `HIGHLIGHT KUDOS` + filter row.                                                                                                                                                                                                                                                              |
| `2940:13459`                         | B.1.1  | `B.1.1_ButtonHashtag`      | INSTANCE | Hashtag filter button. **Click** opens dropdown (linked frame `1002:13013`). Selecting a hashtag sets the Hashtag filter; clearing returns to all.                                                                                                                                                                                       |
| `2940:13460`                         | B.1.2  | `B.1.2_Button Phong ban`   | INSTANCE | Phòng ban filter button. **Click** opens dropdown (linked frame `721:5684`). Same selection/clear behaviour as B.1.1.                                                                                                                                                                                                                    |
| `2940:13461`                         | B.2    | `B.2_HIGHLIGHT KUDOS`      | GROUP    | Carousel of top-5 most-liked Kudos. Active card centred, flanking cards faded.                                                                                                                                                                                                                                                          |
| `2940:13463`                         | B.2.3  | `B.2.3_content HIghlight`  | FRAME    | The 5 card slots.                                                                                                                                                                                                                                                                                                                       |
| `2940:13465`                         | B.3    | `B.3_KUDO - Highlight`     | INSTANCE | Highlight Kudos card. Includes sender info, recipient info, timestamp, content (max 3 lines + `…`), hashtags (max 5 + `…`), heart, `Copy Link`, `Xem chi tiết`.                                                                                                                                                                          |
| `I2940:13465;335:9443;256:4734`      | B.3.1  | `B.3.1_Avatar người gửi`   | ELLIPSE  | Sender avatar (from Gmail). **Click** → sender profile. **Hover** → profile preview (linked frame `721:5827`).                                                                                                                                                                                                                            |
| `I2940:13465;335:9443;256:4737`      | B.3.2  | `B.3.2_Thông tin người gửi`| FRAME    | Sender display name + department + star count (`hoa thị`). **Click name** → profile. **Hover name** → preview. **Hover star** → tooltip with star-level logic (1 star ≥10 received Kudos, 2 ≥20, 3 ≥50, …).                                                                                                                                |
| `I2940:13465;335:9444`               | B.3.4  | `B.3.4_Icon mũi tên`       | FRAME    | Decorative arrow icon between sender and recipient. **Read-only**.                                                                                                                                                                                                                                                                       |
| `I2940:13465;335:9446;256:4734`      | B.3.5  | `B.3.5_Avatar người nhận`  | ELLIPSE  | Recipient avatar. Click → profile. Hover → preview.                                                                                                                                                                                                                                                                                       |
| `I2940:13465;335:9446;256:4737`      | B.3.6  | `B.3.6_Thông tin người nhận` | FRAME  | Recipient name + department + star count, same behaviour as B.3.2.                                                                                                                                                                                                                                                                       |
| `I2940:13465;335:9448`               | B.4    | `B.4_Nội dung lời cảm ơn`  | FRAME    | Card body — timestamp, content (3-line clamp), hashtag row.                                                                                                                                                                                                                                                                              |
| `I2940:13465;335:9449`               | B.4.1  | `B.4.1_Thời gian đăng`     | TEXT     | Timestamp `HH:mm - MM/DD/YYYY` (read-only).                                                                                                                                                                                                                                                                                              |
| `I2940:13465;335:9450`               | B.4.2  | `B.4.2_Nội dung`           | FRAME    | Kudos message text — 3-line clamp + `…`. **Click** → Kudos detail page.                                                                                                                                                                                                                                                                  |
| `I2940:13465;335:9458`               | B.4.3  | `B.4.3_Hashtag`            | FRAME    | Up to 5 hashtags inline; **click** a tag → set Hashtag filter to that tag and re-render both lists.                                                                                                                                                                                                                                       |
| `I2940:13465;335:9461`               | B.4.4  | `B.4.4_Action`             | FRAME    | Action bar: heart count + heart icon, `Copy Link`, `Xem chi tiết`.                                                                                                                                                                                                                                                                        |
| `2940:13468`                         | B.2.2  | `B.2.2_Button tiến`        | INSTANCE | Carousel "Next" arrow. Disabled on slide 5.                                                                                                                                                                                                                                                                                              |
| `2940:13470`                         | B.2.1  | `B.2.1_Button lùi`         | INSTANCE | Carousel "Prev" arrow. Disabled on slide 1.                                                                                                                                                                                                                                                                                              |
| `2940:13471`                         | B.5    | `B.5_slide`                | FRAME    | Bottom carousel control: prev arrow + `n/5` indicator + next arrow. (Same Prev/Next semantics duplicated here — bound to the same carousel state.)                                                                                                                                                                                       |
| `2940:13472`                         | B.5.1  | `B.5.1_Button lùi`         | INSTANCE | (Duplicate of B.2.1.)                                                                                                                                                                                                                                                                                                                    |
| `2940:13473`                         | B.5.2  | `B.5.2_số trang`           | TEXT     | Indicator `n/5`. Updates on slide change; not directly interactive.                                                                                                                                                                                                                                                                       |
| `2940:13474`                         | B.5.3  | `B.5.3_Button tiến`        | INSTANCE | (Duplicate of B.2.2.)                                                                                                                                                                                                                                                                                                                    |
| `2940:13476`                         | B.6    | `B.6_Header Giải thưởng`   | FRAME    | Spotlight section header: subtitle `Sun* Annual Awards 2025` + title `SPOTLIGHT BOARD`. **Read-only**.                                                                                                                                                                                                                                    |
| `2940:14174`                         | B.7    | `B.7_Spotlight`            | FRAME    | Interactive word-cloud of every Kudos recipient. Hover → tooltip (name + time). Click → Kudos detail. Loading + empty + interactive states required.                                                                                                                                                                                      |
| `3007:17482`                         | B.7.1  | `B.7.1_388 KUDOS`          | TEXT     | Live total Kudos count queried from DB (label format `<N> KUDOS`).                                                                                                                                                                                                                                                                       |
| `3007:17479`                         | B.7.2  | `B.7.2_Pan zoom`           | FRAME    | Pan/zoom toggle button. Click toggles mode. Hover tooltip `Pan/Zoom`.                                                                                                                                                                                                                                                                     |
| `2940:14833`                         | B.7.3  | `B.7.3_Tìm kiếm sunner`    | INSTANCE | Search input embedded in the Spotlight band (same component `186:2757` as `A.1` / `A.2`). Placeholder `Tìm kiếm`. Max 100 chars (`maxLength`); empty submit blocked with "required" message; `>100` submit blocked with a length-error message. Enter / click magnifier icon submits. Filters / highlights the Spotlight nodes **in place on the canvas** — **client-side only, no API call** (resolved per Q14). Matching node names are highlighted (the canvas may also auto-pan/zoom to the first match — see **Q6**); non-matching names are dimmed. Clearing the input restores all nodes. |
| `2940:14174` (descendants)           | —      | Activity ticker rows       | TEXT/GROUP | Inside `B.7_Spotlight` (descendants of `2940:14174`, depth ≥ 4 — not surfaced in the `maxDepth:3` overview or in `list_design_items`). List of recent Kudos events in the format `HH:MMPM <Sunner> đã nhận được một Kudos mới`, newest at the top. Backed by `GET /api/kudos/activity`; revalidates on tab focus and on manual refresh — no real-time channel in v1 (resolved per Q8). The ticker is `aria-live="polite"` with throttled announcements (max 1 per ~5 s) so screen-reader users are not flooded when a focus-revalidation surfaces many new rows at once. Visible row count is capped (FIFO). |

#### Section C — All Kudos feed

| Node ID                                  | No.   | Component             | Type     | Behaviour                                                                                                                                                                                                                                                                                                |
| ---------------------------------------- | ----- | --------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2940:13475`                             | C     | `C_All kudos`         | FRAME    | Section container.                                                                                                                                                                                                                                                                                       |
| `2940:14221`                             | C.1   | `C.1_Header Giải thưởng` | FRAME | Subtitle `Sun* Annual Awards 2025` + title `ALL KUDOS`. Read-only.                                                                                                                                                                                                                                       |
| `2940:13482`                             | C.2   | `C.2_Danh sách lời cảm ơn` | FRAME | The Kudos feed list. Empty state: `Hiện tại chưa có Kudos nào.`                                                                                                                                                                                                                                          |
| `3127:21871`                             | C.3   | `C.3_KUDO Post`       | INSTANCE | All-Kudos card (same data model as B.3 but full-width with image gallery + 5-line content clamp).                                                                                                                                                                                                        |
| `I3127:21871;256:4858`                   | C.3.1 | `C.3.1_Thông tin người gửi` | INSTANCE | Sender info block — same behaviour as B.3.2.                                                                                                                                                                                                                                                       |
| `I3127:21871;256:5161`                   | C.3.2 | `C.3.2_Icon sent`     | FRAME    | Decorative "sent" status icon. Non-interactive.                                                                                                                                                                                                                                                          |
| `I3127:21871;256:4860`                   | C.3.3 | `C.3.3_Thông tin người nhận` | INSTANCE | Recipient info block — same behaviour as B.3.6.                                                                                                                                                                                                                                                  |
| `I3127:21871;256:5229`                   | C.3.4 | `C.3.4_Time`          | TEXT     | Timestamp `HH:mm - MM/DD/YYYY`, read-only.                                                                                                                                                                                                                                                              |
| `I3127:21871;256:5155`                   | C.3.5 | `C.3.5_Content`       | FRAME    | Kudos message text — 5-line clamp + `…`. Click → Kudos detail.                                                                                                                                                                                                                                          |
| `I3127:21871;256:5176`                   | C.3.6 | `C.3.6_Image đính kèm` | FRAME   | Image gallery row — up to 5 thumbnails. Click thumbnail → opens full-size image (lightbox).                                                                                                                                                                                                              |
| `I3127:21871;256:5158`                   | C.3.7 | `C.3.7_Hash tag`      | FRAME    | Hashtag row — max 5 inline + `…`. Click → set Hashtag filter (same as B.4.3).                                                                                                                                                                                                                            |
| `I3127:21871;256:5194`                   | C.4   | `C.4_Button`          | FRAME    | Action bar — heart count + heart icon, `Copy Link`.                                                                                                                                                                                                                                                      |
| `I3127:21871;256:5175`                   | C.4.1 | `C.4.1_Hearts`        | FRAME    | Heart toggle button. State `inactive` (grey) → `active` (red). Click toggles; one like per (user, kudos); sender disabled; +1 heart to sender (or +2 on special day) on like; refund on unlike. Auth-required.                                                                                            |
| `I3127:21871;256:5216`                   | C.4.2 | `C.4.2_Copy link button` | INSTANCE | `Copy Link` text button. Click → write Kudos URL to clipboard + toast `Link copied — ready to share!`                                                                                                                                                                                                |
| `3127:22053`, `3127:22375`, `3127:22439` | C.5–7 | `C.5_KUDOpost` etc.   | INSTANCE | Additional All-Kudos card instances — identical behaviour to C.3.                                                                                                                                                                                                                                        |
| `I3127:21871;2234:33038`                 | D.4   | `D.4_hashtag`         | FRAME    | (Located inside a C-card.) A specific hashtag tag (`IDOL GIỚI TRẺ`). Click → filter the list by that tag.                                                                                                                                                                                                |

#### Section D — Sidebar (stats + leaderboards)

| Node ID                              | No.    | Component                       | Type     | Behaviour                                                                                                                                                                                                                                          |
| ------------------------------------ | ------ | ------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2940:13488`                         | D      | `D_Thống menu phải`             | FRAME    | Sidebar container with independent scroll.                                                                                                                                                                                                          |
| `2940:13489`                         | D.1    | `D.1_Thống kê tổng quat`        | FRAME    | Personal stats block (5 rows + `Mở quà` button).                                                                                                                                                                                                    |
| `2940:13491`                         | D.1.2  | `D.1.2_Số kudos nhận được`      | INSTANCE | Label `Số Kudos bạn nhận được:` + numeric value.                                                                                                                                                                                                    |
| `2940:13492`                         | D.1.3  | `D.1.3_Số kudos đã gửi`         | INSTANCE | Label `Số Kudos bạn đã gửi:` + numeric value.                                                                                                                                                                                                       |
| `3241:14882`                         | D.1.4  | `D.1.4_Số tim`                  | FRAME    | Label `Số tim bạn nhận được:` + numeric value.                                                                                                                                                                                                      |
| `2940:13494`                         | D.1.5  | `D.1.5_phân cách nội dung`      | RECTANGLE | Visual divider. Non-interactive.                                                                                                                                                                                                                   |
| `2940:13495`                         | D.1.6  | `D.1.6_Số secret box đã mở`     | INSTANCE | Label `Số Secret Box bạn đã mở:` + numeric value.                                                                                                                                                                                                   |
| `2940:13496`                         | D.1.7  | `D.1.7_Số secret box chưa mở`   | INSTANCE | Label `Số Secret Box chưa mở:` + numeric value.                                                                                                                                                                                                     |
| `2940:13497`                         | D.1.8  | `D.1.8_Button mở quà`           | INSTANCE | `Mở quà` button. Click → opens Secret Box dialog (linked frame `1466:7676`). Auth-required.                                                                                                                                                          |
| `2940:13510`                         | D.3    | `D.3_10 SUNNER nhận quà`        | FRAME    | List "10 SUNNER NHẬN QUÀ MỚI NHẤT". Each row = avatar + name + small description. Click → profile; hover → preview. Scrolls within container when overflowing. Empty: `Chưa có dữ liệu`.                                                            |
| `2940:13513`                         | D.3.1  | `D.3.1_title`                   | TEXT     | Section title `10 SUNNER NHẬN QUÀ | MỚI NHẤT`.                                                                                                                                                                                                       |
| `2940:13516` … `2940:13520`          | D.3.2–6 | `D.3.x_Thông tin Sunner nhận quà` | INSTANCE | Leaderboard row entries.                                                                                                                                                                                                                          |

> Per Figma, a second leaderboard (`10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT`) is also present in `D`. Its sub-nodes (likely `D.2_…`) are not listed in the design-items dump returned by `list_design_items` (it returned 64 items covering D.3 but not D.2). Implementation should query `query_section` for the full `D_Thống menu phải` subtree (Node `2940:13488`) to obtain the missing nodes for the rank-up leaderboard — same shape as D.3.

#### Shared chrome (Header + Footer)

| Node ID      | Component                   | Type     | Behaviour                                                                                                                                                       |
| ------------ | --------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2940:13432` | `Keyvisual`                 | INSTANCE | Decorative background. Read-only.                                                                                                                                |
| `2940:13433` | `Header`                    | INSTANCE | Shared global header. Same component as Homepage SAA / Awards Information; `Sun* Kudos` nav item is in **selected** state on this screen.                        |
| `2940:13522` | `Header cuối` (Footer)      | INSTANCE | Shared global footer with primary nav + `Bản quyền thuộc về Sun* © 2025`.                                                                                       |

### Navigation Flow

- **From**:
  - Homepage SAA — hero CTA `ABOUT KUDOS`, header nav `Sun* Kudos`, footer `Sun* Kudos`, Kudos promo block `Chi tiết`.
  - Awards Information — header nav `Sun* Kudos`, footer `Sun* Kudos`, Kudos promo block `Chi tiết`.
  - Direct URL: `/kudos` (route name to be confirmed in implementation; consistent with the `(authenticated)` route group).
- **To**:
  - **Kudos detail page** — via `Xem chi tiết` (Highlight cards), card body (All Kudos cards), Spotlight node click. Detail page screen is out-of-scope here.
  - **Send-Kudos dialog** — via `A.1_Button ghi nhận` (overlay; not a route navigation).
  - **User-search overlay** — via `A.2_Tìm kiếm sunner` and (likely) `B.7.3_Tìm kiếm sunner` (overlay; not a route navigation). Selecting a Sunner row navigates to that user's profile.
  - **Hashtag dropdown** (`1002:13013`) / **Phòng ban dropdown** (`721:5684`) — overlays.
  - **Profile page / Profile preview popover** (`721:5827`) — via sender / recipient / leaderboard avatar+name, **and** via the user-search overlay selection. Profile screen out-of-scope.
  - **Secret Box dialog** (`1466:7676`) — via `Mở quà`.
  - **Homepage SAA** — via header `About SAA 2025`, logo, footer `About SAA 2025`.
  - **Awards Information** — via header `Awards Information`, footer `Awards Information`.
  - **Tiêu chuẩn chung** — footer `Tiêu chuẩn chung` (placeholder, same as Homepage SAA).
  - **Login** — via account menu sign-out, or via the auth gate redirect for unauthenticated users.
- **Triggers**: see User Stories above.

### Behavioural Requirements (non-visual)

- **Layout behaviour**: At wider viewports the C/D section is two-column (main feed on the left, sticky sidebar on the right with its own independent scroll container). At narrower viewports the sidebar reflows below the feed. Final breakpoints + pixel layout are pulled from Figma at implementation time.
- **Animations / Transitions**: carousel slide transitions between cards (active card visually emphasised vs flanking cards); heart toggle state transitions; Spotlight pan/zoom transitions; toast in/out. Specific timing/easing is pulled from Figma at implementation time.
- **Accessibility**: WCAG 2.1 AA per constitution. Filter dropdowns are combobox patterns (Esc closes, arrow-keys navigate). Carousel arrows are real `<button>` with `aria-disabled` at ends. Heart icon is a toggle button with `aria-pressed`. Spotlight nodes need keyboard navigation (or an accessible alternative — a list of recipients with the same actions). Activity ticker is `aria-live="polite"` with throttled announcements. User-search overlay is a combobox / listbox.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a hero banner (`A`) with the title `Hệ thống ghi nhận và cảm ơn` and the SAA 2025 KUDOS logo. **Read-only**.
- **FR-002**: System MUST display a pill-shaped "Ghi nhận" input (`A.1`) with the placeholder `Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?` and a left pencil icon, and a second pill-shaped search CTA (`A.2`) labelled `Tìm kiếm profile Sunner` with a left magnifier icon, rendered side-by-side inside the `Button chuc nang` row (`2940:13448`).
- **FR-003**: Clicking `A.1` MUST open the send-Kudos dialog (separate frame; not in scope here).
- **FR-003a**: Clicking `A.2` MUST open the user-search overlay. Typing in the overlay MUST issue a debounced `GET /api/users/search?q=…` request (server-side directory lookup; `q` MUST be non-empty and ≤100 chars — server returns 400 otherwise). Selecting a Sunner row MUST close the overlay and navigate to that Sunner's profile. `A.2` and `B.7.3` are **separate experiences**: `A.2` opens an overlay and calls the API; `B.7.3` filters Spotlight nodes in place without an API call (resolved per Q14).
- **FR-004**: System MUST render up to 5 Kudos cards in the Highlight carousel (`B`), ranked by like count (most-liked centred).
- **FR-005**: Highlight carousel MUST support prev/next navigation via `B.2.1` / `B.2.2` (and the duplicate `B.5.1` / `B.5.3` controls), update the `B.5.2` indicator (`n/5`), and disable the relevant arrow at the ends.
- **FR-006**: The Hashtag filter (`B.1.1`) MUST open a dropdown of hashtags queried from the database. Selecting a hashtag MUST filter **both** Highlight Kudos and All Kudos to that tag; clearing MUST restore the unfiltered lists.
- **FR-007**: The Phòng ban filter (`B.1.2`) MUST open a dropdown of departments queried from the database. Same selection/clear behaviour.
- **FR-008**: Clicking a hashtag chip on a Kudos card (`B.4.3` or `C.3.7`) MUST set the Hashtag filter to that tag and re-render both lists.
- **FR-009**: System MUST render an interactive Spotlight word-cloud (`B.7`) of all Kudos recipients with: live total `<N> KUDOS` label, pan/zoom mode toggle, hover tooltip (name + Kudos time), click → Kudos detail page.
- **FR-009a**: System MUST render an **activity ticker** inside the Spotlight Board, listing recent Kudos events in the format `HH:MMPM <Sunner> đã nhận được một Kudos mới`, newest first. Backed by `GET /api/kudos/activity`. The ticker revalidates on tab focus (`refetchOnWindowFocus`) and on manual refresh — no real-time / WebSocket / SSE channel in v1. Visible row count is capped (FIFO); the ticker container is `aria-live="polite"` with announcements throttled to no more than ~1 per 5 s.
- **FR-010**: The Spotlight search input (`B.7.3`) MUST: have placeholder `Tìm kiếm`; enforce `maxLength=100`; on submit reject empty input with a required-field error; reject `>100` chars with a length error; and on a valid submit **filter the Spotlight nodes on the canvas in place — entirely client-side, with no API call** (resolved per Q14). Matching nodes are highlighted; non-matching nodes are dimmed. Clearing the input restores the full Spotlight.
- **FR-011**: System MUST render the All Kudos feed (`C`) as a single growing list with a manual `Load more` button at the bottom (revamped from numbered pagination 2026-05-12). Initial batch size = 20 (final value TBD with backend). Clicking `Load more` fetches the next batch via `GET /api/kudos?page=N` and appends it to the existing list without re-rendering already-loaded cards. The button is disabled while a fetch is in flight (showing a localised "Loading…" label) and is **hidden** once `items.length >= total`. Changing any filter resets the accumulator (only the first batch under the new filter is visible). Card content clamps to 5 lines + `…`; hashtags clamp to 5 + `…`; image gallery shows up to 5 thumbnails; clicking a thumbnail opens the full-size image. Empty state: `Hiện tại chưa có Kudos nào.` (`Load more` hidden when the result set is empty).
- **FR-012**: Each Kudos card (Highlight and All Kudos) MUST display: sender info (avatar, name, department, star count), recipient info (same), timestamp `HH:mm - MM/DD/YYYY`, kudos content (clamped), hashtag list (clamped), heart count + heart icon, `Copy Link`, and on Highlight cards `Xem chi tiết`.
- **FR-013**: Clicking the heart icon MUST: toggle like state (`active`/`inactive`); increment/decrement the displayed count; credit / refund the sender's heart balance by 1 (or 2 on admin-configured special days). The like is persisted server-side with a unique constraint on `(user_id, kudos_id)`.
- **FR-014**: A sender MUST NOT be able to like their own Kudos — the heart icon is rendered disabled when the viewer is the sender.
- **FR-015**: System MUST persist the credit-amount per like (1 or 2) so that an unlike refunds the correct value.
- **FR-016**: Clicking `Copy Link` (`B.4.4` / `C.4.2`) MUST write the Kudos' canonical URL to the clipboard and display the toast `Link copied — ready to share!`. If the clipboard API is unavailable, MUST show a localised error toast.
- **FR-017**: Clicking `Xem chi tiết` (Highlight cards) or the body of an All Kudos card or a Spotlight node MUST navigate to the Kudos detail page for that Kudos.
- **FR-018**: Clicking any sender / recipient avatar or name (in any card, leaderboard row, or Spotlight tooltip) MUST navigate to that user's profile page. Hovering MUST open the profile-preview popover (linked frame `721:5827`).
- **FR-019**: Hovering a star-count badge on sender/recipient info MUST show a tooltip explaining the star-level logic (1 star ≥10 received Kudos, 2 stars ≥20, 3 stars ≥50, …).
- **FR-020**: Sidebar `D.1` MUST display 5 stat rows reflecting the authenticated user's live values: `Số Kudos bạn nhận được`, `Số Kudos đã gửi`, `Số tim bạn nhận được`, `Số Secret Box bạn đã mở`, `Số Secret Box chưa mở`.
- **FR-021**: The `Mở quà` button (`D.1.8`) MUST open the Secret Box dialog (linked frame `1466:7676`).
- **FR-022**: Sidebar leaderboard `D.3_10 SUNNER NHẬN QUÀ MỚI NHẤT` MUST list up to 10 rows of avatar + name + small description; click → profile; hover → preview. Empty: `Chưa có dữ liệu`. The companion rank-up leaderboard `10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT` is conditional on **Q13** — if shipped it MUST follow the same shape.
- **FR-023**: The sidebar MUST scroll independently of the main feed when its content overflows the viewport.
- **FR-024**: `/kudos` MUST be fully gated by the middleware auth check (same convention as Awards Information / test case `71b3ef43-7247-48c7-9dde-8d9d4fd1e369`). Unauthenticated requests are redirected to `/login` BEFORE the board is rendered — there is no per-action gate, no anonymous read-only view, and no need for in-component auth checks beyond defence-in-depth on API routes.
- **FR-025**: The screen MUST use the **shared** global header and footer instances (`2940:13433`, `2940:13522`) with `Sun* Kudos` rendered as the active nav item.
- **FR-026**: The screen MUST localise all UI copy in `vi` (default) and `en`. Database content (hashtag names, department names, Kudos messages, names) does NOT translate.

### Technical Requirements

- **TR-001**: Card lists (Highlight, All Kudos, Spotlight) MUST avoid full-page reloads on filter / load-more / like / unlike — use Next.js Server Actions or thin Route Handlers consumed via `fetch` from client components.
- **TR-002**: Server MUST enforce: a user cannot like their own Kudos; a user can like each Kudos at most once; the heart-credit-amount per like is persisted; only authenticated users can write (RLS per constitution §IV).
- **TR-003**: All inputs (`A.1` message, `B.7.3` search, dialog form) MUST be validated server-side via Zod (constitution §II).
- **TR-004**: Spotlight must render performantly with thousands of nodes — server-render the initial dataset and lazy-load detail data per node (Q9).
- **TR-005**: The board uses a **non-realtime freshness model** in v1: React Query / Server Actions with `refetchOnWindowFocus` enabled on the Highlight, All Kudos, Spotlight, activity ticker, stats, and leaderboard queries. No Supabase Realtime / WebSocket / SSE channels are opened. Optimistic local updates (heart toggle, send-Kudos) still apply so the user sees their own actions reflected instantly.
- **TR-006**: Clipboard write MUST use the `navigator.clipboard` API; toast component re-used from existing UI primitives.
- **TR-007**: All API endpoints exposed for this screen MUST be Next.js Route Handlers under `app/api/...`, thin wrappers around `lib/kudos/*` service functions (constitution §I).

### Key Entities

- **Kudos** — id (UUID), sender_user_id, recipient_user_id, message (string, required), created_at (timestamp). Has many `Hashtags` via a join table, many `Images` (max 5), many `Likes`. Has a denormalised `like_count` for ranking.
- **Like** — id, user_id, kudos_id, credit_amount (int, 1 or 2 — distinguishes normal vs special-day), created_at. Unique on `(user_id, kudos_id)`.
- **User** — id, name, department_id, gmail_avatar_url, hearts_received (denormalised), kudos_received_count, kudos_sent_count, secret_boxes_opened_count, secret_boxes_unopened_count, star_level (1/2/3/… derived from `kudos_received_count`).
- **Department** — id, name. Source for the Phòng ban filter.
- **Hashtag** — id, name. Source for the Hashtag filter; many-to-many with Kudos.
- **SecretBox** — id, owner_user_id, opened (bool), reward_payload (JSON). Opened via the Mở quà dialog.
- **SpecialDay** — start, end, like_credit_amount (e.g. 2). Admin-managed; consulted on every like.

---

## API Dependencies

| Endpoint                                     | Method | Purpose                                                                                                                                                              | Triggered by                                                       | Status     |
| -------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------- |
| `/api/kudos/highlight`                       | GET    | Return top-5 Kudos by like count, with optional `?hashtag=…&department=…` filters. Each Kudos hydrated with sender/recipient profile, hashtags, like count, viewer-has-liked. | Screen mount; Hashtag / Phòng ban filter change                    | Predicted  |
| `/api/kudos`                                 | GET    | Batched All Kudos feed. Query params: `?page=N&limit=20&hashtag=…&department=…`. Response envelope `{ items, page, limit, total, totalPages }` lets the client decide whether to show the `Load more` button (`items.length >= total` hides it). | Screen mount (page=1); `Load more` click (page=N+1); filter change (reset to page=1) | Predicted  |
| `/api/kudos`                                 | POST   | Create a new Kudos (from the send dialog).                                                                                                                            | Submit in the send-Kudos dialog (out of frame)                      | Predicted  |
| `/api/kudos/:id/like`                        | POST   | Toggle like for the current viewer; server returns new state + heart-credit applied.                                                                                  | Click heart on a Kudos card                                          | Predicted  |
| `/api/hashtags`                              | GET    | List of all hashtags for the Hashtag filter dropdown.                                                                                                                  | Open `B.1.1` Hashtag dropdown                                       | Predicted  |
| `/api/departments`                           | GET    | List of all departments for the Phòng ban filter dropdown.                                                                                                            | Open `B.1.2` Phòng ban dropdown                                     | Predicted  |
| `/api/spotlight`                             | GET    | Recipient nodes for the Spotlight word cloud: id, name, recent_kudos_time, x/y or layout hint. Optionally filtered by Hashtag / Phòng ban.                            | Screen mount; filter change                                          | Predicted  |
| `/api/users/search?q=…`                      | GET    | Server-side Sunner directory search (debounced as the user types). Returns user rows `{ id, name, avatar, department, starLevel }`. Backs **`A.2` only** — `B.7.3` is purely client-side and does NOT call this endpoint (resolved per Q14). `q` must be 1–100 chars; server returns 400 on violations.                                                                                  | Type in user-search overlay opened from `A.2`                   | Predicted  |
| `/api/kudos/activity`                        | GET    | Returns the most recent N activity events for the Spotlight ticker. Re-fetched on screen mount, on tab focus, and on manual refresh. (No WebSocket / SSE in v1 per Q8.)                                                                                          | Screen mount; tab-focus revalidation; manual refresh                | Predicted  |
| `/api/users/me/stats`                        | GET    | Sidebar D.1 personal stats: kudos_received_count, kudos_sent_count, hearts_received, secret_boxes_opened_count, secret_boxes_unopened_count, star_level.              | Screen mount; periodic refresh after like/unlike or send             | Predicted  |
| `/api/leaderboards/rank-ups`                 | GET    | Top-10 latest rank-up Sunners for the optional rank-up leaderboard. **Conditional on Q13** — only required if that leaderboard ships in v1.                            | Screen mount                                                         | Predicted (conditional)  |
| `/api/leaderboards/gift-recipients`          | GET    | Top-10 latest gift recipients for sidebar leaderboard `D.3`.                                                                                                          | Screen mount                                                         | Predicted  |
| `/api/secret-box/open`                       | POST   | Open the next unopened Secret Box for the viewer.                                                                                                                      | `Mở quà` click → Secret Box dialog                                  | Predicted  |
| `/api/users/me`                              | GET    | Auth + profile of the viewer (reused; existing endpoint from Login/Homepage SAA).                                                                                      | Screen mount                                                         | Exists     |
| `/api/notifications`, `/api/notifications/unread-count` | GET | Header bell behaviours.                                                                                                                                              | Same as Homepage SAA                                                | Exists     |
| `/auth/logout`                               | POST   | Sign out from the account menu.                                                                                                                                       | Same as Homepage SAA                                                | Exists     |

> **Note**: v1 uses HTTP fetches + `refetchOnWindowFocus` only. Supabase Realtime is deferred — if engagement metrics later justify it, the Highlight / activity-ticker / leaderboard endpoints are the natural candidates.

---

## State Management

- **Local component state**:
  - Hashtag / Phòng ban dropdown open state; selected filter values (drives URL search params).
  - Highlight carousel slide index (`1..N`).
  - Spotlight pan/zoom mode + viewport (pan offset, zoom level).
  - **`A.2` user-search overlay**: overlay open state + debounced query string + remote-search results (drives `GET /api/users/search`).
  - **`B.7.3` Spotlight filter**: local query string filtering already-loaded Spotlight nodes in place; no remote call, no overlay.
  - Lightbox open state for image gallery (current image index).
  - Toast queue for `Copy Link` feedback.
  - Activity ticker buffer (most recent N rows, FIFO).
- **URL state**: Hashtag filter (`?hashtag=…`), Phòng ban filter (`?department=…`). Filters drive **both** Highlight and All Kudos (shared filter state) and are deep-linkable. The All Kudos `Load more` accumulator is NOT serialised to the URL (the feed is a growing list, not addressable by `?page=N`).
- **Server state (React Query / Server Actions revalidation)**:
  - Highlight Kudos list (per filter).
  - All Kudos batched list — accumulator held in client state; each `Load more` click fetches the next batch and appends.
  - Hashtag dictionary + Department dictionary (long-lived cache).
  - Spotlight nodes (per filter).
  - Personal stats (`D.1`), refreshed after like / unlike / send.
  - Leaderboards (low frequency; refresh every 5–10 min, configurable).
- **Optimistic updates**:
  - Like / unlike — toggle UI immediately, rollback if the server returns an error or rejects (sender's own Kudos, duplicate like).
- **Cache invalidation**:
  - After `POST /api/kudos` succeeds → invalidate Highlight + All Kudos lists + personal stats.
  - After `POST /api/kudos/:id/like` → optimistic update on the affected card + invalidate Highlight ordering after a debounce (re-rank can shift the carousel composition).
- **Global state**:
  - Auth/session (existing).
  - Locale (existing).
  - Notification unread count (existing).
  - No Kudos-specific global store needed (per-screen state is fine — pass via React Query).

---

## Success Criteria *(mandatory)*

- **SC-001**: ≥80% of authenticated event attendees send at least one Kudos during the event window (engagement metric).
- **SC-002**: Median time-to-first-paint of the board is <2 s on a typical office connection (`Fast 3G` Lighthouse setting); Highlight + first 20 All Kudos cards render in the first paint.
- **SC-003**: Heart-toggle round-trip (client → server → UI updated) <500 ms median; UI is optimistic so perceived latency is <50 ms.
- **SC-004**: Zero data-integrity bugs: heart counts MUST match `count(*) from likes where kudos_id=…` and the sender's `hearts_received` MUST match `sum(credit_amount)` of likes on all their Kudos.
- **SC-005**: ≥95% of test cases in `get_frame_test_cases` for this screen pass on each release (functional coverage).

---

## Out of Scope

- The **send-Kudos dialog** itself (composing message, picking recipient, attaching images, picking hashtags) — separate frame (linked from `A.1`).
- The **Kudos detail page** — separate screen (navigation target of `Xem chi tiết` / card body / Spotlight node).
- The **profile page** and the **profile-preview popover** (`721:5827`) — separate screen / overlay; this spec assumes a working "navigate to user X" hook.
- The **Hashtag dropdown** (`1002:13013`) and **Phòng ban dropdown** (`721:5684`) internal behaviour — opened by this screen but rendered as overlays; their A11y, keyboard nav, search-within-dropdown, etc. live in their own specs.
- The **Secret Box dialog** (`1466:7676`) — opened from `D.1.8` but rendered as an overlay.
- Notification panel and account-menu dropdown behaviour — already documented in Homepage SAA.
- Admin tooling to configure **special days** — a separate admin screen.
- Email / push notifications when a user receives a Kudos — backend concern, not the board UI.
- Visual styling, asset preparation, exact pixel values, hover/transition timing — fetched at implementation time via `query_section` / `get_node` / `list_media_nodes`.

---

## Dependencies

- [x] Constitution document exists (`.momorph/constitution.md`)
- [ ] API specifications available (`.momorph/API.yml`) — Kudos endpoints not yet defined; this spec predicts them
- [ ] Database design completed (`.momorph/database.sql`) — schema for `kudos`, `likes`, `hashtags`, `departments`, `secret_boxes`, `special_days` to be authored alongside implementation
- [x] Screen flow documented (`.momorph/contexts/SCREENFLOW.md`) — entry pointers exist on Homepage SAA / Awards Information; this screen is being added by the parallel screenflow update
- [ ] Send-Kudos dialog spec exists — opens via `A.1`
- [ ] Kudos detail page spec exists — target of `Xem chi tiết` / card body
- [ ] Profile page + profile-preview popover spec exists (`721:5827`)
- [ ] Hashtag dropdown (`1002:13013`) and Phòng ban dropdown (`721:5684`) specs
- [ ] Secret Box dialog spec (`1466:7676`)

---

## Open Questions

### Resolutions log

Resolutions captured on **2026-05-11** (Q numbers preserved so existing in-spec references stay valid):

| # | Resolution                                                                                                                                                                                                  |
| - | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | `/kudos` is a **fully authenticated route**. Middleware redirects unauthenticated requests to `/login` (same as Awards Information). No per-action gate, no anonymous read-only view.                       |
| Q7  | All Kudos feed uses a **manual "Load more" button** (revamped from numbered pagination on 2026-05-12). Initial batch + click-to-load-next; no auto-trigger / IntersectionObserver; no URL `?page=N` deep-link. Batch size 20 (final TBD with backend). |
| Q8  | **No real-time** in v1. The board uses `refetchOnWindowFocus` + manual refresh; Supabase Realtime is deferred.                                                                                              |
| Q12 | Hero title text is `Hệ thống ghi nhận và cảm ơn` (the TEXT-node observation, not the `list_design_items` description).                                                                                       |
| Q14 | `A.2` and `B.7.3` are **separate experiences**: `A.2` opens a user-search overlay and calls `GET /api/users/search`; `B.7.3` is a **client-side filter** of already-loaded Spotlight nodes — no API call.   |

### Still open

| # | Question                                                                                                                                                                                                                                                                                                  | Why it matters                                                                              | Owner             |
| - | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------- |
| Q2 | Empty-state copy for Highlight Kudos (zero entries) and Spotlight (zero nodes). The All Kudos feed uses `Hiện tại chưa có Kudos nào.` — should Highlight + Spotlight reuse that, or have unique copy?                                                                                                       | Avoid awkward partial-empty states on launch day.                                            | Product           |
| Q3 | Filter intersection semantics: when both Hashtag and Phòng ban filters are active, AND or OR? Also: clicking the same hashtag chip twice on a card — does it clear the filter or no-op?                                                                                                                    | Affects implementation of the filter state machine + URL search-param model.                 | Product           |
| Q4 | Exact copy for the "clipboard unavailable" error toast — Vietnamese and English.                                                                                                                                                                                                                          | Localisation deliverable.                                                                    | Product / Content |
| Q5 | Star-level logic above 3 stars: the design tooltip stops at 3 (≥50 Kudos). What is the rule for higher tiers (4, 5, …) — does it stop at 3, or are there higher levels with their own thresholds?                                                                                                            | Drives the badge component + tooltip copy.                                                   | Product           |
| Q6 | Spotlight search behaviour (`B.7.3`): with the in-place filter resolved per Q14, do we also pan/zoom the canvas to the first match, or only highlight/dim?                                                                                                                                                  | Determines the precise UX of the in-place filter.                                            | Product / Design  |
| Q9 | Spotlight scaling: with potentially thousands of recipient nodes, do we render every node, sample, or cluster? Design shows hundreds of names but the live event may exceed that.                                                                                                                          | Performance scope.                                                                          | Eng / Design      |
| Q10 | Pencil-icon and other inline iconography source: are these reused from `components/ui/`, or new from this frame's media?                                                                                                                                                                                   | Asset prep for implementation.                                                               | Implementation    |
| Q11 | Carousel autoplay: should Highlight Kudos auto-rotate (e.g., every 5 s) when the user is idle, or strictly user-driven via arrows?                                                                                                                                                                          | UX polish — possibly a flag.                                                                | Product / Design  |
| Q13 | The `D` design item description lists **two** leaderboards (`10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT` and `10 SUNNER NHẬN QUÀ MỚI NHẤT`). Only the second (`D.3`) is present in the current Figma frame tree. Is the rank-up leaderboard in scope for v1 (and where will its component live), or out of scope?    | Determines whether to predict and wire an additional leaderboard API.                       | Product / Design  |
| Q15 | With no real-time channel (per Q8), is there a visible **manual refresh** affordance on the Spotlight section (or elsewhere), or do we rely purely on tab-focus revalidation? Affects FR-009a and US8 scenario 13.                                                                                            | UX decision — without it, users staring at the screen will see stale activity until refocus. | Product / Design  |

---

## Notes

- Source of truth for behaviour in this spec: `mcp__momorph__list_design_items` (64 items), `mcp__momorph__get_frame_test_cases` (40 test cases, all incorporated), and `mcp__momorph__get_overview` (frame tree). The design-items dump is **incomplete** — node `2940:13450` (the `A.2_Tìm kiếm sunner` search CTA) is present in the Figma tree (per `get_overview` and the screenflow detail file) but absent from the dump. Activity-ticker nodes are also descendants of `B.7_Spotlight` and were not flattened into the dump. Implementation must verify against Figma directly.
- The Figma description for the Highlight section talks about 5 cards explicitly — implementation should still degrade gracefully when fewer than 5 are available.
- The like-bookkeeping rule (special-day +2 vs normal +1, with refund-on-unlike) is explicitly called out in the design tool's database note for `C.4.1_Hearts`; this is a **non-obvious** invariant and is captured in FR-013 / FR-015 / SC-004.
- Visual styling, exact pixel values, animation timing, and asset sizes are intentionally omitted per the screen-spec workflow — implementation pulls them via `query_section` and friends at build time.
