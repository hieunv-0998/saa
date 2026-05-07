# Tasks: Login

**Frame**: `GzbNeVGJHz-login`
**Spec**: [.momorph/specs/GzbNeVGJHz-login/spec.md](spec.md)
**Plan**: [.momorph/specs/GzbNeVGJHz-login/plan.md](plan.md)
**Design Style**: [.momorph/specs/GzbNeVGJHz-login/design-style.md](design-style.md)
**Research**: [.momorph/specs/GzbNeVGJHz-login/research.md](research.md)

> This is the **project's first feature** — Phases 1 and 2 deliberately bootstrap shared infrastructure (Supabase SSR, i18n, test stack, design tokens) that every subsequent screen will inherit. Treat them as one-time setup, not Login-specific work.

---

## Task Format

```
- [ ] T### [P?] [Story?] Description | file/path.ts
```

- **[P]**: Parallelizable (different files, no dependencies on incomplete tasks)
- **[Story]**: User-story label (US1, US2, US3) — required for Phase 3+ tasks only
- **|**: File path(s) the task creates or modifies

Test-first per constitution §III: every implementation task is preceded by its failing test.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, dependency wiring, asset preparation. No user-story work yet.

- [ ] T001 Verify the existing project structure (Next.js 16 / React 19 / Tailwind 4 / TypeScript 5 strict) is intact; record any drift in plan.md before proceeding | (no file change)
- [ ] T002 Add runtime dependencies | `package.json`
  - `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `next-intl`
- [ ] T003 [P] Add dev dependencies | `package.json`
  - `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `@playwright/test`, `axe-playwright`
