# Screen Flow: Countdown — Prelaunch page

## Screen Info

| Property | Value |
|----------|-------|
| **Figma Frame ID** | 8PJQswPZmU (node 2268:35127) |
| **Figma Link** | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2268-35127 |
| **Screen Group** | Pre-launch (Public / Gated) |
| **Status** | discovered |
| **Discovered At** | 2026-05-11 |
| **Last Updated** | 2026-05-11 |

> This file is the short flow-map entry. The full feature spec, plan, and tasks will be generated later into the sibling files (`spec.md`, `plan.md`, `tasks.md`) inside this same folder.

---

## Purpose

A minimal "pre-launch" teaser shown in place of the full SAA 2025 application before the gala/site officially goes live. The page is intentionally bare: a full-bleed brand key visual, the Vietnamese caption **"Sự kiện sẽ bắt đầu sau"** ("The event will start in"), and a three-tile **DAYS / HOURS / MINUTES** countdown that ticks toward the configured event start datetime. There is no header, footer, sign-in CTA, email-capture form, social-media row, or any other interactive element on this page.

The page exists so the project can be deployed before the application is feature-complete (or while authentication / content is still gated), without revealing the in-flight surface.

---

## Entry Points (Incoming)

| Source | Trigger | Condition |
|--------|---------|-----------|
| Direct URL | User opens `/` or a pre-launch alias (e.g. `/coming-soon`) | Gating flag is on (`PRELAUNCH_MODE=true` or `now < eventStart - cutoffWindow`) — TBD with ops |
| Any other route | Server / middleware redirect | Pre-launch mode active; all routes funnel here except `/login` (if exposed) and static assets |
| Browser refresh | Auto | Stays on pre-launch page as long as the gating condition is still true |

The pre-launch route is **public** — it does not require authentication. The exact gating mechanism (env flag vs. feature flag vs. time-based) is an ops decision and is captured as an open question, not enforced by this spec.

---

## Key Components & Interactions

### 1. Background key visual (`MM_MEDIA_BG Image` + `Cover` overlay)
- Full-viewport brand background image with a darkened cover overlay.
- Non-interactive (decoration only).

### 2. Caption: "Sự kiện sẽ bắt đầu sau"
- Static, non-interactive text.
- Localization: at minimum Vietnamese (the Figma copy); English variant TBD (likely "Event starts in" if the language switcher is honored on this page — currently not present in the design).

### 3. Countdown timer (`Countdown time` → `Time`)
Three side-by-side tiles rendered as LED-style two-digit displays. The countdown ticks **per minute** (no seconds tile), consistent with the Homepage SAA countdown.

| Tile | Label | Value | Behavior |
|------|-------|-------|----------|
| `1_Days` | `DAYS` | `00`–`NN` | Remaining whole days until event start. Shows `00` when less than 1 day remains. |
| `2_Hours` | `HOURS` | `00`–`23` | Remaining whole hours within the current day. Any out-of-range or invalid value renders as `00`. |
| `3_Minutes` | `MINUTES` | `00`–`59` | Remaining whole minutes within the current hour. Any out-of-range or invalid value renders as `00`. |

Rules (derived from the upstream test cases):
- All values are always rendered as **two digits with a leading zero** (`05`, `09`, `00`).
- Negative or out-of-range values render as `00` rather than throwing or hiding the tile.
- Once the target datetime is reached or passed, **all three tiles freeze at `00`**; no auto-transition to the live app occurs on this page (the redirect into the launched experience is the responsibility of the gating middleware / a manual ops flip).
- The countdown source is the same configured event start datetime used by Homepage SAA (`/event/config` or build-time env var — to be aligned with that screen).

### 4. No other interactive elements
The Figma frame contains no buttons, links, email/notify form, social icons, language switcher, header, or footer. Any temptation to add a "Notify me" or social row is **out of scope** for this screen and must be raised as a design change first.

---

## Exits (Outgoing)

The page has **no in-page navigation triggers**. Users move off the pre-launch page only by:

| Trigger | Destination | Notes |
|---------|-------------|-------|
| Ops flips the gating flag (or `now >= eventStart`) + user reloads / re-navigates | [Login](../GzbNeVGJHz-login/) → then [Homepage SAA](../i87tDx10uM-homepage-saa/) | Server / middleware stops redirecting to pre-launch and serves the real app routes |
| User opens an external URL / closes tab | External / exit | Browser-level, not driven by the page |

There is no "Enter site" button or auto-redirect baked into this screen — the transition out is purely ops-controlled.

---

## Data Needs

| Data | Source | Notes |
|------|--------|-------|
| `eventStart` (ISO-8601 with timezone) | Same source as Homepage SAA countdown — env var (build-time) or `GET /event/config` (run-time) | Required. If missing or unparseable, fall back to all-`00` tiles + a non-blocking placeholder; do not crash. |
| `prelaunchMode` flag | Env var / feature flag (TBD with ops) | Drives whether this screen is served at `/` instead of the full app |
| Locale (Vietnamese default) | Inherits from app i18n if/when wired | Currently single-locale (vi); English copy TBD |

**No email capture, no analytics form, no submissions** — the page is read-only.

---

## Edge Cases & Notes

- **Clock skew**: countdown is computed against the client clock. Acceptable variance: ±60s (matches Homepage spec).
- **Event already started**: tiles freeze at `00`/`00`/`00`; caption remains visible. Ops are expected to disable pre-launch mode at or before that moment so users actually see the real app.
- **Invalid / missing event datetime**: render `00`/`00`/`00`, log a warning; do not show a user-facing error (page must stay presentable for marketing).
- **Reduced motion / accessibility**: the LED-style display is decorative; the underlying numbers should be exposed via accessible text (aria-label per tile, e.g. `"3 days remaining"`).
- **Refresh behavior**: each mount recomputes from the configured target; values do not depend on local storage.

---

## Open Questions

- **Gating mechanism**: env flag vs. `/event/config` flag vs. middleware time check — confirm with ops/backend.
- **Route**: does pre-launch sit at `/` (replacing Homepage SAA) or at a dedicated path like `/coming-soon`? Either works; needs decision before middleware is wired.
- **Language switcher**: the Figma frame omits the header — do we still want a vi/en toggle on this page, or is it strictly Vietnamese until launch?
- **Auto-transition on `eventStart`**: do we auto-redirect users off this page when the countdown hits zero, or wait for the ops flag flip?
