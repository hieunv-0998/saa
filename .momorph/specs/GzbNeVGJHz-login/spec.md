# Feature Specification: Login

**Frame ID**: `GzbNeVGJHz`
**Frame Name**: `Login`
**File Key**: `9ypp4enmFmdK3YAFJLIu6C`
**Created**: 2026-05-06
**Status**: Draft

---

## Overview

The Login screen is the unauthenticated entry point to the **Sun Annual Awards 2025 (SAA 2025)** application. It presents a branded hero ("ROOT FURTHER") and a single sign-in path: **Google OAuth**. There is no email/password form. Once authenticated, the user is redirected to the application's main (post-login) page.

The screen also exposes a **Language switcher** (default `VN`) in the header so users can localize the interface before signing in.

**Target users**: Sun* employees and authorized participants of SAA 2025 with corporate Google Workspace accounts.

**Business context**: Single-sign-on through Google is the only supported credential path because all eligible participants already have Google Workspace identities issued by the organization. Restricting authentication to Google reduces account-management overhead and aligns with corporate identity requirements.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in with Google (Priority: P1)

An unauthenticated visitor opens the Login screen and signs in with their Google account so they can enter the SAA 2025 application.

**Why this priority**: This is the only authentication entry point. Without it, no user can access any other screen — it is the MVP of the entire product.

**Independent Test**: Visit `/login` while signed out, click **LOGIN With Google**, complete Google OAuth with a valid account, and verify redirection to the main application page with an authenticated session.

**Acceptance Scenarios**:

1. **Given** the user is not authenticated, **When** they navigate to the Login screen, **Then** the screen renders with the hero ("ROOT FURTHER"), the welcome descriptions, and the **LOGIN With Google** button enabled.
2. **Given** the Login screen is displayed, **When** the user clicks **LOGIN With Google**, **Then** the Google OAuth consent flow is initiated (new tab or popup) and the button enters a disabled + loading state.
3. **Given** the user successfully completes Google OAuth with a valid, allowed account, **When** the OAuth callback returns, **Then** a session is established, the user profile is hydrated, and the user is redirected to the main application page.
4. **Given** the user closes the OAuth popup or denies consent, **When** they return to the Login screen, **Then** the button returns to the enabled idle state and no error toast is shown (silent cancellation).
5. **Given** OAuth completes but the backend rejects the user (account not allowed, server error, network failure), **When** the callback is processed, **Then** the user remains on `/login`, the button returns to idle, and a non-blocking error message is shown explaining the failure.

---

### User Story 2 - Authenticated user is redirected away from Login (Priority: P1)

An authenticated user who reaches `/login` directly (typed URL, stale bookmark, browser back button) is automatically redirected to the main application so they never see the Login UI in a logged-in state.

**Why this priority**: Showing the Login screen to an authenticated user is confusing and can lead them to log out or re-authenticate unnecessarily. This guard is a baseline correctness requirement that ships with US1.

**Independent Test**: While authenticated in another tab, navigate to `/login` and verify automatic redirection to the main application page without the Login UI rendering.

**Acceptance Scenarios**:

1. **Given** the user has a valid session, **When** they visit `/login`, **Then** the request is intercepted on the server and redirected to the main application page before any Login UI is rendered.
2. **Given** the user logs out from any authenticated page, **When** the logout completes, **Then** they are redirected to `/login` and the screen is rendered in its unauthenticated state.

---

### User Story 3 - Switch interface language (Priority: P2)

A user opens the Login screen with the default Vietnamese (`VN`) locale and switches to another supported language so the welcome content reads in their preferred language.

**Why this priority**: Localization is a marketing-quality requirement — important for inclusivity but does not block authentication. Login can ship in `VN` only and add languages incrementally.

**Independent Test**: On the Login screen, click the language selector, choose a non-default language, and verify the hero copy, button label, and footer re-render in the chosen locale and that the selection persists across reload.

