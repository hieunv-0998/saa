# Research: Login

**Frame**: `GzbNeVGJHz-login`
**Date**: 2026-05-06
**Spec**: `specs/GzbNeVGJHz-login/spec.md`

---

## Purpose

Capture the (very small) set of findings from inspecting the current codebase, since this is a **greenfield Next.js project** with no existing patterns to leverage yet. The Login screen is the first feature being implemented, so most "research" output here is scaffolding decisions rather than discovery.

---

## Codebase Analysis

### Repo state at planning time

| Aspect                | State                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Framework             | Next.js **16.2.4** App Router                                                                  |
| React                 | **19.2.4**                                                                                     |
| TypeScript            | **5.x** (`strict: true`, paths alias `@/*` → repo root)                                       |
| Styling               | Tailwind CSS **v4** (already wired via `@tailwindcss/postcss`)                                |
| Existing app routes   | Only `app/page.tsx` (Create-Next-App boilerplate)                                              |
| Existing layout       | `app/layout.tsx` with Geist + Geist Mono fonts and global CSS                                  |
| Existing globals.css  | Tailwind import, `--background` / `--foreground` tokens, dark-mode media query                |
| Existing components   | None                                                                                           |
| Existing hooks        | None                                                                                           |
| Existing services     | None                                                                                           |
| Existing tests        | None                                                                                           |
| Auth library          | **None installed yet** — `@supabase/supabase-js` and `@supabase/ssr` need to be added         |
| i18n library          | **None installed yet**                                                                         |
| Validation library    | **None installed yet** — `zod` needs to be added (per constitution)                           |
| Test runners          | **None installed yet** — Vitest + RTL + Playwright per constitution Tech Stack               |
| Public assets         | Only Next.js boilerplate SVGs (`globe.svg`, `next.svg`, etc.). Login assets to be added       |

### Existing Patterns Identified

None — this is the first feature. All patterns established here (auth, i18n, error handling, test setup) become the reference for subsequent screens.

---

## Reusable Components / Hooks / Services

None exist. Login implementation establishes:

- `lib/supabase/{server,client,middleware}.ts` — Supabase SSR helpers reused by every authenticated screen.
- `lib/i18n/*` — locale config, cookie helpers, message bundles reused app-wide.
- `lib/auth/*` — domain allow-list, `?next=` redirect-target safety helpers.
- `lib/validations/auth.ts` — Zod schemas for OAuth callback inputs.
- `components/ui/*` — primitives (e.g., `Button`, `Listbox`) extracted as the screen is built.

---

## Integration Points

### APIs to Connect

| API                                               | Method                | Status                               | Notes                                                    |
| ------------------------------------------------- | --------------------- | ------------------------------------ | -------------------------------------------------------- |
| Supabase Auth `signInWithOAuth({ provider })`     | Client SDK            | New (depends on Supabase project)    | Provider must be configured to `google` in dashboard     |
| `/auth/callback`                                  | GET (route handler)   | New                                  | Exchanges `?code=...` via `exchangeCodeForSession`       |
| Next.js Middleware (`middleware.ts`)              | Server                | New                                  | Protects all non-public routes; public-route allow-list  |

### External Services

| Service              | Purpose                            | Integration Method                         |
| -------------------- | ---------------------------------- | ------------------------------------------ |
| Supabase Auth        | Session management + Google OAuth  | `@supabase/ssr` (server) + `@supabase/supabase-js` |
| Google Identity      | OAuth provider                     | Configured via Supabase Auth dashboard      |

### Database Entities

| Entity     | Table                          | Status | Notes                                                                                       |
| ---------- | ------------------------------ | ------ | ------------------------------------------------------------------------------------------- |
| `auth.users` | Supabase-managed             | Built-in | Created automatically by Supabase Auth on first Google sign-in                            |
| `profiles` | application table              | New    | Optional v1 — captures `full_name`, `avatar_url`, `locale`. Auto-provisioned via Supabase trigger or first-sign-in handler. RLS required (constitution §IV). |

---

## Potential Challenges

### Technical Challenges

| Challenge                                                                | Impact | Proposed Solution                                                                                  |
| ------------------------------------------------------------------------ | ------ | -------------------------------------------------------------------------------------------------- |
| Server-side session check needs cookies — `@supabase/ssr` requires careful read/write helpers for Next.js 16 cookie API | High   | Follow `@supabase/ssr` docs for Next.js App Router; encapsulate in `lib/supabase/server.ts` + `lib/supabase/middleware.ts` |
| `?next=` redirect introduces open-redirect risk if not validated         | High   | Allow only same-origin internal paths (start with `/`, no `//`, no scheme); validate with Zod      |
| Locale cookie must be readable from Server Components for SSR-correct first paint | Med    | Use `cookies()` from `next/headers`; key cookie name `saa_locale`                                  |
| i18n strategy choice (next-intl vs react-intl vs custom) affects bundle size and DX | Med    | Recommend `next-intl` — first-class Next.js App Router support, server/client message access      |
| OAuth popup vs full-page redirect UX (spec Q7)                           | Med    | Default to full-page redirect (Supabase default); revisit if popup is requested                    |
| Tailwind v4 design tokens in v4 syntax (`@theme inline`) differ from v3 examples in guidelines | Low    | Existing `globals.css` already uses v4 syntax; extend the `@theme` block as new tokens are added   |