- [ ] T004 [P] Add npm scripts (`test`, `test:watch`, `test:e2e`, `typecheck`, `format`) | `package.json`
- [ ] T005 [P] Configure Vitest with jsdom + RTL setup + path alias `@/*` | `vitest.config.ts`, `vitest.setup.ts`
- [ ] T006 [P] Configure Playwright with chromium + mobile-chrome projects + axe setup | `playwright.config.ts`
- [ ] T007 [P] Create `.env.example` enumerating `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `ALLOWED_EMAIL_DOMAINS` with safe placeholders; ensure `.env*.local` is in `.gitignore` | `.env.example`, `.gitignore`
- [ ] T008 [P] Download Login assets from Figma via `get_media_files` for the 5 in-frame nodes (saa-logo, google-icon, root-further, key-visual, flag-vn) and save under `public/assets/login/{logos,images,icons}/` per design-style.md | `public/assets/login/**`
- [ ] T009 [P] Source `flag-en.svg` externally (e.g., `flag-icons` package or hand-pick CC-BY UK flag per plan Q4.1) and save to `public/assets/login/icons/flag-en.svg` | `public/assets/login/icons/flag-en.svg`
- [ ] T010 [P] Optimize raster assets (generate `.webp` siblings for `key-visual` and `root-further`); minify SVGs (strip editor metadata) | `public/assets/login/images/*.{png,webp}`, `public/assets/login/{logos,icons}/*.svg`

**Checkpoint**: Dependencies installed, test runners configured, env template committed, all design assets present in `public/assets/login/`.

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: Shared infrastructure consumed by every user story (and every future screen). **No user-story work can begin until this phase completes.**

### Design tokens & fonts

- [ ] T011 Extend `app/globals.css` with the SAA token block from design-style.md (colors, gradients, typography variables, recommended shadow, `@theme inline` mappings, `prefers-reduced-motion` block); remove the boilerplate `@media (prefers-color-scheme: dark)` block since the design is dark-only | `app/globals.css`
- [ ] T012 Replace boilerplate Geist fonts in `app/layout.tsx` with `Montserrat` (subsets `latin` + **`vietnamese`**, weights 400/500/700) and `Montserrat_Alternates` (latin, 700); expose as `--font-montserrat` and `--font-montserrat-alt`; update `<body>` font-family fallback chain | `app/layout.tsx`

### Supabase SSR helpers

- [ ] T013 [P] Create `createServerClient` factory using `@supabase/ssr` and `cookies()` from `next/headers` | `lib/supabase/server.ts`
- [ ] T014 [P] Create `createBrowserClient` factory | `lib/supabase/client.ts`
- [ ] T015 [P] Create middleware session-refresh helper (reads cookies from `NextRequest`, updates `NextResponse`) | `lib/supabase/middleware.ts`

### Auth helpers + validation

- [ ] T016 [P] Create auth config reading `ALLOWED_EMAIL_DOMAINS` (default `sun-asterisk.com`) and `POST_LOGIN_DEFAULT_PATH` (default `/`) from env | `lib/auth/config.ts`
- [ ] T017 [P] Create `safeNextPath(input: unknown): string` helper that validates same-origin internal paths via Zod refinement (must start with `/`, no `//`, no `\\`, no scheme, no protocol-relative) and returns `POST_LOGIN_DEFAULT_PATH` on failure | `lib/auth/redirect.ts`
- [ ] T018 [P] Test: `safeNextPath` rejects `https://*`, `//evil`, `\\evil`, `javascript:`, `data:`, empty string, plain word, while accepting `/`, `/dashboard`, `/dashboard/foo?bar=1` | `lib/auth/redirect.test.ts`
- [ ] T019 [P] Create Zod schemas for OAuth callback inputs (`loginCallbackSchema` covering `code`, `error`, `error_description`, `next`) | `lib/validations/auth.ts`

### i18n foundation

- [ ] T020 [P] Create i18n config: typed `Locale = 'vi' | 'en'`, `DEFAULT_LOCALE = 'vi'`, `LOCALE_META: Record<Locale, { label: string; flagAsset: string }>` with the values from design-style.md | `lib/i18n/config.ts`
- [ ] T021 [P] Create server-only locale cookie reader (`import 'server-only'`, `getLocaleFromCookie(): Locale` using `cookies()` from `next/headers`, Zod-validated fallback to `vi`) | `lib/i18n/server-cookie.ts`
- [ ] T022 [P] Test: `getLocaleFromCookie` returns `vi` when cookie missing, `en` when set, `vi` when set to unsupported value | `lib/i18n/server-cookie.test.ts`
- [ ] T023 [P] Create message bundles with `login.*`, `errors.*`, `footer.*` namespaces in Vietnamese (default copy from spec) and English placeholder copy | `lib/i18n/messages/vi.json`, `lib/i18n/messages/en.json`
- [ ] T024 [P] Create `next-intl` `getRequestConfig` that calls `getLocaleFromCookie()` and dynamically imports the matching messages bundle | `lib/i18n/request.ts`
- [ ] T025 Wire `next-intl` plugin into `next.config.ts` via `createNextIntlPlugin('./lib/i18n/request.ts')(nextConfig)` | `next.config.ts`
- [ ] T026 Update `app/layout.tsx`: make `default export` `async`, set `<html lang={await getLocale()}>` (import from `next-intl/server`), wrap children in `NextIntlClientProvider` with `messages={await getMessages()}`, replace placeholder `metadata` with SAA-specific `title` + `description` | `app/layout.tsx`

### Type placeholders

- [ ] T027 [P] Create placeholder Supabase database types (empty `Database` type alias with a TODO note for `momorph.database` to regenerate via `npx supabase gen types typescript`) | `types/database.types.ts`

**Checkpoint**: `npm run typecheck` passes. `npm test` runs and passes (only T018, T022 expected so far). Foundation is ready — user stories can now begin.

---

## Phase 3: User Story 1 — Sign in with Google (Priority: P1) 🎯 MVP

**Goal**: An unauthenticated user clicks **LOGIN With Google**, completes OAuth, and lands on the post-login destination with an authenticated Supabase session.

**Independent Test**: Visit `/login` while signed out, click the button, complete Google OAuth with a `@sun-asterisk.com` account, and verify the browser is redirected to `/` (or `?next=…` if preserved) with a valid `sb-*` session cookie set.

### Middleware (route guard)

- [ ] T028 [US1] Test: middleware truth table — public-route allow-list (`/login`, `/auth/callback`, `/_next/*`, static-asset paths), redirect-when-unauthenticated for protected routes (FR-001), `?next=` preservation, open-redirect attempts ignored | `middleware.test.ts`
- [ ] T029 [US1] Implement middleware that uses `lib/supabase/middleware.ts` to refresh the session, then applies the route-guard truth table; expose a `config.matcher` excluding `/_next/*` and static assets | `middleware.ts`

### Login button (Client Component)

- [ ] T030 [P] [US1] Test: LoginButton state machine across `idle → loading → success`, `idle → loading → error` (with `?error=*` paths from URL), `idle → loading → silent-cancel`, focus-on-mount, 30s timeout transitions to `error`, rapid-click prevention (FR-014), aria-busy/aria-live wiring | `app/(auth)/login/login-button.test.tsx`
- [ ] T031 [US1] Implement `LoginButton` Client Component: reads `?next=` and `?error=*` via `useSearchParams()`; calls `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: \`${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(safeNext)}\`, queryParams: { hd: 'sun-asterisk.com', prompt: 'select_account' } } })`; calls `window.location.assign(data.url)` on success; tracks `idle/loading/error` local state; receives focus on mount; runs a 30s `setTimeout` that fires `error` if no resolution; renders styled per design-style.md (305×60, gold bg, Montserrat 22/28 700, dark label, `gap-2`, rounded-lg) with hover elevation | `app/(auth)/login/login-button.tsx`

### OAuth callback route handler

- [ ] T032 [P] [US1] Test: `/auth/callback` route handler — happy path (exchange + redirect to `next`), missing `?code` (redirect to `/login?error=invalid_oauth`), `?error=access_denied` (redirect silently to `/login`), other `?error=*` (redirect to `/login?error=*`), exchange-failure 5xx (redirect to `/login?error=server_error`), domain rejection (post-exchange `signOut()` then redirect to `/login?error=domain_not_allowed`), `?next=` preservation, all open-redirect payloads (`https://*`, `//evil`, `\\evil`, `javascript:`, `data:`) rejected to default path | `app/auth/callback/route.test.ts`
- [ ] T033 [US1] Implement `GET /auth/callback` route handler: Zod-parses query params via `loginCallbackSchema`, calls `supabase.auth.exchangeCodeForSession(code)` with `lib/supabase/server.ts`, applies email-domain check from `lib/auth/config.ts` (sign out + redirect on rejection), resolves the safe redirect target via `safeNextPath`, returns `NextResponse.redirect(...)` | `app/auth/callback/route.ts`

### Login page Server Component + Footer

- [ ] T034 [P] [US1] Test: `LoginPage` renders all four regions (Header / Hero / LoginButton / Footer), default `vi` strings, presence of the page-level `aria-live="polite"` region, surfaces `?error=*` from URL into the error region, redirects authenticated visits to the post-login default | `app/(auth)/login/page.test.tsx`
- [ ] T035 [US1] Implement `LoginFooter` Server Component (Sun* © {year} via `t('footer.copyright')`, Montserrat Alternates 16/24 700, white, top hairline border `var(--color-divider)`); positioned via `mt-auto` flex (FR-012) | `app/(auth)/login/login-footer.tsx`
- [ ] T036 [US1] Implement `LoginPage` Server Component: full-bleed background (key visual `<Image>` + the two cover gradients), translucent header (logo `<Image>` + `<LanguageSwitcher />`), hero column (Root Further `<Image>` + B.2 copy via `t('hero.line1')` / `t('hero.line2')`), `<Suspense fallback={<LoginButtonSkeleton />}><LoginButton /></Suspense>`, page-level `aria-live="polite"` region near the button, `<LoginFooter />`; layout matches design-style.md ASCII (px-36 py-24 outer, gap-30 / gap-20 / gap-6 column gaps, max-w 1152, etc.); handles authenticated-visit redirect via `lib/supabase/server.ts` `getUser()` check | `app/(auth)/login/page.tsx`

**Checkpoint**: User Story 1 complete and independently testable. The MVP path (sign in → home) works end-to-end.

---

## Phase 4: User Story 2 — Authenticated-redirect guard (Priority: P1)

**Goal**: A user with a valid Supabase session who navigates to `/login` is redirected to the post-login destination on the server side, before any Login UI is rendered.

**Independent Test**: With an authenticated session in cookies, fetch `/login` and assert the response is a 307/302 redirect to `/` (or the resolved `?next=`), and that no Login HTML is sent.

> **Note**: most coverage already exists from Phase 3 (the middleware truth table). This phase adds the missing branch and its test.

- [ ] T037 [US2] Test: middleware case "authenticated user navigates to `/login`" → redirected to `POST_LOGIN_DEFAULT_PATH` (or safe `?next=`) with no UI rendered | `middleware.test.ts` (additional case)
- [ ] T038 [US2] Implement the authenticated-on-`/login` branch in `middleware.ts` (refresh session → if user is authenticated AND path is `/login`, redirect to safe `next` or default) | `middleware.ts`

**Checkpoint**: Authenticated visits to `/login` are intercepted before render. US1 and US2 both shipping P1.

---

## Phase 5: User Story 3 — Switch interface language (Priority: P2)

**Goal**: A user clicks the language selector, picks `EN`, and sees the entire Login screen re-render in English; the chosen locale persists across reload.

**Independent Test**: On a fresh visit to `/login`, click the language switcher, select `EN`, then reload — the Login screen renders in English on both visits and the `saa_locale=en` cookie is set.

### Server Action

- [ ] T039 [P] [US3] Test: `setLocaleAction('en')` writes the `saa_locale` cookie with attributes `maxAge: 60*60*24*365`, `sameSite: 'lax'`, `path: '/'`; rejects unsupported codes via Zod; `revalidatePath('/', 'layout')` is called | `lib/i18n/actions.test.ts`
- [ ] T040 [US3] Implement `setLocaleAction` Server Action (`'use server'` directive at top, Zod validation, cookie write, `revalidatePath('/', 'layout')`) | `lib/i18n/actions.ts`

### Language switcher (Client Component)

- [ ] T041 [P] [US3] Test (**design scope — mouse-driven**): `LanguageSwitcher` click interactions — click selector toggles dropdown open/closed; click an option calls mocked `setLocaleAction` with the correct `Locale` and closes the dropdown; outside-click (`pointerdown` outside the container) dismisses without changing the persisted locale; clicking the already-active option closes without re-invoking the action; flag + uppercase label + chevron render correctly; ARIA roles and state attributes (`role="combobox"`, `role="listbox"`, `role="option"`, `aria-expanded`, `aria-controls`, `aria-selected`) correctly reflect the open/closed and active states. | `app/(auth)/login/language-switcher.test.tsx`
- [ ] T041a [P] [US3] Test (**constitution §V baseline — keyboard a11y, counts toward TR-005**): when the combobox has focus, Enter / Space / ArrowDown opens the listbox; ArrowUp / ArrowDown move focus between options with wrap; Home / End jump first / last; Enter or Space on a focused option selects it; Esc closes the listbox and returns focus to the combobox. These assertions are the WCAG 2.1 AA baseline and ship with the implementation regardless of the click design scope (per plan.md Notes — LanguageSwitcher interaction scope). | `app/(auth)/login/language-switcher.test.tsx`
- [ ] T042 [US3] Implement `LanguageSwitcher` Client Component. **Design scope (per Figma)**: reads active locale from `useLocale()` (`next-intl/client`); renders flag + uppercase display label + chevron per design-style.md (108×56, padding 16, gap 0.5, rounded, font Montserrat 16/24 700, tracking 0.15px, white text); click toggles dropdown; click on option calls `startTransition(() => setLocaleAction(code))`; outside-click dismisses; never writes `document.cookie` directly; chevron rotates 180° when `aria-expanded=true`. **§V baseline (added alongside the click model, not part of the design scope)**: full ARIA combobox/listbox roles + the keyboard interactions in T041a + focus return on Esc. | `app/(auth)/login/language-switcher.tsx`

### Translation completeness

- [ ] T043 [P] [US3] Extend `lib/i18n/messages/en.json` with full English translations for `login.*` (hero copy + button label), `errors.*` (5 OAuth error messages), `footer.*` (copyright); document the `vietnamese` font subset is required only for `vi` so EN can fall back if not loaded | `lib/i18n/messages/en.json`
- [ ] T044 [US3] Test: page render with `saa_locale=en` cookie — verify hero copy, button label, and footer copyright all switch to English; `<html lang="en">` is set | `app/(auth)/login/page.test.tsx` (additional case)

**Checkpoint**: All three user stories complete. Login is feature-complete pending Polish.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: E2E coverage, performance, responsive verification, security pass, documentation. Some tasks depend on real Supabase/test-project access.

- [x] T044a Fix footer font: `font-[family-name:var(--font-montserrat-alt)]` arbitrary syntax produced no CSS in Tailwind v4, so the footer copyright was silently falling back to Montserrat instead of rendering in Montserrat Alternates per design-style.md. Replaced with the `font-montserrat-alt` utility auto-generated from the `@theme` token. Audit confirmed all other text components (hero, button, language switcher, listbox options) correctly inherit the body's Montserrat default. | `app/(auth)/login/login-footer.tsx`


- [ ] T045 [P] E2E test: happy path (unauthenticated → click LOGIN → OAuth (stubbed or via Supabase test mode) → callback → session → redirect to `/`) | `tests/e2e/login.spec.ts`
- [ ] T046 [P] E2E test: authenticated visit to `/login` redirects without rendering UI | `tests/e2e/login.spec.ts`
- [ ] T047 [P] E2E test: protected-route deep-link preservation (visit `/dashboard/foo` while signed out → redirected to `/login?next=/dashboard/foo` → after sign-in lands on `/dashboard/foo`) | `tests/e2e/login.spec.ts`
- [ ] T048 [P] E2E test: open-redirect rejection (visit `/login?next=https://evil.example` → after sign-in lands on `/`, NOT evil.example) | `tests/e2e/login.spec.ts`
- [ ] T049 [P] E2E a11y assertions via `axe-playwright` against `/login` (default `vi` and after switching to `en`) — zero WCAG 2.1 AA violations (SC-005) | `tests/e2e/login.spec.ts`
- [ ] T050 [P] Run Lighthouse / Web Vitals against `/login`; assert FCP < 1.5s at 75th percentile (SC-003); fix any regressions before close-out | (manual + CI report)
- [ ] T051 [P] Verify responsive layout at mobile (360px), tablet (768px), and desktop (1280px) per constitution §V; update Tailwind utilities in `app/(auth)/login/page.tsx` if breakpoints behave differently than design-style.md predicts | `app/(auth)/login/page.tsx`
- [ ] T052 [P] Run `npm audit`; address any high/critical vulnerabilities introduced by the new dependencies | `package.json`, `package-lock.json`
- [ ] T053 [P] Update README with the dev workflow (`.env.local` setup steps, how to run `dev`/`test`/`test:e2e`, Supabase Auth provider configuration notes) | `README.md`
- [ ] T054 Document the post-merge follow-up: regenerate `types/database.types.ts` after `momorph.database` lands the `profiles` migration; add a CI pipeline (`chore: add CI`) that runs `npm run typecheck && npm run lint && npm test && npm run test:e2e` per constitution Development Workflow | (no immediate file change; track in plan.md or issues)

**Checkpoint**: All E2E tests passing, FCP target met, responsive layout verified, no security vulnerabilities, README updated. Login feature ready to merge.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: no dependencies — start immediately.
- **Phase 2 (Foundation)**: depends on Phase 1 completion. **BLOCKS all user-story phases.**
- **Phase 3 (US1)**: depends on Phase 2.
- **Phase 4 (US2)**: depends on Phase 3 (extends middleware authored in T029); could also be done concurrently with T029 if a dev consolidates both branches.
- **Phase 5 (US3)**: depends on Phase 2 (i18n foundation); independent of US1/US2 — can ship in parallel after Phase 2.
- **Phase 6 (Polish)**: depends on US1, US2, US3 being complete.

### Within Each Phase

- Test tasks (T028, T030, T032, T034, T037, T039, T041, T041a, T044) MUST be authored AND CONFIRMED FAILING before their corresponding implementation task.
- Helpers (T013–T024) before Server Components / route handlers that import them (T029, T031, T033, T036).
- Implementation before integration polish.
- A user story is "complete" only when its checkpoint criterion is met.

### Critical-path summary (single developer, sequential)

```
T001 → T002 → T003–T010 (parallel) → T011, T012 → T013–T024 (parallel)
   → T025, T026 → T027 → [Phase 2 done] → T028 → T029 → T030 → T031
   → T032 → T033 → T034 → T035 → T036 → [Phase 3 done]
   → T037 → T038 → [Phase 4 done] → T039 → T040 → T041, T041a (parallel) → T042 → T043 → T044
   → [Phase 5 done] → T045–T053 (parallel) → T054 → done
```

### Parallel Opportunities

- All Phase 1 setup tasks T003–T010 are `[P]` — different files, no inter-deps.
- Phase 2: T013–T024 (Supabase + auth + i18n + types) are mostly `[P]`; only the `next.config.ts` and `app/layout.tsx` modifications (T025, T026) and the design-token block (T011, T012) must be sequential because they touch shared files.
- Phase 3: tests T028, T030, T032, T034 are all `[P]` (different files, no inter-deps once Phase 2 is done). Implementations T029, T031, T033, T036 can run in parallel across multiple developers, sequentially within a single dev's work.
- Phase 5 can run concurrently with Phase 4 (different files, different concerns).
- Phase 6 polish tasks T045–T053 are largely `[P]` — different files / different verification surfaces.

### Example: 2-developer parallelization

| Developer A                              | Developer B                          |
| ---------------------------------------- | ------------------------------------ |
| Phase 1: T001 → T002 → T005 → T007       | Phase 1: T003 → T004 → T008 → T009 → T010 |
| Phase 2: T011 → T013 → T015 → T017–T019  | Phase 2: T012 → T014 → T016 → T020–T024 → T026 |
| Phase 3: T028 → T029 → T037 → T038       | Phase 3: T030 → T031 → T032 → T033 → T034–T036 |
| Phase 6: T045–T048 (E2E core flows)      | Phase 5 (US3 entirely) → Phase 6: T049–T053 |

---

## Implementation Strategy

### MVP First (Recommended)

1. Complete **Phase 1 + 2** (one-time foundation; ~25 tasks).
2. Complete **Phase 3 (US1)** only.
3. **STOP and VALIDATE**: a user can sign in with `@sun-asterisk.com` Google and reach `/`.
4. Decide: deploy MVP, or continue to Phase 4.

### Incremental Delivery

1. Setup + Foundation (Phases 1–2) → merge as `feat/login-foundation` (or split into `chore: project setup` + `feat(auth): supabase ssr + i18n scaffolding`).
2. + User Story 1 → test → deploy (`feat(auth): google oauth sign-in`).
3. + User Story 2 (middleware authenticated-on-/login branch) → test → deploy.
4. + User Story 3 (language switcher) → test → deploy (`feat(i18n): language switcher with vi + en`).
5. + Polish → test → deploy.

### Per-task workflow

- Run `npm run typecheck` before committing each task.
- Run the unit/integration tests touching the changed file (`npm test -- <path>`) before committing each implementation task.
- Mark tasks complete inline (`- [x]`) and commit per logical group with conventional commit messages.

---

## Validation Checklist

Before declaring the feature complete:

- [ ] All 54 tasks marked `[x]` (or explicitly deferred with rationale in plan.md).
- [ ] `npm run typecheck` passes with zero errors.
- [ ] `npm run lint` passes with zero errors.
- [ ] `npm test` passes with ≥ 80% coverage on the touched files.
- [ ] `npm run test:e2e` passes against a local Supabase project (or a stubbed OAuth provider).
- [ ] Spec → Plan Coverage Trace in plan.md is fully checked off.
- [ ] Open spec questions Q1, Q2, Q4, Q10 either resolved by product or implemented at the documented defaults.
- [ ] No CSS values (colors, fonts, paddings, etc.) in component code that aren't sourced from `app/globals.css` or design-style.md tokens.
- [ ] `npm audit` reports zero high/critical vulnerabilities.

---

## Notes

- **Constitution §III "test files live beside source files"** — every `*.test.ts(x)` is co-located with the file it tests, not in a separate `tests/` tree (E2E is the only exception).
- **Test runner picks up files matching `**/*.test.{ts,tsx}`** by default in Vitest, so colocated tests need no extra config.
- **Conventional commit suggestions** as tasks complete:
  - `chore(deps): add supabase + zod + next-intl + test stack`
  - `feat(i18n): scaffold next-intl with vi default and en bundles`
  - `feat(auth): add supabase ssr helpers and route guard middleware`
  - `feat(login): google oauth sign-in flow`
  - `feat(login): language switcher with cookie-backed locale`
  - `test(login): e2e coverage with axe a11y assertions`
- **`design-style.md` is the SAA brand-token source of truth** — extend it for subsequent screens rather than re-deriving from Figma.