**Acceptance Scenarios**:

1. **Given** the Login screen is displayed, **When** the user observes the language selector, **Then** it shows the Vietnam flag icon, the code `VN`, and a down chevron by default.
2. **Given** the language selector is closed, **When** the user clicks it, **Then** a dropdown opens listing the supported languages.
3. **Given** the language dropdown is open, **When** the user selects a different language, **Then** the dropdown closes, the selector updates to the chosen flag/code, and all visible localized strings (hero title, descriptions, button label, footer) re-render in that language.
4. **Given** the user has chosen a non-default language, **When** they reload the page or sign in, **Then** the chosen language is restored from a persisted preference.

---

### Edge Cases

- **Already-authenticated session expiring during Login render**: server-side guard (US2) is the source of truth; if the session lapses between guard check and click, treat OAuth as a fresh login.
- **Concurrent clicks on Login button**: multiple rapid clicks must trigger only one OAuth flow (button must be disabled immediately on first click).
- **Browser blocks popups**: if OAuth popup is blocked, fall back to full-page redirect for the OAuth flow.
- **Network failure during OAuth callback**: surface a retryable error; do not leave the button stuck in loading state.
- **Logo and footer are non-interactive**: clicks/hovers on the logo or footer must produce no navigation, no console errors, and no visual press state.
- **Page scroll**: footer remains fixed at the bottom of the viewport regardless of scroll position; key visual is part of the hero, not fixed.
- **Unsupported language in stored preference**: if the persisted locale is no longer supported, fall back to `VN` silently.
- **Slow OAuth backend**: button shows loading state indefinitely until callback resolves or a client timeout (recommend 30s) surfaces a retry message.

---

## UI/UX Requirements *(from Figma)*

### Screen Components

Each row references the Figma `Node ID` so implementers can fetch CSS/assets via `query_section`, `get_node`, or `list_media_nodes` at implementation time.

| Node ID            | No.  | Component                | Type     | Description                                               | Interactions                                              |
| ------------------ | ---- | ------------------------ | -------- | --------------------------------------------------------- | --------------------------------------------------------- |
| `662:14391`        | A    | mms_A_Header             | INSTANCE | Top header row containing logo (left) and language (right) | Container — non-interactive itself                       |
| `I662:14391;186:2166` | A.1  | mms_A.1_Logo             | FRAME    | SAA 2025 logo, top-left of header                         | Display only — no click, no hover effect                 |
| `I662:14391;186:1601` | A.2  | mms_A.2_Language         | FRAME    | Language switcher with flag + code (`VN` default) + chevron | Click opens dropdown; hover shows pointer/highlight     |
| `662:14393`        | B    | mms_B_Bìa (Cover)        | FRAME    | Hero / cover container                                    | Container                                                 |
| `662:14395`        | B.1  | mms_B.1_Key Visual       | FRAME    | Hero key visual / background artwork (with title "ROOT FURTHER") | Display only                                       |
| `662:14753`        | B.2  | mms_B.2_content          | TEXT     | Welcome copy: "Bắt đầu hành trình của bạn cùng SAA 2025." and "Đăng nhập để khám phá!" | Display only — not selectable/interactive |
| `662:14425`        | B.3  | mms_B.3_Login            | FRAME    | "LOGIN With Google" button (Google icon + label)          | Click → Google OAuth; hover → elevated/shadow state; disabled + loader during auth |
| `662:14388`        | C    | mms_C_Keyvisual          | GROUP    | Decorative key visual asset group                         | Display only                                              |
| `662:14447`        | D    | mms_D_Footer             | INSTANCE | Footer fixed at viewport bottom (Sun* © 2025 copyright)   | Display only — no click/hover                            |

### Component Behavior Detail

#### A.1 — Logo (`I662:14391;186:2166`)
- **Type**: Display element
- **Behavior**: Non-interactive (no click, no hover, no link)
- **Position constraint**: Top-left of header across all viewport sizes
- **Source**: Static asset (downloaded at implementation time via `list_media_nodes`/`get_media_files`)

