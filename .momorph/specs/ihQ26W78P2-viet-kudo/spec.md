# Feature Specification: Viết Kudo (Send-Kudos Modal)

**Frame ID**: `ihQ26W78P2`
**Frame Name**: `Viết Kudo`
**File Key**: `9ypp4enmFmdK3YAFJLIu6C`
**Figma Frame Link ID**: `520:11602`
**Created**: 2026-05-12
**Status**: Draft

---

## Overview

The **Viết Kudo** modal is the compose surface of the Sun\* Kudos product — the dialog a signed-in Sunner uses to publicly thank a colleague. It is opened from the Sun\* Kudos Live Board (`MaZUn5xHXZ`) by clicking the `A.1_Button ghi nhận` pill (`2940:13449`) on the hero row. It is **not** a stand-alone route: it renders as an overlay above the Live board and unmounts on submit-success or cancel — see `.momorph/contexts/SCREENFLOW.md` (Discovery Log, 2026-05-12).

The modal has six body regions (top → bottom in DOM order), wrapped by an action footer:

1. **A — Title** (`I520:11647;520:9870`) — `Gửi lời cám ơn và ghi nhận đến đồng đội`. Non-interactive.
2. **B — Người nhận** field (`I520:11647;520:9871`) — required autocomplete that resolves to one Sunner user id.
3. **C — Rich-text toolbar** (`I520:11647;520:9877`) — six format buttons (`C.1` bold, `C.2` italic, `C.3` strikethrough, `C.4` number list, `C.5` link, `C.6` quote) that act on the textarea in (D).
4. **D — Nội dung textarea** (`I520:11647;520:9886`) — required free-text + `@mention` field. `D.1` (`I520:11647;520:9887`) is a hint line under the textarea.
5. **E — Hashtag** field (`I520:11647;520:9890`) — required chip group, min 1 / max 5. `E.2` (`I520:11647;662:8595`) is the rendered tag group; the `+ Hashtag` opener and the per-chip `x` are part of the same component.
6. **F — Image** uploader (`I520:11647;520:9896`) — optional, max 5 thumbnails (`F.2`/`F.3`/`F.4`) plus the `+ Image` button (`F.5`); `F.1` is the section title.
7. **G — Gửi ẩn danh** checkbox (`I520:11647;520:14099`) — optional; when checked, reveals an anonymous-name text field (see [NEEDS-CLARIFICATION-1]).
8. **H — Action footer** (`I520:11647;520:9905`) — `H.1` Hủy (cancel) and `H.2` Gửi (submit, primary).

The modal is the **only** path that creates a row in `public.kudos` (and its `kudos_hashtags` / `kudos_images` child rows). All other Kudos surfaces (Live board feed, Highlight carousel, Spotlight, leaderboards) are read-only views over the table this modal writes to.

**Target users**: Authenticated Sun\* employees only — the same audience defined by the Live Board spec ([`MaZUn5xHXZ`](../MaZUn5xHXZ-sun-kudos-live-board/spec.md)). Anonymous traffic is gated by the route the modal is mounted from; the modal itself does not re-check auth.

**Business context**: Sending a Kudos is the recognition program's core write action. Until this modal exists, US1 of the Live board spec is read-only and the product has no user-generated content. Volume, hashtag distribution, and image attach-rate flow into every downstream surface (Highlight ranking, Spotlight node count, heart accrual, secret-box accumulation).

---

## User Scenarios & Testing *(mandatory)*

<!--
  Stories are prioritised so that implementing P1 alone produces a viable MVP
  (signed-in user can compose a text Kudos with recipient + 1 hashtag and submit).
-->

### User Story 1 — Send a text-only Kudos (Priority: P1)

A signed-in Sunner clicks the `A.1` pill on the Live board, the **Viết Kudo** modal opens, they pick a recipient via the autocomplete, type a message, pick one hashtag, and submit. The Kudos is persisted and the modal closes; the new Kudos appears at the top of the Live board's All Kudos feed.

**Why this priority**: This is the modal's reason to exist. Without it, every other modal capability (images, anonymous, mention, rich text) is a polish on something that doesn't work end-to-end.

**Independent Test**: From the Live board, click `A.1` → modal opens. Choose a recipient from the autocomplete, type `"Cảm ơn bạn"` in the textarea, add one hashtag, click `Gửi`. Verify: (a) the modal closes, (b) the new Kudos is prepended to the All Kudos feed (test case ID-46), (c) `POST /api/kudos` returned 201 with the persisted row.

**Acceptance Scenarios**:

1. **Given** an authenticated user on the Live board, **When** the user clicks `A.1_Button ghi nhận`, **Then** the **Viết Kudo** modal opens (test case ID-0) with the title `Gửi lời cám ơn và ghi nhận đến đồng đội` (item A) and all body fields visible in the order Người nhận → Toolbar → Textarea → Hashtag → Image → Anonymous checkbox → Hủy/Gửi footer (test case ID-3).
2. **Given** the modal is open, **When** the user types `An` into the Người nhận input, **Then** the autocomplete shows Sunners whose name contains `An`, filtered against `GET /api/users/search?q=An` (test cases ID-8, ID-25).
3. **Given** the autocomplete is showing results, **When** the user clicks `Nguyễn Văn An`, **Then** the input is populated with that Sunner's full name and the dropdown closes (test case ID-26); the selected `user_id` is captured in form state for submission.
4. **Given** the user has chosen a recipient, typed a non-empty message, and added ≥1 hashtag, **When** they click `Gửi`, **Then** the client issues `POST /api/kudos` with `{ recipient_id, message, hashtag_ids: [...], image_ids: [], anonymous: false }`, shows a pending state on the button, and on `201` closes the modal and the parent (Live board) invalidates the All Kudos + Highlight + personal-stats caches so the new Kudos appears first (test cases ID-46, ID-47).
5. **Given** an unauthenticated request reaches a surface that opens this modal, **Then** middleware redirects to `/login` **before** the modal is rendered — the modal never displays to anonymous traffic (test case ID-1). The modal itself does not re-prompt for login.
6. **Given** the modal has just mounted, **When** the open animation (if any) settles, **Then** keyboard focus moves to `B.2` Người nhận input automatically (WAI-ARIA Dialog pattern) so the user can start typing without an extra click. Focus is **trapped** inside the modal — Tab cycles only through interactive descendants; Shift+Tab from the first interactive element wraps to the last (`H.2 Gửi`).
7. **Given** the modal closes (cancel OR submit-success OR submit-error dismiss), **When** the unmount completes, **Then** focus returns to the element that opened the modal (`A.1_Button ghi nhận` on the Live board). If that element has been removed from the DOM, focus falls back to `document.body`.

---

### User Story 2 — Block submit until required fields are filled (Priority: P1)

The `Gửi` button is disabled until the three required inputs (Người nhận, Nội dung, ≥1 Hashtag) are all valid; submitting with any of them missing surfaces a field-level error and the request never leaves the client.

**Why this priority**: Sister to US1 — the happy path only works because the bad path is closed. Live-board test case `f183a3e4` already pins this contract from the Live board's side; this spec owns the in-modal implementation.

