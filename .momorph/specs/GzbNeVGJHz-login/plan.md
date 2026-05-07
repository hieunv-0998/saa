# Implementation Plan: Login

**Frame**: `GzbNeVGJHz-login`
**Date**: 2026-05-06
**Spec**: `specs/GzbNeVGJHz-login/spec.md`
**Research**: `specs/GzbNeVGJHz-login/research.md`

---

## Summary

Build the public Login screen for SAA 2025 with **Google OAuth as the sole sign-in path**, implemented as a Next.js App Router Server Component with two minimal client islands (the OAuth button and the language switcher). Authentication is delegated entirely to **Supabase Auth** via `@supabase/ssr`, with a server-side middleware that:

1. Redirects unauthenticated users from any protected route to `/login` (preserving the original target via `?next=`).
2. Redirects authenticated users away from `/login` to the post-login destination.
3. Treats `/login` and `/auth/callback` as public routes.

Internationalization is added via `next-intl` (`vi` default + `en`), with the locale persisted in a cookie so Server Components see the correct language on first paint. The Login screen is the **first feature in the project** — its scaffolding (Supabase SSR helpers, middleware, i18n, test infra) becomes the foundation for every subsequent screen.

---

## Technical Context

**Language/Framework**: TypeScript 5.x (strict) / Next.js 16 App Router / React 19
**Primary Dependencies**: `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `next-intl`, Tailwind CSS 4
**Database**: Supabase (PostgreSQL) — `auth.users` (built-in) + `profiles` (new, auto-provisioned)
**Testing**: Vitest + React Testing Library + jsdom (unit/integration), Playwright (E2E)
**State Management**: Server-side via Supabase session cookies; minimal client state inside the two islands (`useState`); locale in a cookie + `next-intl` provider
**API Style**: Supabase client SDK (no custom REST surface for v1) + one Next.js Route Handler at `/auth/callback`

---

## Spec Coverage Trace

Every requirement in `spec.md` maps to a phase or file in this plan. Use this table to verify nothing is silently dropped.

| Spec item                                          | Plan coverage                                                                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **US1** (Sign in with Google, P1)                  | Phase 2 (full vertical slice)                                                                                                    |
| **US2** (Authenticated-redirect guard, P1)         | Phase 1 (middleware scaffold) + Phase 3 (`/login` branch)                                                                         |
| **US3** (Switch interface language, P2)            | Phase 1 (i18n foundation: config, cookie, bundles) + Phase 4 (LanguageSwitcher component + en bundle)                             |
| FR-001 (server-side guard)                         | `middleware.ts` (Phase 2 step 2)                                                                                                 |
| FR-002 (Google OAuth only)                         | `login-button.tsx` (Phase 2 step 4) — no email/password form rendered                                                            |
| FR-003 (button initiates OAuth)                    | `login-button.tsx` (Phase 2 step 4)                                                                                              |
| FR-004 (disable + spinner during OAuth)            | `login-button.tsx` state machine (Phase 2 step 4)                                                                                |
| FR-005 (server-validated session + redirect)       | `app/auth/callback/route.ts` (Phase 2 step 6)                                                                                    |
| FR-006 (stay on `/login` on error)                 | `route.ts` redirect to `/login?error=*` + page.tsx error region (Phase 2 steps 6, 8)                                              |
| FR-007 (silent cancel)                             | `route.ts` handles `?error=access_denied` with no error UI (Phase 2 step 6)                                                      |
| FR-008 (default `vi` / display `VN` + flag/chevron) | `LOCALE_META` in `lib/i18n/config.ts`, `LanguageSwitcher` rendering (Phase 1 step 6, Phase 4)                                    |
| FR-009 (mouse + keyboard dropdown nav)             | `language-switcher.tsx` — design scope is **click only** (Phase 4); keyboard support shipped as constitution §V WCAG baseline (counts toward TR-005, not Phase 4 design scope) |
| FR-010 (immediate re-render, no full reload)       | Server Action `setLocaleAction` calls `revalidatePath('/', 'layout')`, which re-renders the Server Component tree with the new locale (Phase 4 step 3) |
| FR-011 (persist locale + fallback to `vi`)         | `lib/i18n/server-cookie.ts` Zod-parsed cookie read; `lib/i18n/actions.ts` cookie write (Phase 1 step 6)                          |
| FR-012 (footer fixed at viewport bottom)           | `login-footer.tsx` + page.tsx `mt-auto` flex layout (Phase 2 step 8)                                                              |
| FR-013 (logo + footer non-interactive)             | Plain `<Image>` (no `<a>`); `<footer>` semantic — verified by Tab order test (Phase 2 step 7)                                     |
| FR-014 (prevent duplicate OAuth)                   | LoginButton `disabled={status === 'loading'}` + state machine (Phase 2 step 4)                                                   |
| TR-001 (FCP < 1.5s + Server Component)             | Server-Component-first architecture; verified Phase 5 step 2                                                                     |
| TR-002 (server guard, Zod, no service-role in browser, PKCE) | Phase 1 step 5; `lib/validations/auth.ts` (Phase 1 step 9); Supabase Auth defaults                                       |
| TR-003 (Supabase Google + RLS)                     | Phase 1 step 5 + RLS owned by `momorph.database`                                                                                 |
| TR-004 (Tailwind only + CSS-var tokens)            | `app/globals.css` extension (Phase 0/1 ongoing)                                                                                  |
| TR-005 (keyboard + ARIA + aria-live)               | LoginButton + LanguageSwitcher implementations (Phase 2, 4)                                                                      |
| TR-006 (test-first)                                | Every Phase 2/3/4 step lists `**Test**` before `**Implement**`                                                                    |
| Edge case: auth session expiry mid-render          | Middleware re-checks per request; OAuth treats post-expiry click as fresh login                                                  |
| Edge case: concurrent rapid clicks                 | Test scenario in Integration Testing > Edge Cases + LoginButton `disabled` guard                                                  |
| Edge case: popup blocked                           | Moot under full-page-redirect default (Q7); structural fallback documented if reverted                                            |
| Edge case: network failure during callback         | Test scenario in Integration Testing > Error Handling                                                                            |
| Edge case: page scroll, footer fixed               | FR-012 above (footer with `mt-auto` + page-level `min-h-full flex flex-col`)                                                      |
| Edge case: unsupported persisted locale            | Zod parse fallback in `locale-cookie.ts` → `DEFAULT_LOCALE = 'vi'` (Phase 1 step 6)                                              |
| Edge case: slow OAuth backend (30s)                | LoginButton 30s `setTimeout` → `error` (Architecture > State Management; Phase 2 step 4)                                          |
| Edge case: click-outside language dropdown         | LanguageSwitcher pointerdown listener on `document` (Phase 4)                                                                    |
| Edge case: locale code/label drift                 | `Locale` type narrows code; display label only via `LOCALE_META[code].label`                                                     |
| SC-003 (FCP < 1.5s)                                | Phase 5 Lighthouse / Web Vitals verification                                                                                     |
| SC-004 (locale switch < 200ms, persists)           | `next-intl` provider + cookie write — verified via Phase 4 unit test + Phase 5 E2E                                                |
| SC-005 (zero WCAG AA violations)                   | `axe-playwright` assertions in Phase 5 E2E                                                                                       |

---

## Constitution Compliance Check

*GATE: Must pass before implementation can begin.*

| Constitution Rule | How this plan satisfies it |
| ----------------- | -------------------------- |
| §I Clean Code & Source Organization | Files placed under `app/`, `components/`, `lib/`, `types/`, `hooks/` per the prescribed tree. PascalCase components, kebab-case other files. No file expected to exceed 300 lines. |
| §II Next.js + Supabase Best Practices | Server Components are default; only the `LoginButton` and `LanguageSwitcher` are `'use client'`. `@supabase/ssr` for all server reads. Service-role key never imported from client code paths. Tailwind utilities + `@theme` tokens in `globals.css`. |
| §III Test-First Development | Each user story's acceptance scenarios are written as failing tests before implementation. Coverage targets: ≥80% unit/integration, E2E covers all P1 stories. |
| §IV OWASP Security | Supabase Auth handles A07; RLS on `profiles` enforces A01; Zod validates A03 inputs at the OAuth callback boundary; `?next=` validated against open-redirect; production error responses opaque. |
| §V Responsive Web Design | Mobile-first Tailwind utilities; CTA meets 44×44px touch target; WCAG 2.1 AA verified via axe in E2E. |
| Tech Stack table | Adds the four explicitly-listed dependencies (`@supabase/supabase-js`, `@supabase/ssr`, `zod`, `next-intl`); test stack (Vitest, RTL, Playwright) per constitution. |
| Development Workflow | Feature lives on `feat/login` branch; conventional commits; pre-merge checklist enforced. |

**Compliance status**: ✅ No violations or exceptions required.

**Note**: `next-intl` is listed in the constitution Tech Stack table as part of the application; if `next-intl` is not yet sanctioned, fall back to a thin in-house i18n module (`lib/i18n/*`) that reads cookies and message JSON. Either way, the Tailwind/Supabase/Zod constraints are unchanged.

---

## Architecture Decisions

### Frontend Approach

- **Component structure**: Feature-based co-location under `app/(auth)/login/`. Shared primitives (`Button`, `Listbox`, `Spinner`) extracted into `components/ui/` only when the second consumer arrives.
- **Server-Component-first**: `app/(auth)/login/page.tsx` is a Server Component. It calls `next-intl`'s `getLocale()` / `getTranslations()` to render the hero copy, button label, and footer copyright. The page renders four logical regions in DOM order: **Header** (logo image + `<LanguageSwitcher />` client island), **Hero** (key visual image + B.2 copy text), **`<LoginButton />`** client island, and **Footer** (`Sun* © 2025` copy via `next-intl`). A page-level `aria-live="polite"` region sits near the LoginButton to announce loading and OAuth errors surfaced by the callback handler (read from `?error` on the `/login` URL).
- **Styling**: Tailwind v4 utilities + CSS variables in `app/globals.css` (`--color-brand-yellow`, `--color-brand-red`, etc., to be added during implementation by reading the Figma key visual via `query_section`). No inline styles.
- **Data fetching**: None on the Login screen itself. Session check runs in middleware (`@supabase/ssr` + cookies); the post-login destination is responsible for any data hydration.
- **State management**:
  - `LoginButton` local state: `status: 'idle' | 'loading' | 'error'`, `errorMessage?: string`. On mount, the button receives focus (per spec a11y rule). On entering `loading`, a 30s `setTimeout` (Q9 default) transitions to `error` with a "took too long, please try again" message; the timer is cleared when the component unmounts (success case) or transitions back to `idle`.
  - `LanguageSwitcher` local state: `isOpen: boolean`. **Primary interaction model per the Figma design is click-only**: click the selector to toggle, click an option to select, outside-click (pointerdown) to dismiss. Active locale comes from `next-intl` (server-rendered) and the `saa_locale` cookie. (Constitution §V mandates WCAG 2.1 AA keyboard navigability for all interactive elements; the implementation ships keyboard support — Enter/Space/Arrow/Home/End/Esc — as an accessibility baseline that exceeds the literal design spec. Tracked separately under TR-005, not part of the click interaction surface area.)
  - No global client state store needed for v1.

### Backend Approach

- **No custom backend service.** Authentication is handled by Supabase Auth's Google provider, configured in the Supabase dashboard.
- **Single route handler**: `app/auth/callback/route.ts` (GET) receives the `?code=...` from Google, calls `supabase.auth.exchangeCodeForSession(code)`, validates the result with Zod, then redirects to the post-login destination (or back to `/login` with an error code on failure).
- **Database**: a `profiles` table is added (one row per `auth.users` row) with RLS — `select` and `update` allowed only for `auth.uid() = id`. Auto-provisioned via a Postgres trigger on `auth.users` INSERT. Schema details deferred to `momorph.database`.
- **Validation**: `zod` schemas in `lib/validations/auth.ts` for callback inputs; `lib/auth/redirect.ts` for `?next=` safety.
- **Email-domain restriction (Q2 default)**: enforced server-side at `/auth/callback` after exchange — if `session.user.email` does not end in `@sun-asterisk.com`, the session is signed out and the user is redirected to `/login?error=domain_not_allowed`. (Domain allow-list configurable via env.)

### Integration Points

- **Existing services**: none.
- **Shared components to leverage**: none yet.
- **API contracts**: Supabase Auth client SDK; one internal route handler at `/auth/callback` (input: `?code`, `?error`, `?error_description`, `?next`).

---

## Project Structure

### Documentation (this feature)

```text
.momorph/specs/GzbNeVGJHz-login/
├── spec.md          # Feature specification (already exists)
├── research.md      # Codebase research (already exists)
├── plan.md          # This file
└── tasks.md         # (next step) Generated by /momorph.tasks
```

### Source Code (new files)

```text
# Routes
app/
├── (auth)/
│   └── login/
│       ├── page.tsx                 # Server Component: renders Header (logo + LanguageSwitcher),
│       │                            #   Hero (key visual + B.2 content text), LoginButton, Footer,
│       │                            #   and a page-level aria-live region for OAuth errors
│       ├── login-button.tsx         # 'use client' — Google OAuth CTA + state machine + focus-on-mount + 30s timeout
│       ├── language-switcher.tsx    # 'use client' — click-driven dropdown calling setLocaleAction
│       │                            # (combobox/listbox ARIA + keyboard nav added per constitution §V)
│       └── login-footer.tsx         # Server Component: Sun* © {year} copyright, non-interactive,
│                                    #   positioned at the viewport bottom (FR-012)
├── auth/
│   └── callback/
│       └── route.ts                 # GET handler: exchanges code, applies domain check, redirects

middleware.ts                          # Route guard: auth check, public allow-list, ?next= preservation

# Library code
lib/
├── supabase/
│   ├── server.ts                    # createServerClient (cookies + @supabase/ssr)
│   ├── client.ts                    # createBrowserClient
│   └── middleware.ts                # session refresh helper used by middleware.ts
├── auth/
│   ├── config.ts                    # ALLOWED_EMAIL_DOMAINS, POST_LOGIN_DEFAULT_PATH
│   └── redirect.ts                  # safeNextPath(input) — same-origin allow-list
├── i18n/
│   ├── config.ts                    # SUPPORTED_LOCALES, DEFAULT_LOCALE = 'vi', LOCALE_META
│   ├── server-cookie.ts             # SERVER-ONLY — getLocaleFromCookie() using cookies() from 'next/headers'
│   ├── actions.ts                   # 'use server' — setLocaleAction(code: Locale): writes saa_locale cookie + revalidatePath('/')
│   ├── request.ts                   # next-intl getRequestConfig — reads server-cookie
│   └── messages/
│       ├── vi.json                  # default
│       └── en.json
└── validations/
    └── auth.ts                      # loginCallbackSchema, nextParamSchema

# Components (UI primitives — DEFERRED until a second consumer exists; not created in v1)
# components/
# └── ui/
#     ├── button.tsx     — DO NOT create yet; LoginButton is self-contained for now
#     └── listbox.tsx    — DO NOT create yet; LanguageSwitcher is self-contained for now

# Types
types/
├── database.types.ts                # Generated Supabase types (placeholder until first migration)
└── i18n.ts                          # Locale, MessageKey

# Public assets (downloaded from Figma during Phase 0)
public/
└── assets/
    └── login/
        ├── logos/saa-logo.svg
        ├── logos/google-icon.svg
        ├── logos/root-further.svg
        ├── images/key-visual.{png,webp}
        └── icons/flag-vn.svg, flag-en.svg

# Tests
app/(auth)/login/
├── page.test.tsx                    # Server Component render + redirect-when-authed
├── login-button.test.tsx            # state machine: idle → loading → error/cancel → idle
└── language-switcher.test.tsx       # click + click-outside + persistence (design scope);
                                     # keyboard nav covered separately per §V baseline

app/auth/callback/route.test.ts      # success + error branches; domain restriction; ?next= preservation
middleware.test.ts                    # route guard truth table

tests/e2e/
└── login.spec.ts                    # Playwright: happy path + authenticated-redirect + ?next= flow
```

### Modified Files

| File              | Changes                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| `app/layout.tsx`  | Make the function `async`; set `<html lang={await getLocale()}>` (import `getLocale` from `next-intl/server`). Wrap children in `NextIntlClientProvider` with `messages={await getMessages()}`. Replace placeholder `metadata` with SAA-specific values (or convert to `generateMetadata` for localized title/description). |
| `app/globals.css` | Extend the `@theme inline` block with SAA brand tokens (colors, fonts) sourced from Figma at implementation time. |
| `package.json`    | Add runtime + dev dependencies; add `test`, `test:e2e`, `typecheck` scripts. |
| `tsconfig.json`   | No changes expected.                                                         |
| `next.config.ts`  | Add `next-intl` plugin wrapper.                                              |

### Dependencies to add

| Package                        | Type    | Version (latest at planning) | Purpose                                  |
| ------------------------------ | ------- | ---------------------------- | ---------------------------------------- |
| `@supabase/supabase-js`        | runtime | latest                       | Browser/SDK Supabase client              |
| `@supabase/ssr`                | runtime | latest                       | Server Components / Middleware / RH      |
| `zod`                          | runtime | latest                       | Boundary validation                      |
| `next-intl`                    | runtime | latest                       | i18n in App Router                       |
| `vitest`                       | dev     | latest                       | Unit/integration test runner             |
| `@vitejs/plugin-react`         | dev     | latest                       | Vitest React support                     |
| `@testing-library/react`       | dev     | latest                       | DOM testing                              |
| `@testing-library/jest-dom`    | dev     | latest                       | Custom matchers                          |
| `@testing-library/user-event`  | dev     | latest                       | Realistic user interactions              |
| `jsdom`                        | dev     | latest                       | DOM environment for Vitest               |
| `@playwright/test`             | dev     | latest                       | E2E                                      |
| `axe-playwright`               | dev     | latest                       | A11y assertions in E2E                   |

---

## Implementation Strategy

### Phase 0: Asset Preparation (greenfield onboarding)

- Use MCP tools (`list_media_nodes`, `get_media_files`) to download from Figma:
  - SAA logo (A.1)
  - Google icon (inside B.3 — `MM_MEDIA_Google` node `I662:14426;186:1766`)
  - "Root Further" hero logo (B.1)
  - Key visual artwork (C / B.1 background)
  - Vietnam flag icon (A.2 default state)
- For locales beyond `vi` whose flags are NOT in the Figma frame (the design only renders the active flag), source from a public flag set (e.g., `flag-icons` package or hand-pick from Wikipedia/CC-BY) and commit as static SVGs:
  - `flag-en.svg` (UK or US — confirm with product, default UK to match `en` = "English (UK)")
- Place all assets under `public/assets/login/{logos,images,icons}/` per the frontend guideline (kebab-case filenames).
- Optimize raster assets (WebP variant alongside PNG/JPG) and verify SVGs are minified / cleaned of editor metadata.

### Phase 1: Project Foundation (the project's first feature establishes shared infrastructure)

1. Add the runtime + dev dependencies (`npm install …`).
2. Configure `vitest.config.ts` (jsdom, RTL setup, path alias `@/*` → repo root).
3. Configure `playwright.config.ts` (base URL, projects: chromium / mobile-chrome, axe setup).
4. Add npm scripts: `test`, `test:watch`, `test:e2e`, `typecheck`, `format`.
5. Create `lib/supabase/{server,client,middleware}.ts` per `@supabase/ssr` Next.js App Router recipe; add envs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only), `NEXT_PUBLIC_SITE_URL` (e.g., `http://localhost:3000` in dev) — used as the `redirectTo` origin for OAuth, and `ALLOWED_EMAIL_DOMAINS` (comma-separated, default `sun-asterisk.com`). Commit a `.env.example` enumerating these (with safe placeholder values), and add `.env*.local` to `.gitignore` if not already present.
6. Create `lib/i18n/*`:
   - `config.ts` — typed `Locale = 'vi' | 'en'`, `DEFAULT_LOCALE = 'vi'`, `LOCALE_META: Record<Locale, { label: string; flagAsset: string }>`.
   - `server-cookie.ts` — **server-only** module (use the `import 'server-only'` directive at the top to fail loudly if pulled into a client bundle); exports `getLocaleFromCookie(): Locale` using `cookies()` from `next/headers`, with a Zod parse that falls back to `DEFAULT_LOCALE` on unsupported values.
   - `actions.ts` — `'use server'` directive; exports `setLocaleAction(code: Locale)` which Zod-validates the input, writes the `saa_locale` cookie via `cookies().set('saa_locale', code, { maxAge: 60*60*24*365, sameSite: 'lax', path: '/' })`, then calls `revalidatePath('/', 'layout')`. The Client Component `LanguageSwitcher` imports and calls this action — never writes `document.cookie` directly.
   - `request.ts` — `next-intl` `getRequestConfig` that calls `getLocaleFromCookie()` and dynamically `import()`s the matching messages bundle.
   - Message bundles `messages/vi.json` and `messages/en.json` — **single bundle per locale, app-wide** (not per-feature); namespaced under `login.*`, `errors.*`, `footer.*` for organization.
7. Wire `next-intl` into `next.config.ts` via `createNextIntlPlugin('./lib/i18n/request.ts')(nextConfig)`, then in `app/layout.tsx` set `<html lang={await getLocale()}>` (using `getLocale` from `next-intl/server`) and wrap children in `NextIntlClientProvider`.
8. Add a placeholder `types/database.types.ts` (an empty `Database` type alias). After `momorph.database` lands the first migration, run the Supabase types generator (`npx supabase gen types typescript --project-id ... > types/database.types.ts`) and replace this placeholder in the same PR (per constitution §II "Generated Supabase types MUST be committed and kept up-to-date").
9. Add `lib/auth/{config,redirect}.ts` and `lib/validations/auth.ts`. `config.ts` reads `ALLOWED_EMAIL_DOMAINS` (comma-separated env, default `sun-asterisk.com`) and `POST_LOGIN_DEFAULT_PATH` (default `/`).

### Phase 2: User Story 1 (P1) — Sign in with Google

Vertical slice — write tests first, then implement:

1. **Test**: `middleware.test.ts` — public-route allow-list (`/login`, `/auth/callback`, `/_next/*`, static assets), redirect-when-unauthenticated (FR-001), `?next=` preservation including the open-redirect rejection cases.
2. **Implement**: `middleware.ts` — uses `lib/supabase/middleware.ts` to refresh the session, then applies the route-guard truth table.
3. **Test**: `login-button.test.tsx` — state machine across idle → loading → error / loading → success / loading → silent-cancel; **focus-on-mount**; **30s timeout transitions to error**; rapid-click prevention (FR-014).
4. **Implement**: `app/(auth)/login/login-button.tsx` — calls `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: \`${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(safeNext)}\`, queryParams: { hd: 'sun-asterisk.com', prompt: 'select_account' } } })`, then `window.location.assign(data.url)` (full-page redirect; see Q7 deviation note); manages local state per Architecture > State Management above. The current path's `?next=` (validated client-side via the same `safeNextPath` helper, never trusting raw URL state) is read from `useSearchParams()`.
5. **Test**: `route.test.ts` — `/auth/callback` happy path, missing `?code`, `?error=access_denied` (silent return), `?error=*` other (error UI), exchange failure (5xx), domain rejection (403 via post-exchange `signOut()`), `?next=` preservation, open-redirect attempts (`https://*`, `//evil`, `\\evil`, `javascript:`, `data:`).
6. **Implement**: `app/auth/callback/route.ts` — Zod-parses query params, calls `supabase.auth.exchangeCodeForSession(code)`, performs the email-domain check, then issues a `NextResponse.redirect(...)` to the resolved `next` (or `POST_LOGIN_DEFAULT_PATH`).
7. **Test**: `page.test.tsx` — Server Component renders all four regions (Header / Hero / LoginButton / Footer), default `vi` strings, presence of the `aria-live` error region, surfaces `?error=*` from the URL, redirects authenticated visits.
8. **Implement**: `app/(auth)/login/page.tsx` and `app/(auth)/login/login-footer.tsx` — render Header (logo `<Image>` + `<LanguageSwitcher />`), Hero (`<Image>` for key visual + B.2 text via `t('hero.line1')`, `t('hero.line2')`), `<LoginButton />`, Footer (`Sun* © {year}` via `t('footer.copyright', { year })`), and a page-level `aria-live` region. Footer is positioned at the viewport bottom (FR-012, edge case 6) — Tailwind: `<footer class="mt-auto …">` inside the page's flex column shell, leveraging the `min-h-full flex flex-col` already present on `<body>` in `app/layout.tsx`. Because `<LoginButton />` calls `useSearchParams()` (to read `?error=*` and `?next=*`), wrap it in a `<Suspense fallback={<LoginButtonSkeleton />}>` boundary in `page.tsx` so the route can still pre-render statically without opting fully into dynamic rendering.

### Phase 3: User Story 2 (P1) — Authenticated-redirect guard

Largely covered by Phase 2 (the middleware truth table). Additional work:

1. **Test**: middleware test for the case "authenticated user navigates to `/login`" → redirected to post-login default route.
2. **Implement**: branch in middleware that handles this.

### Phase 4: User Story 3 (P2) — Language switcher

1. **Test**: `language-switcher.test.tsx` — **design scope (mouse-driven)**: click selector to open, click option to select (mocks `setLocaleAction` and asserts it's called with the correct `Locale`), click-outside (pointerdown) to dismiss without changing the persisted locale, ARIA roles/aria-expanded/aria-selected reflect the open/closed and active states correctly. **Constitution §V baseline (keyboard a11y)**: Enter/Space/ArrowDown opens; ArrowUp/ArrowDown wrap; Home/End jump first/last; Enter/Space selects the focused option; Esc closes — these tests count toward TR-005 / WCAG 2.1 AA coverage, not the click design scope above.
2. **Test**: `actions.test.ts` — `setLocaleAction('en')` writes the `saa_locale` cookie with the expected attributes; rejects unsupported codes via Zod.
3. **Implement**: `lib/i18n/actions.ts` (`'use server'` Server Action `setLocaleAction(code: Locale)`).
4. **Implement**: `app/(auth)/login/language-switcher.tsx`. The Client Component never writes `document.cookie` — it imports `setLocaleAction` from `@/lib/i18n/actions` and calls it (`startTransition(() => setLocaleAction(code))`). Optionally extract a `Listbox` primitive into `components/ui/` if a second consumer is on the immediate roadmap.
5. **Test**: page render with `saa_locale=en` cookie — verify hero copy + button label + footer copyright switch to English.
6. **Implement**: extend `lib/i18n/messages/en.json` with `login.*`, `errors.*`, `footer.*` namespaces.

### Phase 5: Polish

1. Add E2E `tests/e2e/login.spec.ts` covering the happy path, the authenticated-redirect, and the `?next=` flow. Run axe-playwright assertions.
2. Run Lighthouse / Web Vitals for FCP < 1.5s (SC-003).
3. Verify responsive layout at mobile (360px), tablet (768px), and desktop (1280px) per constitution §V.
4. Run `npm audit`; address any high/critical CVEs.
5. Update Project README with the new dev workflow.

### Risk Assessment

| Risk                                                                         | Probability | Impact | Mitigation                                                                                                |
| ---------------------------------------------------------------------------- | ----------- | ------ | --------------------------------------------------------------------------------------------------------- |
| Q1–Q10 not answered in time, default assumptions diverge from product intent | Medium      | High   | Make all defaults configurable via env / `lib/auth/config.ts` so course corrections are non-structural.    |
| `@supabase/ssr` cookie API drifts between Next.js patches                    | Low         | Medium | Pin the `@supabase/ssr` version; rely on its Next.js App Router examples.                                  |
| Open-redirect via `?next=` if validation is too lenient                      | Medium      | High   | Strict allow-list: must start with `/`, must not contain `//` after the leading slash, must not contain a scheme. Zod refinement + unit tests. |
| OAuth domain restriction implemented client-side only (bypass risk)          | Low         | High   | Enforce in `/auth/callback` (server) and verify in middleware. Client `hd=` hint is UX, not security.      |
| Locale cookie not surviving Vercel/edge runtime quirks                       | Low         | Medium | Use `Set-Cookie` from a Server Action / Route Handler, not from a Client Component direct write.           |
| Test infra setup (Vitest + Playwright) blocks the team if rough              | Medium      | Low    | Phase 1 ships a working `npm test` and `npm run test:e2e`; sample tests included as templates.             |

### Estimated Complexity

- **Frontend**: Medium (Server Component + 2 client islands + i18n provider; nothing exotic, but it's the project's first wiring).
- **Backend**: Low (no custom server; one route handler + Supabase trigger for profile auto-provisioning).
- **Testing**: Medium (project's test stack does not yet exist; Login feature establishes it).

---

## Integration Testing Strategy

### Test Scope

- [x] **Component/Module interactions**: middleware ↔ Supabase SSR client ↔ cookies; LoginButton ↔ Supabase browser client; LanguageSwitcher ↔ locale cookie ↔ `next-intl` provider.
- [x] **External dependencies**: Supabase Auth (Google provider configured in dashboard).
- [x] **Data layer**: `profiles` row auto-provisioned on first sign-in; verify RLS in tests.
- [x] **User workflows**: full sign-in path → callback → post-login destination; authenticated visit to `/login`; protected-route redirect with `?next=`.

### Test Categories

| Category               | Applicable | Key Scenarios                                                                                          |
| ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| UI ↔ Logic             | Yes        | LoginButton state machine; LanguageSwitcher combobox interactions; aria-live announcements             |
| Service ↔ Service      | Yes        | Middleware ↔ Supabase server client (session probe); Route Handler ↔ Supabase server client (exchange) |
| App ↔ External API     | Yes        | OAuth callback ↔ Supabase Auth (mocked in unit, real in E2E)                                           |
| App ↔ Data Layer       | Yes        | `profiles` auto-provision trigger; RLS isolates profiles per user                                      |
| Cross-platform         | Yes        | Responsive layout at 360 / 768 / 1280 viewports; keyboard-only flow                                    |

### Test Environment

- **Environment type**: Local (Vitest jsdom for unit; Playwright local browser for E2E). Optional Supabase local stack via `supabase start` for full E2E.
- **Test data strategy**: in-memory mocks for unit; seeded local Supabase project (or test project) for E2E.
- **Isolation approach**: each test resets Supabase mock state; E2E uses a fresh anonymous browser context per test.

### Mocking Strategy

| Dependency Type      | Strategy                              | Rationale                                                                                  |
| -------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| Supabase Auth (unit) | Mock the client (`signInWithOAuth`, `exchangeCodeForSession`, `getUser`) | Unit tests should be fast and not depend on a network              |
| Supabase Auth (E2E)  | Real (against local or test project)  | We need confidence the cookie / SSR / RLS wiring works end-to-end                          |
| Google OAuth (E2E)   | Use Supabase Auth's "skip provider" test mode if available; otherwise stub at the network level | Avoid hitting Google in CI; preserve realistic redirect mechanics |
| Cookies              | Real (Vitest Web APIs / Playwright)    | Cookie behavior is the substance of half the tests                                         |

### Test Scenarios Outline

1. **Happy Path**
   - [ ] Unauthenticated user clicks LOGIN → OAuth → callback → session set → redirect to `/`.
   - [ ] Authenticated user opens `/login` → instant server-side redirect to `/`.
   - [ ] Unauthenticated user visits `/dashboard` → redirected to `/login?next=/dashboard` → completes OAuth → lands at `/dashboard`.

2. **Error Handling**
   - [ ] User cancels Google consent → silent return, button back to idle.
   - [ ] `/auth/callback` receives `?error=access_denied` → `/login` with no error UI.
   - [ ] `/auth/callback` receives invalid `?code` → `/login?error=invalid_oauth` → error UI shown.
   - [ ] User authenticates with disallowed domain → server-side sign-out, `/login?error=domain_not_allowed` → error UI shown.
   - [ ] Network failure during exchange → button back to idle, error message inline.

3. **Edge Cases**
   - [ ] Concurrent rapid clicks on Login button trigger only one OAuth call.
   - [ ] Persisted `saa_locale=ja` (unsupported) on visit → falls back silently to `vi`.
   - [ ] `?next=https://evil.example` → ignored; redirect to `/`.
   - [ ] `?next=//evil.example/foo` → ignored; redirect to `/`.
   - [ ] Click outside the open language dropdown closes it without persisting a change.
   - [ ] Tab order excludes the Logo and Footer.

### Tooling & Framework

- **Test framework**: Vitest (unit/integration), Playwright (E2E).
- **Supporting tools**: `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `axe-playwright`.
- **CI integration**: **CI pipeline configuration is OUT OF SCOPE for this feature.** This plan ships a working set of npm scripts (`typecheck`, `lint`, `test`, `test:e2e`) that any CI provider (GitHub Actions, GitLab CI, etc.) can wire into. A separate `chore: add CI pipeline` PR is recommended after the Login feature merges. Until CI exists, the constitution's pre-merge checklist is enforced by reviewers running these scripts locally.

### Coverage Goals

| Area                                  | Target | Priority |
| ------------------------------------- | ------ | -------- |
| Middleware route-guard truth table    | 100%   | High     |
| LoginButton state machine             | 100%   | High     |
| LanguageSwitcher click + click-outside (design scope) | 100%   | High     |
| LanguageSwitcher keyboard a11y (§V baseline)          | 95%    | High     |
| `/auth/callback` branches             | 100%   | High     |
| `safeNextPath` validation             | 100%   | High     |
| Page-level rendering / i18n           | 80%    | Medium   |
| E2E (happy path + key edge cases)     | All P1 stories | High |

---

## Dependencies & Prerequisites

### Required Before Start

- [x] `constitution.md` reviewed — applied throughout this plan.
- [x] `spec.md` reviewed — Q1–Q10 left as defaults (see Open Questions below); answers welcomed but not blocking.
- [x] `research.md` completed.
- [ ] Supabase project provisioned (`development` and `staging`) with Google OAuth provider configured and the redirect URL set to `<APP_URL>/auth/callback`.
- [ ] Email-domain allow-list confirmed (Q2). Plan defaults to `sun-asterisk.com`.
- [ ] Database migration for `profiles` table + auto-provision trigger (deferred to `momorph.database`).

### External Dependencies

- Supabase Auth (Google provider).
- Google Cloud project with Workspace SSO configured (org-level concern, outside the codebase).

---

## Next Steps

After plan approval:

1. **Resolve** Q1, Q2, Q4, Q10 with the product owner (the others can use the defaults below without project-shaping consequences).
2. **Run** `/momorph.database` to design the `profiles` schema + RLS + trigger.
3. **Run** `/momorph.tasks` to generate the task breakdown from this plan.
4. **Begin** implementation following the phased order above; commit conventionally per constitution Development Workflow.

---

## Open Questions (defaults applied)

The plan applies these working defaults so that planning is not blocked. Confirm each before / during implementation; structural impact noted.

| #     | Question                                          | Default applied                                                                                          | Structural impact if changed                                                                              |
| ----- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Q1    | Post-login destination route                      | `/` (root)                                                                                               | Low — change `POST_LOGIN_DEFAULT_PATH` in `lib/auth/config.ts`.                                            |
| Q2    | Allowed Google email domain(s)                    | `sun-asterisk.com`                                                                                       | Low — env-driven; enforced server-side in `/auth/callback`.                                                |
| Q3    | First-sign-in auto-provisioning                   | Yes — Postgres trigger on `auth.users` INSERT creates a `profiles` row                                   | Medium — alternative is rejecting unknown emails; would require a pre-allowlist table.                     |
| Q4    | Supported locales at launch                       | `vi` (default), `en`                                                                                     | Low — add another bundle in `lib/i18n/messages/`.                                                          |
| Q5    | i18n strategy for error messages                  | Same `next-intl` bundles, `errors.*` namespace                                                            | Low.                                                                                                       |
| Q6    | Locale persistence storage                        | Cookie (`saa_locale`), 1-year expiry, `SameSite=Lax`                                                     | Low — `localStorage` would lose SSR-correct first paint; flag if changed.                                  |
| Q7    | OAuth UX                                          | **Full-page redirect** (Supabase Auth default). **Deviates from spec** US1 acceptance scenario 2 wording ("new tab or popup"). Recommended deviation rationale: Supabase's `signInWithOAuth` returns a URL the caller redirects to; popup flows require custom orchestration and have well-documented popup-blocker UX issues. | Low — switching to a popup-orchestrated flow would require a custom `lib/auth/popup.ts` helper and updates to the LoginButton state machine; spec edge case "Browser blocks popups → fall back to full-page" becomes structurally trivial under full-page-first. |
| Q8    | Routing from `/auth/callback`                     | Always lands on `?next=` if safe, else `/`; the destination page does its own data hydration              | Low.                                                                                                       |
| Q9    | OAuth loading client-side timeout                 | 30 seconds                                                                                               | Trivial.                                                                                                   |
| Q10   | Deep-link preservation via `?next=`               | Yes; same-origin allow-list (`safeNextPath`) — must start with `/`, no `//`, no scheme, no protocol-relative | Low — switch off by ignoring `?next=` if rejected.                                                          |

---

## Notes

- **LanguageSwitcher interaction scope** — the Figma design only specifies click-driven interactions (click selector → toggle dropdown; click option → select; outside-click → dismiss). The plan describes the click model as the design scope. Keyboard navigation (Enter/Space/Arrow/Home/End/Esc), full ARIA combobox/listbox semantics, and focus management are NOT part of the design scope but ARE shipped as a **constitution §V baseline** for WCAG 2.1 AA compliance — counted under TR-005, not the design scope above. The implementation and `language-switcher.test.tsx` cover both surfaces; if a future redesign or accessibility-exception process changes §V, the keyboard layer can be removed without touching the click model.
- This plan is the project's **first feature plan** and intentionally doubles as a foundation pass for shared infrastructure (Supabase SSR helpers, middleware, i18n, test stack). Subsequent screens will inherit and refine these scaffolds, not re-establish them.
- The plan deliberately does **not** specify visual CSS values (colors, paddings, fonts). Those are sourced from Figma at implementation time via `query_section`/`get_node` against the Node IDs in `spec.md`, and committed as Tailwind tokens in `app/globals.css`.
- A small `next-intl` `vi` and `en` skeleton ships with the feature; the rest of the app's i18n is built incrementally as new screens are translated.
- The `profiles` schema is a stub commitment here — the actual SQL (table + RLS + trigger) is owned by `momorph.database` and will be cross-referenced from this plan once produced.