#### A.2 — Language switcher (`I662:14391;186:1601`)
- **Type**: Button + dropdown (combobox-like)
- **Default value**: `VN` with Vietnam flag icon and down chevron
- **Interactions**:
  - **Click**: toggle dropdown open/close
  - **Hover**: cursor changes to pointer; selector becomes highlighted
  - **Select item**: dropdown closes, selector updates, locale changes immediately, preference persists
- **Validation**: only languages in the supported list may be selected (enum constrained client-side)
- **State transitions**: `closed` → `open` → `closed (with new selection)` | `closed (no change)`
- **Accessibility**: must expose `aria-expanded`, `aria-haspopup="listbox"`, and a labeled list of options

#### B.2 — Hero content (`662:14753`)
- **Type**: Static localized text
- **Strings (VN default)**:
  - Title: `ROOT FURTHER` (rendered inside B.1 key visual)
  - Description line 1: `Bắt đầu hành trình của bạn cùng SAA 2025.`
  - Description line 2: `Đăng nhập để khám phá!`
- **Behavior**: not selectable, not interactive; re-renders when locale changes

#### B.3 — LOGIN With Google button (`662:14425`)
- **Type**: Primary button with leading Google icon and label `LOGIN With Google`
- **Interactions**:
  - **Click (idle)**: initiate Google OAuth (popup preferred; fall back to full-page redirect if popup blocked); transition to `loading`
  - **Click (loading)**: no-op (button is disabled)
  - **Hover (idle)**: elevated/shadow state
- **State transitions**:
  - `idle` → user clicks → `loading` (disabled, spinner visible)
  - `loading` → success callback → redirect to main app (component unmounts)
  - `loading` → error/cancel → `idle` (loader cleared; on error, error message rendered near button)
- **Validation**: button has no input — backend validates Google token in callback handler
- **Accessibility**: `<button type="button">` with `aria-busy` while loading; loading announcement via `aria-live`

#### D — Footer (`662:14447`)
- **Type**: Static informational footer
- **Behavior**: Non-interactive, fixed at the bottom of the viewport regardless of scroll
- **Content**: Copyright line (e.g., `Sun* © 2025`)

### Navigation Flow

- **Entry**:
  - Direct URL (`/login`)
  - Logout from any authenticated screen → redirected here
- **Exit**:
  - Successful Google OAuth → main application page
  - Authenticated user opening `/login` → server-side redirect to main application page (no UI render)
- **Triggers**:
  - **LOGIN With Google** click → OAuth initiation → callback → session → redirect

### Visual Requirements

- Responsive across mobile, tablet, and desktop breakpoints (per constitution §V Responsive Web Design)
- The header's logo (A.1) stays anchored top-left and the language selector (A.2) stays anchored top-right at all sizes
- The footer (D) stays fixed at the viewport bottom at all sizes
- No layout-blocking animations; only the button hover elevation and the loader spinner are animated
- WCAG 2.1 AA: keyboard operability (button + dropdown), visible focus indicators, screen-reader labels for the Google button, language selector, and loading state