**Independent Test**: Open the modal. Confirm `Gửi` is disabled (ID-48). Fill only the recipient — `Gửi` stays disabled. Fill recipient + message — still disabled. Add one hashtag — `Gửi` enables (ID-49). Clear the message — `Gửi` disables again and the textarea enters its **invalid state** (`aria-invalid="true"`) with the inline message `Không được để trống` on blur.

**Acceptance Scenarios**:

1. **Given** the modal just opened, **When** the user observes the footer, **Then** `Gửi` is disabled and `Hủy` is enabled (test case ID-48).
2. **Given** the user has filled recipient + message + hashtag, **When** they observe the footer, **Then** `Gửi` is enabled (test case ID-49). The button reflects the same boolean a Zod schema would produce — no server round-trip needed to determine enablement.
3. **Given** the user clears the recipient (or never picks one) and clicks `Gửi` while it is enabled by stale state, **Then** the client refuses to issue the request, the recipient field enters its **invalid state** (`aria-invalid="true"`) with an inline error, and focus returns to the recipient input (test cases ID-7, ID-50).
4. **Given** the user submits with an empty textarea, **Then** the textarea shows the inline error `Không được để trống` and the request is not issued (test cases ID-11, ID-51).
5. **Given** the user submits with zero hashtags, **Then** the hashtag field shows the inline error `Không được để trống` and the request is not issued (test cases ID-14, ID-52).
6. **Given** the user submits with every required field empty, **Then** every required field shows its inline error simultaneously and the request is not issued (test case ID-56).

---

### User Story 3 — Attach up to 5 images to a Kudos (Priority: P2)

The user can attach 0 – 5 images. Images are uploaded as they are picked; thumbnails render inline with a per-image `x` removal control. The `+ Image` button hides at 5/5 and re-appears when any image is removed.

**Why this priority**: Optional but commonly used per the design — adds visual recognition (team photos, certificates). Not blocking for MVP but high impact on engagement.

**Independent Test**: Open the modal, click `+ Image`, pick 3 valid `.jpg` files → 3 thumbnails render and `+ Image` is still visible (ID-18). Pick 2 more → 5/5, `+ Image` is hidden (ID-19, ID-38). Click the `x` on thumbnail #2 → that image disappears and `+ Image` re-appears (ID-39, ID-40).

**Acceptance Scenarios**:

1. **Given** the modal is open with 0 – 4 images attached, **When** the user clicks `+ Image` (`F.5`), **Then** the OS file picker opens scoped to `accept="image/jpeg,image/png"` (test cases ID-21, ID-22).
2. **Given** the picker is open, **When** the user picks a `.jpg` or `.png` file, **Then** the client uploads the file (predicted `POST /api/uploads/kudos-images`), the picker closes, and a thumbnail (item F.2/F.3/F.4) renders next to the existing ones with the storage path returned by the upload endpoint (test case ID-37).
3. **Given** the modal already shows 5 thumbnails, **Then** `+ Image` is hidden so a 6th file cannot be picked through the UI; the underlying form state caps at 5 even if a race tries to push more (test cases ID-19, ID-20, ID-38, ID-54).
4. **Given** the user clicks `x` on a thumbnail, **When** the click resolves, **Then** that thumbnail disappears, the surviving images shift left, and `+ Image` re-appears if the new count is `<5` (test cases ID-39, ID-40).
5. **Given** the picker is open, **When** the user picks a non-image file (`.pdf`, `.mp4`, `.txt`, or any MIME not in `image/jpeg`/`image/png`), **Then** the client rejects it without uploading and shows the error `Định dạng file không hợp lệ` (test cases ID-23, ID-24, ID-55).
6. **Given** an upload is in flight, **When** the user clicks `Gửi`, **Then** submit is blocked until every in-flight upload either resolves (image included in payload) or fails (image excluded with an inline error toast). `Gửi` does **not** mark images as a required field — it only waits for in-flight ones.

---

### User Story 4 — Format the message with the rich-text toolbar (Priority: P2)

The textarea supports six formatting actions via the toolbar above it: **bold** (C.1), **italic** (C.2), **strikethrough** (C.3), **number list** (C.4), **link** (C.5), and **quote** (C.6).

**Why this priority**: Improves expressive range of Kudos. Not strictly needed for the MVP write path, but the Figma design includes it as part of the canonical compose surface so we honour it in v1.

**Independent Test**: Open the modal, type `Cảm ơn bạn` into the textarea, select the text, click `B` (`C.1`) → the selection becomes bold (ID-27). Repeat for each toolbar button and confirm the analogous outcome.

**Acceptance Scenarios**:

1. **Given** text is selected in the textarea, **When** the user clicks `C.1` Bold (or presses ⌘B/Ctrl+B), **Then** the selection toggles bold formatting; if no text is selected, the cursor enters bold mode for the next typed characters (test case ID-27).
2. **Given** text is selected, **When** the user clicks `C.2` Italic, **Then** the selection toggles italic (test case ID-28).
3. **Given** text is selected, **When** the user clicks `C.3` Strikethrough, **Then** the selection toggles strikethrough (test case ID-29).
4. **Given** a multi-line selection exists, **When** the user clicks `C.4` Number list, **Then** the selected paragraphs become a numbered list; toggling again removes the list (test case ID-30).
5. **Given** the cursor is in the textarea with or without a selection, **When** the user clicks `C.5` Link, **Then** a URL prompt opens; on confirm, the entered URL is inserted as a link wrapping the selection (or as the URL text if no selection) and the prompt closes (test case ID-31). URL validation MUST: (a) require `http://` or `https://` scheme; (b) reject `javascript:`, `data:`, `vbscript:`, `file:`, and any other non-http(s) scheme (per constitution §IV XSS); (c) reject malformed URLs that fail `new URL(input)` parsing. Rejected input keeps the prompt open with an inline error.
6. **Given** text is selected, **When** the user clicks `C.6` Quote, **Then** the selection toggles a blockquote (test case ID-32).
7. The serialised message format MUST be the same shape on submit regardless of whether formatting was applied — see **Key Entities → Kudos** for the storage decision and [NEEDS-CLARIFICATION-2].

---

### User Story 5 — `@mention` a coworker inside the message (Priority: P2)

Inside the textarea, typing `@` opens a Sunner-name autocomplete; picking a result inserts a mention token referencing that user.

**Why this priority**: Mentions surface a Kudos to additional Sunners and unlock cross-team recognition. Distinct from the recipient field — a Kudos can mention many but is sent to one.

**Independent Test**: With a recipient already picked, type `Cảm ơn @Nguyen` into the textarea. After `@`, a dropdown of Sunner names matching `Nguyen` appears (ID-12, ID-33). Click `Nguyễn Văn A` → the textarea now contains `Cảm ơn @Nguyễn Văn A` rendered as a mention chip (ID-13).

**Acceptance Scenarios**:

1. **Given** the cursor is in the textarea, **When** the user types `@`, **Then** an inline autocomplete opens that is fed by `GET /api/users/search?q=<chars-after-@>` (test cases ID-12, ID-33).
2. **Given** the autocomplete is open, **When** the user picks a result, **Then** a mention token is inserted at the cursor and the dropdown closes (test case ID-13). The mention's stored representation is `@user_id` (or equivalent reference) so it survives display-name changes — see [NEEDS-CLARIFICATION-3].
3. **Given** the autocomplete is open, **When** the user presses `Escape` or clicks outside, **Then** the dropdown closes and the typed text stays in the textarea without a mention being created.
4. **Given** the autocomplete returns zero results for the typed query, **Then** the dropdown shows an empty message (re-use `kudosBoard.search.emptyResults`) and the user can keep typing or dismiss.
5. **Given** the cursor is in the textarea and the user types `@<own-name-prefix>`, **Then** the autocomplete includes the current viewer in the results (FR-020). Picking the viewer inserts a self-mention token, which `POST /api/kudos` accepts (resolved by user clarification, 2026-05-12 — self-mentions in the message body are explicitly allowed and distinct from the `sender_id <> recipient_id` recipient-field rule).
6. **Given** the user submits a Kudos containing a mention token whose `user_id` references a deactivated / deleted user (race between `@mention` autocomplete and submit), **Then** `POST /api/kudos` returns `400 mention_unknown`; the modal stays open and surfaces a non-blocking toast `Một số người được nhắc đến không còn hoạt động — vui lòng kiểm tra lại`, the offending mention is highlighted in the editor, and `Gửi` is re-enabled.

---

### User Story 6 — Send a Kudos anonymously (Priority: P2)

The user can flip the `Gửi ẩn danh` checkbox (`G`) so the Kudos is delivered with the sender's identity hidden on every public surface (Live board, Highlight carousel, notification, leaderboards). The recipient sees only the anonymous-name string the sender provides; the sender's real `user_id` is still recorded server-side for moderation / abuse reporting.

**Why this priority**: A real Sunner request — some recognition is more authentic when not tied to a name. Independent from US1 because anonymous=false is the default, so it doesn't block MVP.

**Independent Test**: Open the modal, click `G` Gửi ẩn danh → the checkbox shows checked and a text field for "anonymous display name" appears (ID-43). Uncheck → the field hides (ID-44). With the box checked + a display name + valid required fields, submit. The Kudos appears in the feed without the sender's avatar or name; the display string is the anonymous label.

**Acceptance Scenarios**:

1. **Given** the modal is open for the first time, **When** the user observes `G`, **Then** the checkbox is **unchecked** by default and no anonymous-name field is shown (test case ID-6).
2. **Given** the checkbox is unchecked, **When** the user clicks it, **Then** it becomes checked and the anonymous-name text input appears below it (test cases ID-41, ID-43).
3. **Given** the checkbox is checked, **When** the user clicks it again, **Then** it becomes unchecked and the anonymous-name field is hidden (test cases ID-42, ID-44).
4. **Given** the checkbox is checked, **Then** the anonymous-name field MUST be required and Zod-validated with `min(1).max(50)` before submit is allowed — submit is disabled until the name is non-empty (resolves the gap between the design's "show field" behaviour and form validity).
5. **Given** the user submits with `anonymous=true`, **Then** the payload includes `{ anonymous: true, anonymous_display_name: "<name>" }`, the server stores the real `sender_id` but does NOT return it in any read endpoint that powers public Kudos surfaces, and every read API surfaces the Kudos as `sender: { fullName: "<anonymous_display_name>", anonymous: true, avatarUrl: null, department: null, starLevel: 0, kudosReceivedCount: 0 }` instead of the real Sunner.
6. **Given** server-side filtering, **Then** the sender_id is still used to enforce the `sender_id <> recipient_id` constraint (per migration `20260512043658_kudos_board.sql` line 85) — you cannot send an anonymous Kudos to yourself.

**Note**: See [NEEDS-CLARIFICATION-1] regarding the database column for `anonymous_display_name` — the current migration's `public.kudos` table has no `is_anonymous` or `anonymous_name` columns. A follow-up migration is required.

---

### User Story 8 — Manage hashtag chips on the Kudos (Priority: P1)

The user adds 1 – 5 hashtags via the `+ Hashtag` opener; each pick renders as a chip in `E.2`. A chip's `x` removes it. Hashtag selection IS required (FR-002), but the interaction itself — open dropdown → pick → chip appears → click x → chip disappears — is its own behavioral contract distinct from US2's "is the form valid".

**Why this priority**: US1 cannot be completed end-to-end without exercising this interaction (a valid submission needs ≥1 chip), and the dropdown→chip flow is the only place in the modal where the user touches `GET /api/hashtags`. P1 because it is on the MVP critical path.

**Independent Test**: Open the modal. Click `+ Hashtag` → a dropdown of available hashtags appears, fed by `GET /api/hashtags` (ID-34). Pick `#TeamWork` → it appears as a chip in `E.2`, the dropdown closes. Add two more → 3 chips render side-by-side (ID-35). Click `x` on chip #1 → it disappears and the other two remain (ID-36).

**Acceptance Scenarios**:

1. **Given** the modal is open with zero hashtag chips, **When** the user clicks `+ Hashtag`, **Then** a dropdown opens fed by `GET /api/hashtags` (cached via `useHashtags()`) and renders every hashtag in `public.hashtags` not already chipped.
2. **Given** the dropdown is open, **When** the user picks a hashtag, **Then** a chip is appended to `E.2` with the hashtag's display name (e.g. `#TeamWork`), the dropdown closes, and `hashtag_ids` in form state appends the picked id (test case ID-34).
3. **Given** the user submits with exactly one chip + recipient + message, **Then** `POST /api/kudos` is issued with `hashtag_ids.length === 1` and returns 201 (test case ID-15).
4. **Given** the user has added five chips, **When** they observe `E.2`, **Then** all five chips are visible side-by-side (test case ID-35 extended) AND `+ Hashtag` is hidden so a 6th cannot be picked (test cases ID-16, ID-17, ID-53); the dropdown trigger reappears only after a chip is removed.
5. **Given** chips `Tag1` and `Tag2` are present, **When** the user clicks `x` on `Tag1`'s chip, **Then** `Tag1` disappears, `Tag2` remains, and `hashtag_ids` in form state drops `Tag1`'s id (test case ID-36).
6. **Given** a hashtag is already chipped, **When** the user re-opens the dropdown, **Then** that hashtag is either greyed-out or absent from the list — picking a duplicate must be impossible (covers the "duplicate hashtag" edge case below).

---

### User Story 7 — Cancel without sending (Priority: P3)

The user can close the modal at any time via `H.1` Hủy; no data is persisted and any in-flight uploads should be cancelled if technically possible.

**Why this priority**: Pure escape hatch. Easy to implement correctly once US1 is in place.

**Independent Test**: Open the modal, fill all required fields and upload one image, click `Hủy` → the modal closes immediately, the Live board scroll position is preserved, and no `POST /api/kudos` request appears in the network panel. Re-opening the modal shows empty form state — uploaded image references are dropped (ID-45).

**Acceptance Scenarios**:

1. **Given** the modal is open with any combination of dirty form fields, **When** the user clicks `H.1` Hủy, **Then** the modal closes and the form state is fully reset on next open (test case ID-45). The Kudos is **not** submitted and no toast appears.
2. **Given** the modal is open, **When** the user presses `Escape` or clicks the backdrop (if implemented per Live board's Dialog primitive), **Then** the same outcome as Hủy applies.
3. **Given** in-flight image uploads exist when Hủy is clicked, **Then** the client SHOULD `AbortController.abort()` those requests; orphaned uploads that complete despite the abort are tolerated (no UI consequence — clean-up is the upload endpoint's responsibility per [NEEDS-CLARIFICATION-4]).

---

### Edge Cases

- **Self-Kudos**: The DB enforces `sender_id <> recipient_id` (migration line 85). If the autocomplete somehow returns the current user (it should not — see API spec), `POST /api/kudos` will 400 with `kudos_self_send`. The client should pre-filter the current user out of the autocomplete results.
- **Whitespace-only recipient query**: The recipient input trims leading / trailing whitespace before querying the API (test case ID-10).
- **Special characters in recipient query** (`@`, `#`, `$`, …): The query is URL-encoded and forwarded; the API returns an empty list rather than 400 (test case ID-9).
- **Message at length boundary**: DB constraint is `char_length(message) BETWEEN 1 AND 2000`. Client MUST enforce the same range and surface an inline counter once the user types past 1900 characters; submit is blocked at >2000.
- **Duplicate hashtag**: A hashtag already in the chip list cannot be selected again — the dropdown should grey-out the already-picked entries.
- **All five image uploads in flight when Gửi is clicked**: Submit waits (or is disabled) until every upload resolves; pending uploads show a spinner on the thumbnail, failures show an `x` overlay.
- **Image upload size limit**: Reject files over the storage bucket's per-file limit (see [NEEDS-CLARIFICATION-5]) before sending bytes; show inline `Ảnh quá lớn` toast.
- **Mention of an inactive / deleted user (read path, historical Kudos)**: When a Kudos created in the past contains a mention whose `user_id` has since been deleted, the **read** surfaces (Live board feed, copy-link landing) MUST render that mention as plain text `@<deleted user>` — they don't reject the whole Kudos. This is a render-side concern of those surfaces, not this modal.
- **Mention of an inactive / deleted user (write path, this modal)**: When the *user being composed right now* tries to submit a Kudos containing a mention token whose target has been deactivated between picker and submit, `POST /api/kudos` returns `400 mention_unknown` and the modal handles it per US5 Scenario 6. The mention autocomplete itself only returns active Sunners, so the race window is narrow but non-zero.
- **Network failure on submit**: Surface a toast (`Gửi không thành công, vui lòng thử lại`) and keep the modal open with form state intact — no destructive close on error.
- **Unexpected 5xx on submit**: Treat any 5xx (including DB exceptions surfaced as `500 kudos_create_failed`) the same as a network failure: keep the modal open, show the retry toast, do not clear form state. No assumption about server-side recovery — the user re-clicks `Gửi` to retry.
- **Pre-launch / event closed**: If the Sun\* Awards event is not active (per `getEventConfig()` from `lib/content/event`), `POST /api/kudos` returns `403 event_closed`; the client surfaces a non-dismissable toast and disables `Gửi`.
- **Recipient deactivated between pick and submit**: The autocomplete returned the user, the sender picked them, but the user was deactivated (or deleted) before the sender clicks `Gửi`. The server resolves this by returning `400 recipient_unknown`; the modal stays open, the recipient field re-enters its invalid state with the inline message `Người nhận không khả dụng, vui lòng chọn lại`, and the chosen value is cleared so the user can re-pick.
- **Image upload retry**: When an individual upload fails (network blip, server 5xx, server-rejected MIME), the failed thumbnail renders with a retry affordance + remove `x`. Clicking retry re-issues the upload with the same file blob. Submit cannot proceed while any image is in `failed` state — the user must retry or remove it.
- **Image upload concurrency**: The client MAY upload all picked files in parallel (the API can handle it); a sensible cap of ≤3 concurrent uploads SHOULD be enforced to avoid bandwidth contention with the user's typing. This is a perf detail, not a correctness one.
- **Server-side mention validation**: The `POST /api/kudos` server-side handler MUST validate that every `user_id` embedded in mention tokens in `message` corresponds to an active Sunner; unknown mention ids cause `400 mention_unknown` so the client can surface a non-blocking warning toast and either drop the offending mention or refuse to submit (resolved per [NEEDS-CLARIFICATION-7] linkage — banning unknown mentions is the conservative default).
- **Mentioning yourself**: A sender MAY `@mention` themselves inside the message body — the autocomplete includes the current viewer and `POST /api/kudos` accepts it. The `sender_id <> recipient_id` constraint only applies to the dedicated recipient field, not to in-message mentions (resolved by user clarification, 2026-05-12).
- **Rate-limit exceeded**: When a sender exceeds the per-hour cap (see FR-019), `POST /api/kudos` returns `429 rate_limited` with a `Retry-After` header. The modal stays open with form state intact; the client surfaces a non-dismissable toast (`Bạn đã gửi quá nhiều Kudos. Vui lòng thử lại sau <N> phút.`) and `Gửi` is disabled until `Retry-After` elapses.
- **Paste of pre-formatted content**: When the user pastes content from another rich-text source (Slack, Google Docs), the editor MUST strip every formatting mark not in the supported six (bold, italic, strikethrough, ordered list, link, quote) and MUST strip embedded images / scripts / styles. Plain-text paste (Ctrl+Shift+V / ⌘⇧V) MUST also be supported.
- **Browser back-button while modal is open**: Treat as a Hủy (close + reset). The modal does not push a route entry on open, so the back navigation pops the underlying page; the client MUST `unmount` the modal before that navigation completes so the closing animation does not leak into the next page.

---

## Component Behavior *(from `list_design_items`)*

> Visual styling (colors, sizes, spacing, shadows) is **out of scope here** — fetched on demand at implementation time via `query_section` / `get_node`. This table is behavior + node id + validation only.

| Item | Node ID | Type | Behavior |
|------|---------|------|----------|
| **A** Title | `I520:11647;520:9870` | Label | Renders the literal `Gửi lời cám ơn và ghi nhận đến đồng đội`. Non-interactive. |
| **B** Người nhận field | `I520:11647;520:9871` | Form group | Wraps `B.1` label + `B.2` autocomplete input. Required. |
| **B.1** Title | `I520:11647;520:9872` | Label | Renders `Người nhận *`. Non-interactive. |
| **B.2** Search input | `I520:11647;520:9873` | Text input + chevron toggle | `placeholder="Tìm kiếm"`. **Typing**: trims whitespace, debounces ≥150 ms, calls `GET /api/users/search?q=<trimmed>`, renders a listbox dropdown with results. **Click chevron / arrow icon**: opens an empty listbox containing only the empty-state hint (`Hãy nhập để tìm kiếm`) so the chevron is symmetrical with the typing flow (resolved by user clarification, 2026-05-12). **Select a row**: stores `recipient_id` in form state and renders the chosen name in the input. **Blur with empty value**: enters invalid state (`aria-invalid="true"`) with `Không được để trống`. Required, type `string`, min length 1. Excludes the current viewer from results (FR-004). |
| **C** Toolbar | `I520:11647;520:9877` | Frame | Container for the six format buttons (`C.1`–`C.6`). |
| **C.1** Bold | `I520:11647;520:9881` | Toggle button | Toggles bold on the textarea selection. Sets `aria-pressed` to reflect active state. Keyboard shortcut ⌘B/Ctrl+B. |
| **C.2** Italic | `I520:11647;662:11119` | Toggle button | Toggles italic on selection. ⌘I/Ctrl+I. |
| **C.3** Strikethrough | `I520:11647;662:11213` | Toggle button | Toggles strikethrough on selection. (Figma calls this `Stroke` but it is the canonical strikethrough action — see ID-29.) |
| **C.4** Number list | `I520:11647;662:10376` | Toggle button | Wraps the selection in an ordered list; toggles off on second click. |
| **C.5** Link | `I520:11647;662:10507` | Action button | Opens a URL prompt; on confirm inserts a link wrapping the selection. Validates `http(s)://` shape before insertion. |
| **C.6** Quote | `I520:11647;662:10647` | Toggle button | Toggles blockquote on selection. |
| **D** Textarea | `I520:11647;520:9886` | Rich-text editor (contentEditable; **not** a native `<textarea>` — must support inline formatting marks and a mention chip atom) | `placeholder="Hãy gửi gắm lời cám ơn và ghi nhận đến đồng đội tại đây nhé!"`. Required, min 1, max 2000 (per `kudos.message` CHECK in migration). Supports `@mention` via inline autocomplete (US5). Empty → enters invalid state (`aria-invalid="true"`) with `Không được để trống` message on blur. |
| **D.1** Hint | `I520:11647;520:9887` | Label | Static text `Bạn có thể "@ + tên" để nhắc tới đồng nghiệp khác`. Non-interactive. |
| **E** Hashtag field | `I520:11647;520:9890` | Form group | Wraps `E.1` label + `+ Hashtag` button + `Tối đa 5` hint + `E.2` chip row. Required. |
| **E.1** Title | `I520:11647;520:9891` | Label | Renders `Hashtag *`. |
| **E.2** Tag group | `I520:11647;662:8595` | Chip row | Renders selected hashtags as chips with per-chip `x`. Click `+ Hashtag` opens a dropdown fed by `GET /api/hashtags`. Constraints: 1 ≤ count ≤ 5. Adding the 6th: button shows error toast `Tối đa 5 hashtag` (test cases ID-17, ID-53). Removing the last: chip-row container enters invalid state (`aria-invalid="true"`) with `Không được để trống` message on blur (test cases ID-14, ID-52). |
| **F** Image uploader | `I520:11647;520:9896` | Form group | Wraps `F.1` label + thumbnails + `F.5 + Image` button + `Tối đa 5` hint. Optional. |
| **F.1** Title | `I520:11647;520:9897` | Label | Renders `Image`. |
| **F.2 / F.3 / F.4** Thumbnails | `I520:11647;662:9197` / `662:9393` / `662:9439` | Image cell | Renders an uploaded image. Click `x` overlay: removes from form state (and from server bucket — see [NEEDS-CLARIFICATION-4]). |
| **F.5** + Image | `I520:11647;662:9132` | Button | Click: opens OS file picker with `accept="image/jpeg,image/png"`. On pick: client validates MIME and size, uploads to `POST /api/uploads/kudos-images`, on response appends to thumbnail list. Hidden when thumbnail count is 5; re-appears when count drops below 5. |
| **G** Gửi ẩn danh checkbox | `I520:11647;520:14099` | Checkbox + conditional input | Toggles a `boolean` in form state, default `false`. When `true`: an inline text input appears below for `anonymous_display_name` (required, 1 ≤ length ≤ 50). Submit reads both values into the API payload. |
| **H** Footer | `I520:11647;520:9905` | Frame | Wraps `H.1` + `H.2`. |
| **H.1** Hủy button | `I520:11647;520:9906` | Button | Click: closes the modal, fully resets form state on next open, aborts in-flight uploads. Always enabled. |
| **H.2** Gửi button | `I520:11647;520:9907` | Primary button | Disabled until: `recipient_id` chosen AND `message.length ≥ 1` AND `hashtag_ids.length ≥ 1` AND (anonymous=false OR `anonymous_display_name.length ≥ 1`) AND no image upload is in flight. On click: shows pending state, calls `POST /api/kudos`, on 201 closes modal and bubbles a success signal up so the Live board invalidates caches; on 4xx/5xx keeps modal open and shows the error toast. |

---

## UI/UX Requirements *(behavior only)*

### Layout flow

The modal is a centered overlay. Field order (top → bottom): A title → B recipient → C toolbar → D textarea → E hashtag → F image → G anonymous → H footer. This order is asserted by test case ID-3 and MUST NOT be reordered without re-validating with the spec test cases.

### Navigation Flow

- **Open from**: `A.1_Button ghi nhận` (`2940:13449`) on Sun\* Kudos Live Board (`MaZUn5xHXZ`).
- **Close to (cancel)**: Same Live Board, with the All Kudos feed scroll position preserved and no state change.
- **Close to (submit success)**: Same Live Board, with All Kudos / Highlight / personal-stats caches invalidated so the new Kudos appears at the top of the feed.
- **Close to (submit error)**: Modal stays open with form state intact; error surfaces as a non-blocking toast.
- The modal is **not** a route — see SCREENFLOW.md (Navigation Graph, edge labelled `open from A.1`).

### Responsive

- Modal MUST be operable at every viewport milestone the constitution mandates (see constitution §V). On the smallest mandated viewport the modal occupies the full viewport with the footer pinned to the bottom; on the larger viewports it renders as a centered overlay. The exact breakpoint values are owned by `design-style.md` (fetched at implementation time), not this spec.
- All interactive elements MUST satisfy WCAG 2.1 AA minimums per constitution §V (touch-target size, color contrast, focus-visible indication, keyboard navigability). Numeric thresholds are owned by the constitution, not this spec.
- The toolbar (`C`) MUST follow the WAI-ARIA **toolbar pattern**: a single composite control reachable by Tab; arrow keys move between buttons; Enter/Space activates the focused button. `C` carries `role="toolbar"` + `aria-label="Định dạng văn bản"` (`Format text` in en).
- The modal root MUST carry `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="<title-id>"` pointing at `A`'s rendered DOM id so assistive tech announces the title `Gửi lời cám ơn và ghi nhận đến đồng đội` on open.
- Toggle toolbar buttons (`C.1`–`C.4`, `C.6`) MUST set `aria-pressed` to reflect the active formatting state on the current selection; the URL-action button (`C.5`) MUST NOT use `aria-pressed`. Each button MUST have an `aria-label` describing the action (e.g. `In đậm` for `C.1`).
- Field labels (`B.1`, `E.1`, `F.1`) MUST be wired to their inputs via `<label for>` / `aria-labelledby`; the required-field asterisk (`*`) MUST also carry `aria-label="bắt buộc"` so it's not silently announced as a glyph.
- Error messages (`Không được để trống`, `Tối đa 5 hashtag`, `Định dạng file không hợp lệ`, etc.) MUST be exposed to assistive tech via `aria-describedby` on the offending field; the field MUST also set `aria-invalid="true"` until the user corrects it.
- The toast surface used for submit-error / rate-limit / mention-unknown messages MUST be a polite live region (`role="status"` or `aria-live="polite"`); the non-dismissable variants (rate-limit cooldown, event-closed) SHOULD be `role="alert"` / `aria-live="assertive"` since the user cannot proceed until they read them.

### Localization

- Vietnamese is the canonical surface; English copy comes via `next-intl` `kudosBoard.writeDialog.*`. Vietnamese strings from the Figma item descriptions are the source of truth:
  - Title: `Gửi lời cám ơn và ghi nhận đến đồng đội`
  - Recipient label / placeholder: `Người nhận *` / `Tìm kiếm`
  - Textarea placeholder: `Hãy gửi gắm lời cám ơn và ghi nhận đến đồng đội tại đây nhé!`
  - Textarea hint: `Bạn có thể "@ + tên" để nhắc tới đồng nghiệp khác`
  - Hashtag label: `Hashtag *` / `+ Hashtag` / `Tối đa 5`
  - Image label: `Image` / `+ Image` / `Tối đa 5`
  - Anonymous label: `Gửi lời cám ơn và ghi nhận ẩn danh`
  - Footer: `Hủy` / `Gửi`
  - Field error: `Không được để trống`
  - Hashtag-cap error: `Tối đa 5 hashtag`
  - File-type error: `Định dạng file không hợp lệ`

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render the **Viết Kudo** modal as an overlay over the Sun\* Kudos Live Board when the user clicks `A.1_Button ghi nhận` (`2940:13449`).
- **FR-002**: System MUST enforce three required fields client-side and server-side: `recipient_id` (UUID of an active Sunner other than the sender), `message` (1 ≤ length ≤ 2000), `hashtag_ids` (1 ≤ count ≤ 5).
- **FR-003**: System MUST disable `H.2 Gửi` until every required-field invariant in FR-002 is satisfied AND no image upload is in flight AND (anonymous=false OR `anonymous_display_name.length ≥ 1`).
- **FR-004**: System MUST autocomplete the recipient field against `GET /api/users/search?q=<trimmed>`, debounced ≥150 ms, and MUST exclude the current viewer from the result list.
- **FR-005**: System MUST persist created Kudos to `public.kudos` with `sender_id` set to the authenticated viewer and `recipient_id` set to the picked Sunner (DB CHECK enforces `sender_id <> recipient_id`).
- **FR-006**: System MUST persist selected hashtags to `public.kudos_hashtags` (one row per hashtag) within the same DB transaction as the parent Kudos.
- **FR-007**: System MUST cap attached images at 5; the `+ Image` button MUST hide at 5 thumbnails and re-appear when count drops below 5.
- **FR-008**: System MUST upload images to a private Supabase Storage bucket via a thin upload endpoint, and persist returned `storage_path` strings as rows in `public.kudos_images` ordered by upload order (`position`).
- **FR-009**: System MUST reject non-image file types client-side (`image/jpeg`, `image/png` only) and surface `Định dạng file không hợp lệ`.
- **FR-010**: System MUST default the `Gửi ẩn danh` checkbox to **unchecked**; when checked, MUST require an anonymous-display-name input (1 ≤ length ≤ 50).
- **FR-011**: System MUST close the modal on `H.1 Hủy` without persisting any data and MUST attempt to abort in-flight uploads.
- **FR-012**: System MUST close the modal on submit-success (`201` from `POST /api/kudos`) and MUST emit an event the parent Live board listens to in order to invalidate the All Kudos feed, the Highlight Kudos carousel, and the viewer's personal stats.
- **FR-013**: System MUST keep the modal open on submit-error and surface a non-blocking toast (`Gửi không thành công, vui lòng thử lại`).
- **FR-014**: System MUST support `@mention` inline in the textarea, fed by the same `/api/users/search` endpoint. Inserted mention tokens MUST reference the mentioned user's `user_id`, not just the display name.
- **FR-015**: System MUST support six rich-text actions: bold, italic, strikethrough, ordered list, link, quote (toolbar items C.1–C.6). Output format MUST be deterministically serialisable so the read surfaces render the same content the user saw (see [NEEDS-CLARIFICATION-2]).
- **FR-016**: System MUST treat the modal as authenticated-only; the open trigger (`A.1`) is only reachable from authenticated routes (auth gate is the Live board's middleware, not the modal's).
- **FR-017**: System MUST sanitise rendered Kudos message HTML on every read surface (per constitution §IV XSS) — `dangerouslySetInnerHTML` is forbidden; if HTML is the storage format, render via a sanitiser (e.g., DOMPurify) or store Markdown and render via a vetted renderer.
- **FR-018**: System MUST treat anonymous Kudos as identity-hidden on every public read surface (Live board, Highlight, Spotlight, leaderboards, notification, copy-link landing) while still recording `sender_id` server-side for moderation.
- **FR-019**: System MUST rate-limit Kudos creation per sender. Exact threshold (`N` per hour per `sender_id`) is owned by plan.md (see [NEEDS-CLARIFICATION-9]); the contract is fixed: `POST /api/kudos` returns `429 rate_limited` with a `Retry-After` header in seconds, and the client surfaces a non-dismissable toast until the cooldown elapses (resolved by user clarification, 2026-05-12).
- **FR-020**: The `@mention` autocomplete (US5) MUST include the current viewer in its results; self-mentions inside the message body are permitted (resolved by user clarification, 2026-05-12). This is independent of FR-004, which excludes the viewer from the **recipient** autocomplete.

### Technical Requirements

- **TR-001**: Submit MUST round-trip in <2 s p95 on a stable connection (constitution §V perf budget alignment). The pending state on `H.2` must appear within 50 ms of click to avoid double-submit.
- **TR-002**: Image upload endpoint MUST require auth (Supabase SSR client) and MUST store under a path keyed by sender + nanoid so collisions are impossible; the bucket MUST have RLS that grants `SELECT` only for the future `kudos_images.kudos_id` owner — i.e., after the Kudos row is created — by either: (a) uploading to a temp prefix that the `POST /api/kudos` server-side handler moves to the canonical location, or (b) writing the `kudos_images` row immediately on upload and gating reads by the parent kudos's existence (decision left to plan.md).
- **TR-003**: All Zod validation for the modal's payload MUST live in `lib/kudos/validation.ts` so the route handler and the client share the schema.
- **TR-004**: The recipient autocomplete and the `@mention` autocomplete MUST share the same `GET /api/users/search` endpoint and the same client-side request cache (TanStack Query). They MAY render different UIs.
- **TR-005**: The modal MUST be testable in isolation via Testing Library; the dialog primitive used MUST be the same `Dialog` component the Live board's `UserSearchOverlay` (`components/kudos/user-search-overlay.tsx`) already mounts — see plan.md follow-up.
- **TR-006**: Mention tokens MUST survive a JSON round-trip — i.e., the storage format MUST encode `user_id` reference alongside the visible text so future renames don't break old Kudos.

### Key Entities

- **Kudos** (`public.kudos`, migration `20260512043658`):
  Fields read/written by the modal: `id` (server-generated UUID), `sender_id` (auth.users.id of viewer), `recipient_id` (auth.users.id of picked Sunner), `message` (TEXT, 1..2000), `has_attachments` (BOOLEAN, derived = `image_ids.length > 0`), `created_at` (auto).
  **Schema gaps** identified by this spec: `is_anonymous BOOLEAN NOT NULL DEFAULT false` and `anonymous_display_name VARCHAR(50)` columns are NOT yet on the table. A follow-up migration is needed before US6 can ship. See [NEEDS-CLARIFICATION-1].

- **Kudos hashtag** (`public.kudos_hashtags`, M2M): `(kudos_id, hashtag_id)`. Inserted in the same transaction as the parent Kudos. App layer enforces 1..5; DB layer has no count CHECK.

- **Kudos image** (`public.kudos_images`): `id`, `kudos_id`, `storage_path` (1..1024 chars), `position` (0..4, unique per kudos_id). Inserted after the upload returns a stable storage path. Max 5 enforced by both the CHECK and the unique constraint.

- **Mention token** (in-message reference, no dedicated table): Embedded inside `message`. Storage format TBD ([NEEDS-CLARIFICATION-2/3]) but MUST encode `user_id` so renames don't orphan mentions.

- **Recipient candidate** (read-only DTO from `GET /api/users/search`): `{ id, fullName, avatarUrl, department, starLevel, kudosReceivedCount }` per `UserSummary` in `types/kudos.ts` — already used by the Live board's A.2 overlay.

- **Hashtag** (read-only DTO from `GET /api/hashtags`): `{ id, name, slug }` per `Hashtag` in `types/kudos.ts`.

---

## API Dependencies

| Endpoint | Method | Purpose | Triggered by | Status |
|----------|--------|---------|--------------|--------|
| `/api/users/search?q=<chars>` | GET | Recipient autocomplete + `@mention` autocomplete (FR-004, FR-014) | Each debounced keystroke in B.2; each character after `@` in D | **Exists** (Live board US13) |
| `/api/hashtags` | GET | Hashtag dropdown options (E.2) | Open of the `+ Hashtag` dropdown | **Exists** (Live board US3) |
| `/api/uploads/kudos-images` | POST `multipart/form-data` | Upload one image, return `{ id, storage_path }` (FR-007, FR-008) | Each picked file in F.5 | **New** — see [NEEDS-CLARIFICATION-4] |
| `/api/uploads/kudos-images/:id` | DELETE | Drop an uploaded image that the user removed before submit, or that was orphaned by `Hủy` (FR-008, FR-011). Returns 204 / 404 (idempotent) | `F.2`/`F.3`/`F.4` `x` click; `H.1` Hủy with in-flight or resolved uploads | **New** — see [NEEDS-CLARIFICATION-4] (orphan-sweep cron is the fallback for clients that never call DELETE) |
| `/api/kudos` | POST | Create the Kudos row + hashtag rows + image rows in a single transaction (FR-005, FR-006, FR-012) | `H.2 Gửi` click | **New** — the Live board's US1 contracted this and this spec defines it |

### `POST /api/kudos` — payload contract (predicted)

```jsonc
// Request body — application/json
{
  "recipient_id": "00000000-0000-4000-8000-000000000007",  // UUID, required
  "message": "Cảm ơn anh đã hỗ trợ team mình!",           // 1..2000 chars, required
  "hashtag_ids": [                                          // 1..5, required
    "tag-creative",
    "tag-team-player"
  ],
  "image_ids": [                                            // 0..5, optional, order preserved
    "img-01HM3...",
    "img-01HM4..."
  ],
  "anonymous": false,                                       // boolean, default false
  "anonymous_display_name": null                            // required string when anonymous=true
}
```

```jsonc
// Response 201 — application/json, shape matches the existing `KudosCard` DTO
{
  "data": {
    "id": "00000000-0000-4000-8000-0000000000a1",
    "sender": { /* anonymised iff anonymous=true */ },
    "recipient": { /* UserSummary */ },
    "message": "Cảm ơn anh đã hỗ trợ team mình!",
    "hashtags": [ /* Hashtag[] */ ],
    "images": [ /* KudosImage[] */ ],
    "likeCount": 0,
    "createdAt": "2026-05-12T08:15:23Z",
    "viewerHasLiked": false,
    "viewerIsSender": true
  }
}
```

**Error envelopes** (per `lib/api/respond.ts`):
- `400 invalid_payload` — Zod-rejected body.
- `400 kudos_self_send` — `recipient_id === viewer.id` (defensive; UI prefilters).
- `400 recipient_unknown` — `recipient_id` references a deleted / deactivated user (race between picker and submit).
- `400 hashtag_unknown` — at least one `hashtag_id` not in `public.hashtags`.
- `400 image_unknown` — at least one `image_id` not owned by sender or already claimed by a different kudos.
- `400 mention_unknown` — at least one `user_id` embedded in a mention token is not an active Sunner.
- `401 unauthorized` — no Supabase session.
- `403 event_closed` — `getEventConfig().status !== 'active'`.
- `429 rate_limited` — sender exceeded the per-hour Kudos cap (FR-019); response carries a `Retry-After` header in seconds.
- `500 kudos_create_failed` — DB exception.

---

## State Management

- **Local form state** (component-scoped via `useState`/`useReducer`): `recipientId`, `recipientLabel`, `message` (rich-text doc + plain text shadow for length validation), `hashtagIds`, `imageRefs` (each `{ id, storagePath, status: 'uploading' | 'ready' | 'failed' }`), `anonymous`, `anonymousDisplayName`, `submitState` (`'idle' | 'pending'`).
- **Server cache (TanStack Query)**:
  - `useUsersSearch(q)` — shared between recipient field and `@mention`.
  - `useHashtags()` — already used by Live board filter; mount-once.
  - On submit-success, the modal MUST call `queryClient.invalidateQueries` for: `['kudos', 'allFeed', ...]`, `['kudos', 'highlight', ...]`, `['kudos', 'mystats']`, and `['kudos', 'spotlight']` (anonymous mode still mutates spotlight node count). The Live board spec §State Management already lists these keys.
- **Optimistic update**: NOT recommended for v1 — Kudos creation must reconcile server-assigned id, created_at, and (for anonymous) the redacted DTO. Wait for the 201 then invalidate.
- **Persisted draft**: Out of scope for v1 — closing the modal discards everything (test case ID-45). A future "save as draft" feature could persist to `localStorage`.

---

## Success Criteria *(mandatory)*

- **SC-001**: Submit success rate ≥ 99% over a 7-day window (excluding network failures), measured as `count(POST /api/kudos 201) / count(POST /api/kudos *)`.
- **SC-002**: P95 modal open-to-submit latency for a text-only Kudos with one hashtag is ≤ 8 s (median user behaviour, not a perf target on the page).
- **SC-003**: ≥ 30% of created Kudos include at least one image, and ≥ 5% include at least one `@mention` — signals the polish features (US3, US5) are usable, not just discoverable.
- **SC-004**: Zero recorded incidents of stored XSS via Kudos message body in production (constitution §IV).
- **SC-005**: 100% of P1 + P2 user stories (US1–US6) covered by automated tests (vitest for unit/integration, Playwright for E2E) before the feature is enabled in production.

---

## Out of Scope

- The Sun\* Kudos Live Board itself (specs: [`MaZUn5xHXZ`](../MaZUn5xHXZ-sun-kudos-live-board/spec.md)).
- Editing or deleting a sent Kudos — the live board spec lists this as deferred; this modal is **create-only**.
- Drafts / autosave of in-progress compositions.
- File types other than `image/jpeg` and `image/png` (e.g. `.heic`, `.webp`, `.gif`) — tracked separately.
- Inline reply / comment threads on a Kudos.
- Bulk-send / multi-recipient Kudos (the recipient field is strictly singular).
- Moderation tooling for anonymous Kudos (sender lookup, takedown) — admin surface, separate spec.
- Mention notifications (the email / notification path triggered by `@mention`) — owned by the notifications service, out of this modal's scope.

---

## Dependencies

- [x] Constitution document exists (`.momorph/constitution.md`)
- [x] Screen flow documented (`.momorph/contexts/SCREENFLOW.md` — updated 2026-05-12)
- [x] Live board spec exists (`.momorph/specs/MaZUn5xHXZ-sun-kudos-live-board/spec.md`)
- [x] Kudos DB migration exists (`supabase/migrations/20260512043658_kudos_board.sql`) — covers `kudos`, `kudos_hashtags`, `kudos_images`
- [ ] **Migration follow-up**: add `is_anonymous` + `anonymous_display_name` columns to `public.kudos` — required before US6 ships ([NEEDS-CLARIFICATION-1])
- [ ] **API contract**: image upload endpoint design — see [NEEDS-CLARIFICATION-4]
- [ ] **Storage decision**: serialisation format for rich-text message body — see [NEEDS-CLARIFICATION-2]
- [ ] **Storage decision**: in-message mention token format — see [NEEDS-CLARIFICATION-3]
- [ ] Reuse of `components/kudos/user-search-overlay.tsx`'s `Combobox` + `useDebounce` patterns for the recipient field

---

## Open Questions / `[NEEDS CLARIFICATION]`

> Three previous open questions were resolved by user clarification on 2026-05-12:
> ✅ **Recipient chevron** — opens an empty listbox with the `Hãy nhập để tìm kiếm` hint (see Component Behavior B.2).
> ✅ **Self-mention** — allowed; the `@mention` autocomplete includes the current viewer (FR-020, US5 Scenario 5).
> ✅ **Rate limit** — yes, per-hour cap per sender (FR-019); exact number deferred to plan.md → see [NEEDS-CLARIFICATION-9].

These items remain blocking for plan / tasks. They should resolve before US6 (anonymous) or the rich-text storage decision (US4/US5) can be implemented end-to-end.

- **[NEEDS-CLARIFICATION-1] Anonymous columns on `public.kudos`**
  The current migration has neither `is_anonymous` nor `anonymous_display_name`. Options:
  (a) follow-up migration adds both columns to `kudos`;
  (b) move anonymity to a sibling table `kudos_anonymous` keyed by `kudos_id`;
  (c) drop US6 from v1.
  **Recommendation**: (a) — single table keeps the read path simple; the column count is small.

- **[NEEDS-CLARIFICATION-2] Rich-text serialisation**
  The toolbar supports six formatting actions. Storage format options:
  (a) plain text (drop rich-text; `kudos.message` stays TEXT) — simplest, but loses Figma fidelity;
  (b) Markdown (`kudos.message` stays TEXT, sanitised via a Markdown renderer on read) — round-trips cleanly, integrates with `@mention` token syntax;
  (c) HTML (sanitised via DOMPurify on every read) — flexible but invites XSS exposure (constitution §IV) and DB bloat;
  (d) ProseMirror JSON (`kudos.message` becomes JSONB).
  **Recommendation**: (b) Markdown with a vetted renderer (e.g., `remark` + `rehype-sanitize`) — best balance of constitution compliance, fidelity, and round-trippability.

- **[NEEDS-CLARIFICATION-3] Mention token format**
  Options (assuming markdown):
  (a) `@[Display Name](user:00000000-...)`;
  (b) `[@Display Name](/users/00000000-...)`;
  (c) MDX-style `<Mention id="..." />` (forces MDX renderer).
  **Recommendation**: (a) — markdown-extension with a dedicated `user:` URI scheme; renderer recognises and renders as a chip.

- **[NEEDS-CLARIFICATION-4] Image upload endpoint design**
  Two viable shapes:
  (a) **Pre-signed URL flow**: `POST /api/uploads/kudos-images/sign` returns a Supabase Storage pre-signed URL → client `PUT`s the bytes directly → on `POST /api/kudos`, server validates the storage path is owned by the sender;
  (b) **Server-proxied flow**: `POST /api/uploads/kudos-images` accepts `multipart/form-data`, server validates + uploads to bucket, returns `{ id, storage_path }`.
  **Recommendation**: (b) for v1 — server can enforce MIME + size + RLS uniformly; (a) is a perf optimisation for later.

- **[NEEDS-CLARIFICATION-5] Image size limit**
  No explicit limit in the design or test cases. Storage bucket has a per-file ceiling. Pick a number (e.g. 10 MB) and surface in the client validation message.

- **[NEEDS-CLARIFICATION-6] Anonymity audit trail**
  If we keep `sender_id` on anonymous Kudos for moderation (recommended), do we surface it in an admin UI? If yes, that admin path is out-of-scope for this spec but should be tracked separately.

- **[NEEDS-CLARIFICATION-7] Mention notification**
  Does mentioning a user create an inbox / notification row? The notification system already exists. The trigger path (and rate limits) live in the notifications service, not this modal.

- **[NEEDS-CLARIFICATION-9] Rate-limit threshold (FR-019)**
  The contract is fixed (`429 rate_limited` + `Retry-After`); the magnitude is not. Options for plan.md:
  (a) 30 Kudos / hour / sender (suggested starting point — generous for normal users, blocks scripted abuse);
  (b) 60 / hour (loose);
  (c) tiered by recipient (1 / hour / sender-recipient pair) to prevent harassment-by-volume on a single colleague.
  Decision belongs in plan.md once we know the expected baseline volume.

---

## Notes

- The screenflow / spec was authored after `momorph.screenflow` (subagent run 2026-05-12) updated `.momorph/contexts/SCREENFLOW.md` to include the modal as **screen #6** (modal overlay, not a route). All entry / exit edges in this spec are consistent with that update.
- Vietnamese is the canonical microcopy source — the en bundle is a translation layer per the Live board's existing `next-intl` setup.
- The Live board's `UserSearchOverlay` (`components/kudos/user-search-overlay.tsx`) already implements debounced `GET /api/users/search` + `Combobox` + `useDebounce(200)` — implementation MUST reuse that primitive for the recipient field rather than re-implementing.
- The fix shipped in commit `3517530` (`fix(kudos): emit UUID-format mock kudos ids`) is a prerequisite for the mock-data version of this modal; without UUID-shaped ids the `POST /api/kudos` round-trip and the subsequent like toggle on the new card both 400.