### Integration Challenges

| Challenge                                                       | Impact | Proposed Solution                                                                                |
| --------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------ |
| No backend service exists; all auth is via Supabase             | Low    | Lean on Supabase Auth + RLS. No custom auth API surface needed.                                  |
| Test infrastructure (Vitest, RTL, Playwright) not yet set up    | Med    | Setup is part of this feature's foundation phase — bootstraps the project's testing stack.       |

---

## Recommendations

### Architecture Recommendations

1. **Server-Component-first.** `app/(auth)/login/page.tsx` is a Server Component that performs the authenticated-redirect guard via middleware + a server-side session probe. The button and language switcher are minimal `'use client'` islands.
2. **Single Supabase SSR helper module.** All cookie-read/write logic lives in `lib/supabase/server.ts`; routes/components import a `createClient()` factory rather than duplicating cookie handling.
3. **Public-route allow-list in middleware.** Treat `/login` and `/auth/callback` as public; everything else is gated. This makes adding new public routes a single-line change.
4. **`next-intl` for i18n.** Strongly aligned with App Router: `getMessages()` for Server Components, `useTranslations()` for Client Components, locale persisted via cookie.
5. **Zod at every boundary.** Callback `?code` / `?error` / `?error_description` parsed via `loginCallbackSchema`; `?next` validated by `safeNextPath` helper.

### Implementation Recommendations

1. **Start with**: middleware + Supabase SSR helpers + `/login` Server Component (the redirect guard). This unblocks every protected screen later.
2. **Leverage**: Tailwind v4 `@theme` block already present in `globals.css`. Add SAA brand tokens there rather than introducing a new file.
3. **Avoid**: client-side `fetch` to internal API routes (constitution §II); avoid `localStorage` for the locale unless the user explicitly rejects cookies (Q6) — cookies are SSR-friendly.

### Testing Recommendations

1. **Focus on**: middleware redirect logic (auth guard, `?next=` preservation, public-route allow-list); login button state machine (idle / loading / error / cancel); language switcher keyboard nav; OAuth callback success and error branches.
2. **Mock**: Supabase client in unit tests using a thin in-memory adapter; never mock in E2E — use a Supabase test project or local Supabase.
3. **E2E scenarios**: happy-path Google sign-in (using Supabase test mode if available, or a stubbed OAuth provider); authenticated visit to `/login` redirects; `?next=/some/path` preservation.

---

## Files to Review Before Implementation

### Must Read

- [ ] `.momorph/constitution.md` — sections II (Next.js + Supabase), IV (Security), V (Responsive)
- [ ] `.momorph/specs/GzbNeVGJHz-login/spec.md` — Q1–Q10 must be answered
- [ ] `.momorph/guidelines/frontend.md` — Tailwind/CSS-variable token conventions and navigation rules
- [ ] `app/globals.css` — existing token scaffold (Tailwind v4 `@theme`)
- [ ] `app/layout.tsx` — root layout (will need to wrap in i18n provider)

### Recommended

- [ ] `@supabase/ssr` README — Next.js App Router cookie integration
- [ ] `next-intl` quickstart — Server/Client locale access patterns

---

## Open Questions

These are the unresolved spec questions that affect planning but not blocking it (defaults are documented in `plan.md`).

- [ ] **Q1**: Default post-login route. Plan assumes `/` until confirmed.
- [ ] **Q2**: Allowed Google email domain(s). Plan assumes `@sun-asterisk.com` based on Target Users.
- [ ] **Q3**: Auto-provisioning rules for first-time sign-ins.
- [ ] **Q4**: Final supported locales. Plan ships `vi` (default) + `en`; `ja` deferred.
- [ ] **Q5**: i18n strategy for error messages. Plan uses the same `next-intl` bundles.
- [ ] **Q6**: Cookie vs `localStorage` for locale. Plan uses cookie.
- [ ] **Q7**: Popup vs full-page OAuth UX. Plan uses full-page redirect.
- [ ] **Q8**: Routing from `/auth/callback`. Plan: callback always lands on `/` then delegates.
- [ ] **Q9**: OAuth loading timeout. Plan uses 30s with retry message.
- [ ] **Q10**: `?next=` deep-link preservation. Plan implements with same-origin allow-list.

---

## Notes

This is a foundational feature — its decisions become the de-facto template for subsequent authenticated screens. Keep the implementation small, well-tested, and conservative; resist scope creep into "login extras" (forgot password, magic link, MFA) — these are explicitly out of scope per the spec.