> **Note**: Specific colors, fonts, paddings, radii, and shadow values are intentionally NOT documented here — they are fetched from Figma at implementation time via `query_section` and `get_node` against the Node IDs above.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render the Login screen only for unauthenticated visitors; authenticated visitors MUST be redirected to the main application page on the server side before the Login UI renders.
- **FR-002**: System MUST offer Google OAuth as the sole sign-in path; no email/password form is rendered.
- **FR-003**: Users MUST be able to initiate Google OAuth by clicking **LOGIN With Google**.
- **FR-004**: System MUST disable the **LOGIN With Google** button and display a loading indicator while OAuth is in progress.
- **FR-005**: System MUST establish a server-validated session on successful OAuth and redirect the user to the main application page.
- **FR-006**: System MUST keep the user on `/login` and show a recoverable error message if OAuth fails for reasons other than user cancellation.
- **FR-007**: System MUST silently return the button to `idle` if the user cancels OAuth (closes popup / denies consent).
- **FR-008**: System MUST default the language selector to Vietnamese (`VN`) with the Vietnam flag icon and a down chevron.
- **FR-009**: Users MUST be able to open the language dropdown by clicking the language selector and choose a different supported language.
- **FR-010**: System MUST re-render all localized strings on the Login screen immediately when the language changes.
- **FR-011**: System MUST persist the chosen language across reloads (e.g., cookie or `localStorage`) and restore it on subsequent visits.
- **FR-012**: System MUST keep the footer fixed at the viewport bottom regardless of scroll position.
- **FR-013**: System MUST treat the logo and footer as non-interactive (no navigation, no hover effect).
- **FR-014**: System MUST prevent duplicate OAuth initiations from rapid repeated clicks on the login button.

### Technical Requirements

- **TR-001 (Performance)**: First Contentful Paint of `/login` MUST be < 1.5s on a typical broadband connection; the page MUST be a Server Component with the Login button as a small `'use client'` island.
- **TR-002 (Security)**:
  - The authenticated-redirect guard (FR-001) MUST run on the server (Middleware or Server Component using `@supabase/ssr`); a client-only guard is forbidden.
  - The Supabase service-role key MUST NOT be referenced in any code path that ships to the browser.
  - OAuth state/PKCE handling MUST follow Supabase Auth defaults; do not roll custom token exchange.
  - All inputs at the OAuth callback boundary MUST be validated with Zod before being trusted.
- **TR-003 (Integration)**: Authentication MUST use Supabase Auth's Google OAuth provider via `signInWithOAuth({ provider: 'google' })`; Row-Level Security MUST be enabled on any user-facing table that the post-login session reads from.
- **TR-004 (Styling)**: Styling MUST use Tailwind utility classes only; design tokens (colors, spacing, typography) MUST be sourced from CSS variables defined in `app/globals.css` (per constitution §II).
- **TR-005 (Accessibility)**: Login button and language selector MUST be keyboard-operable, expose appropriate ARIA attributes, and announce loading state via `aria-live`.
- **TR-006 (Testing)**: Per constitution §III, behavior described in the acceptance scenarios above MUST have failing tests written before the implementation; coverage MUST include the authenticated-redirect guard, button state machine, and language-switch behavior.

### Key Entities *(if feature involves data)*

- **User session**: Issued by Supabase Auth on successful Google OAuth. Carries the authenticated user's `id`, `email`, and provider profile fields. Consumed server-side via `@supabase/ssr` to gate access to authenticated routes.
- **User profile**: Persisted record (Supabase `auth.users` plus an application-level `users` / `profiles` table) holding display name, avatar, organization, and role. Hydrated on the post-login page; not displayed on the Login screen itself.
- **Locale preference**: Selected language code (e.g., `vi`, `en`, `ja`). Persisted client-side (cookie or `localStorage`) and read on subsequent renders. Constrained to a fixed enum of supported locales.

---

## API Dependencies

| Endpoint                                       | Method | Purpose                                                              | Status (predicted) |
| ---------------------------------------------- | ------ | -------------------------------------------------------------------- | ------------------ |
| Supabase Auth `signInWithOAuth({ provider })`  | Client SDK call | Initiate Google OAuth flow                                  | New                |
| `/auth/callback`                               | GET    | OAuth redirect target — exchanges `code` for session via Supabase    | New                |
| Middleware session check                       | (server) | Read session via `@supabase/ssr`; redirect authenticated users away from `/login` | New |
| `/api/me` (or Server Component fetch)          | GET    | Return current authenticated user profile for the post-login page (optional, used by destination screen) | Predicted |

> All endpoints are predictions based on observed component behavior and the Supabase + Next.js App Router architecture mandated by the constitution. Final endpoint shapes are confirmed during `momorph.apispecs`.

---

## State Management

- **Local component state (Client Component, Login button)**:
  - `status: 'idle' | 'loading' | 'error'`
  - `errorMessage?: string`
- **Local component state (Language selector)**:
  - `isOpen: boolean`
  - Derives `currentLocale` from the persisted preference
- **Global / app state**:
  - **Authenticated session**: managed by Supabase Auth + `@supabase/ssr`; not held in a custom global store on the Login screen
  - **Locale preference**: persisted in a cookie (preferred — visible to Server Components) or `localStorage`; exposed via a small client provider
- **Caching / invalidation**:
  - The Login screen itself does not fetch data, so caching is minimal
  - On successful OAuth, the post-login page MUST refetch user profile fresh (no stale cache from prior sessions)
- **Optimistic updates**: Not applicable — authentication state must be confirmed by the server.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: ≥ 99% of Google OAuth initiations from the Login button complete the round-trip (authorize → callback → session) without a client-side error.
- **SC-002**: 100% of authenticated visits to `/login` are redirected to the main application page without rendering the Login UI (verified by E2E test).
- **SC-003**: Login screen reaches First Contentful Paint < 1.5s at the 75th percentile on broadband (validated via Web Vitals).
- **SC-004**: Language switch updates all visible strings in < 200ms with no full page reload, and the chosen locale persists across the next visit.
- **SC-005**: Zero accessibility violations of WCAG 2.1 AA on the Login screen as reported by automated audits (axe / Lighthouse).

---

## Out of Scope

- Email/password sign-in, magic-link sign-in, or any non-Google OAuth provider.
- Account creation flows beyond the implicit "first Google sign-in creates a profile" handled by Supabase Auth.
- Forgot-password, password reset, or MFA enrollment screens.
- User profile editing (post-login concern).
- Logout UI (lives on authenticated screens).
- Server-side language detection from `Accept-Language` (initial release uses default `VN` + user-selected override only).
- Marketing analytics tracking on the Login screen (defer to a later observability story).
- Visual / CSS specification — handled at implementation time via `query_section` and `get_node` against the Node IDs in this spec.
- Asset preparation (logo, key visual, Google icon, flag icons) — handled at implementation time via `list_media_nodes` and `get_media_files`.

---

## Dependencies

- [x] Constitution document exists (`.momorph/constitution.md`) — Next.js App Router + Supabase Auth + Tailwind constraints applied throughout
- [ ] API specifications available (`.momorph/API.yml`) — to be produced by `momorph.apispecs`
- [ ] Database design completed (`.momorph/database.sql`) — to be produced by `momorph.database`
- [x] Screen flow documented (`.momorph/contexts/SCREENFLOW.md` and `.momorph/contexts/screen_specs/login.md`)

---

## Notes

- The screenflow agent (run as a sub-step of this specify command) wrote `.momorph/contexts/SCREENFLOW.md` and `.momorph/contexts/screen_specs/login.md`. The detailed per-screen file there is the authoritative navigation reference; this spec focuses on behavior, data, and API contracts.
- Existing test cases for this frame (id 611, sheet `Login_0130`) have been incorporated into the acceptance scenarios above (logo position, language default `VN`, language dropdown behavior, hero copy, button hover/disabled/loading states, authenticated redirect, OAuth success path).
- The constitution mandates Supabase Auth via `@supabase/ssr` for all server-side auth checks. Implementers SHOULD use Supabase's Google provider rather than implementing a custom `/auth/google` redirect, even if the screenflow document references generic `GET /auth/google` endpoints — Supabase's `signInWithOAuth` plus a server callback route is the canonical path.
- All Node IDs above are stable references for implementation; implementers fetch styles and assets on demand and SHOULD NOT re-derive them from this spec.
