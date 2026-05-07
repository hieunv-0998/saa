# Research: Homepage SAA

**Frame**: `i87tDx10uM-homepage-saa`
**Date**: 2026-05-07
**Spec**: `specs/i87tDx10uM-homepage-saa/spec.md`

---

## Purpose

Capture the small set of findings from inspecting the codebase. Unlike the Login feature (a from-scratch foundation), the Homepage **inherits a working scaffold** from the shipped Login feature. Most "research" output here is which of those scaffolds to reuse, what to promote to shared locations, and the few new capabilities the Homepage needs.

---

## Codebase Analysis

### Repo state at planning time

| Aspect                | State                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Framework             | Next.js 16.2.4 App Router                                                                      |
| React                 | 19.2.4                                                                                         |
| TypeScript            | 5.x (`strict: true`, paths alias `@/*` → repo root)                                           |
| Styling               | Tailwind CSS v4 (configured via `@tailwindcss/postcss`)                                       |
| Existing routes       | `/login` (auth), `/auth/callback` (OAuth handler), `/` (boilerplate Create-Next-App page)     |
| Existing layout       | `app/layout.tsx` async with Montserrat fonts + `next-intl` provider + `<html lang>` from cookie |
| Auth                  | `@supabase/ssr` integrated; middleware route guard with public allow-list (`/login`, `/auth/callback`) |
| i18n                  | `next-intl` with `vi`/`en` bundles + `saa_locale` cookie + `setLocaleAction` Server Action     |
| LanguageSwitcher      | Full ARIA listbox at `app/(auth)/login/language-switcher.tsx` (17 unit tests)                  |
| Tokens                | SAA gold-on-dark theme in `app/globals.css` (`--color-bg #00101a`, `--color-primary #FFEA9E`, etc.) |
| Test stack            | Vitest + RTL + jsdom + Playwright + axe-playwright (94 tests + 1 todo across 8 files)         |
| Validation            | `zod` for boundary validation                                                                  |
| Database types        | Placeholder `types/database.types.ts` (regenerated after `momorph.database`)                  |
| Existing assets       | Login frame assets in `public/assets/login/{logos,icons,images}/`                             |

### Existing patterns the Homepage will reuse

| Pattern                                     | Location                                                          | How Homepage uses it                                         |
| ------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| Server-Component-first page                 | `app/(auth)/login/page.tsx`                                       | Same model: `app/page.tsx` becomes a Server Component, with small `'use client'` islands (countdown, language switcher, account menu, notification panel, floating widget) |
| `@supabase/ssr` server helper               | `lib/supabase/server.ts` + `lib/supabase/middleware.ts`           | Server-side `getUser()` to gate auth-only header items + admin check |
| Middleware route guard                      | `middleware.ts` with `PUBLIC_PATHS` set                           | Add `/` to the public allow-list                             |
| `next-intl` translations                    | `lib/i18n/{config,server-cookie,request}.ts` + `messages/{vi,en}.json` | Reuse — append `homepage.*`, `awards.*`, `kudos.*`, `header.*`, `footer.*` namespaces |
| `setLocaleAction` Server Action             | `lib/i18n/actions.ts`                                             | Reuse as-is for the language switcher                        |
| LanguageSwitcher Client Component           | `app/(auth)/login/language-switcher.tsx`                          | **Promote** to `components/layout/language-switcher.tsx` (or `components/ui/`) so Login + Homepage + future screens share it |
| Tailwind v4 design tokens                   | `app/globals.css` `@theme inline`                                 | Reuse — extend with any new tokens fetched from Figma at implementation time |
| Montserrat / Montserrat Alternates fonts    | `app/layout.tsx` via `next/font/google`                           | Reuse — already wired                                        |
| Z-index layering convention                 | Login header at `z-30`, main/footer at `z-10`                     | Apply same convention to the Homepage's header so its dropdowns (account menu, notification panel, language switcher) remain clickable over the hero/awards content |
| `safeNextPath` redirect helper              | `lib/auth/redirect.ts`                                            | Not needed for this screen (no `?next=` consumption)         |

### Existing patterns NOT reused

- The `/auth/callback` route handler is auth-specific; the Homepage doesn't add new auth flow.
- The Login's `LoginButton` state machine doesn't map to Homepage interactions.

---

## Reusable Components (to be promoted from Login feature)

| Existing path                                        | New shared location                                       | Rationale                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------- |
| `app/(auth)/login/language-switcher.tsx`             | `components/layout/language-switcher.tsx`                 | Used by Login header AND Homepage header (and future screens)             |
| `app/(auth)/login/login-header.tsx` (Login-specific) | n/a — Login keeps its own simpler header                  | The Homepage header is more complex (primary nav + bell + account); separate component |
| `app/(auth)/login/login-footer.tsx`                  | `components/layout/site-footer.tsx`                       | Similar shape (logo + nav + copyright) but Homepage adds the `Tiêu chuẩn chung` link and 3 nav items vs Login's centred copyright. Refactor into a shared `<SiteFooter>` that takes a `nav` prop. Login's existing footer should migrate to consume the shared component. |

> **Promotion is part of this feature's scope** — see Project Structure → Modified Files.

---

## New components / modules the Homepage introduces

| Module                                            | Path                                                      | Owner / Purpose                                                |
| ------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| Site header (with primary nav)                    | `components/layout/site-header.tsx`                       | Logo + 3 primary-nav links + LanguageSwitcher + (auth) Bell + (auth) Account |
| Active-link helper                                | `lib/navigation/active-link.ts`                           | `isActive(currentPath, navHref): boolean` — path-prefix match per spec      |
| Routes constant                                   | `lib/routes.ts`                                           | Centralised route names (resolves Q17 + Q18)                                |
| Awards content                                    | `lib/content/awards.ts`                                   | Static array of 6 award categories (Q3 default — content-as-code over DB)   |
| Event config                                      | `lib/content/event.ts` + env vars                         | ISO-8601 datetime + venue + live-stream URL (Q2 default — env var)          |
| Countdown Client Component                        | `app/_components/countdown.tsx`                           | Hero's 3 tiles, ticks every minute, past-event freeze                       |
| Account menu Client Component                     | `components/layout/account-menu.tsx`                      | Dropdown with Profile / Sign out / Admin Dashboard (admin-only)             |
| Sign-out Server Action                            | `lib/auth/actions.ts`                                     | `signOutAction()` — clears Supabase session + `redirect('/login')`          |
| Notification bell Client Component                | `components/layout/notification-bell.tsx`                 | Bell icon + badge + panel; fetches `/api/notifications` on open              |
| Notification list Client Component                | `components/layout/notification-panel.tsx`                | Inner panel content rendered when bell is open                              |
| Award cards                                       | `app/_components/award-card.tsx` + `app/_components/awards-grid.tsx` | 6-card grid + reusable card                                       |
| Kudos promo block                                 | `app/_components/kudos-promo.tsx`                         | Server-rendered block on the homepage                                       |
| Floating widget                                   | `components/layout/floating-widget.tsx`                   | Fixed pill bottom-right; opens a small action menu                          |

> Underscore-prefixed `_components` directory inside `app/` is a Next.js convention for **private components** (never become routes). Use it for Homepage-specific pieces; promote to `components/layout/` when a second screen consumes them.

---

## Integration Points

### APIs / data sources

| Source                                  | Purpose                                          | Default decision                                             |
| --------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| Supabase Auth `getUser()` server-side   | Auth gate + admin role check                     | Reuse `lib/supabase/server.ts`. Existing.                    |
| Event config (Q2)                       | Countdown target + venue + live stream           | Default: env vars (`NEXT_PUBLIC_EVENT_STARTS_AT`, `NEXT_PUBLIC_EVENT_VENUE`). Build-time, simplest. |
| Awards data (Q3)                        | 6 award categories                               | Default: static `lib/content/awards.ts`. Easier to translate via i18n keys. |
| Notification count + list               | Bell badge + panel content                       | New endpoints `/api/notifications` and `/api/notifications/unread-count` (Server Route Handlers reading via Supabase). Auth-only. |
| Sign-out                                | Clear session, redirect to `/login`              | New Server Action `signOutAction` in `lib/auth/actions.ts`.  |
| Kudos promo                             | Localised copy (label + title + description + image alt) | Default: static i18n keys, no API.                          |

### Database entities (to be confirmed by `momorph.database`)

| Entity        | Source                                                                 | Notes                                                                  |
| ------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `auth.users`  | Supabase built-in                                                      | Existing                                                               |
| `profiles`    | App-level table (already on `momorph.database`'s scope from Login spec) | Adds `role` column (`'regular' \| 'admin'`) — drives admin-menu gating |
| `notifications` | New table — `id`, `user_id` (FK), `message`, `created_at`, `read`     | RLS: select rows where `auth.uid() = user_id`                          |

### Roles + admin gating (Q10)

- Role stored on the `profiles` table as `role: 'regular' | 'admin'` (default `regular`). RLS-protected; the app reads it via the server-side Supabase client.
- Admin check happens on the server: `await getProfile(user.id).role === 'admin'`. The `Admin Dashboard` menu item is conditionally rendered only when this returns true. Client never sees the DOM otherwise.

---

## Potential Challenges

| Challenge                                                                       | Impact | Mitigation                                                                                            |
| ------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| Server-Component / Client-Component boundary for the Countdown                  | Low    | Hero is Server Component; `<Countdown />` is a small client island that takes the target ISO-8601 string as a prop. Native `Date` math, no extra deps. |
| Hydration mismatch in Countdown (server vs client clock)                        | Medium | Server emits a static frozen-clock initial render; the client takes over on mount and recomputes from `new Date()`. Wrap in `<Suspense>` or use a `useEffect` to start ticking after first paint. |
| Header popovers (account menu, notification panel, language switcher dropdown) overlap each other | Medium | Only one popover open at a time. Each tracks its own `isOpen`; opening one closes the others. Implement via a small `<HeaderPopoverContext>` or by using browser focus management (clicking a different trigger naturally focuses it, closing the previous popover). |
| Z-index for floating widget vs popovers                                         | Low    | Widget at z-20 (below header z-30 popovers). Inside its own panel, z-30. |
| Awards-grid SSR with i18n keys when the awards list comes from a static array  | Low    | `lib/content/awards.ts` exports the 6 entries with `nameKey: 'awards.topTalent.name'`, `descriptionKey: 'awards.topTalent.description'`. Server Component resolves via `next-intl` `getTranslations`. |
| Notifications without a real-time channel (Q7)                                 | Low    | v1 fetches on-mount only. Document this limitation in the bell component and revisit when Realtime infra exists. |
| Hash navigation (`/awards-information#<slug>`) broken by Next.js client-side router | Medium | Use `<Link href={`${ROUTES.awardsInformation}#${slug}`} />` — Next.js `<Link>` preserves hash. The Awards Information page must render sections with matching `id` attributes (it owns that contract). |
| Routes asserted (Q18) before the destination screens exist                      | Medium | Centralise in `lib/routes.ts`. When Awards Information / Sun* Kudos specs land, change once, all call sites update. |

---

## Recommendations

### Architecture Recommendations

1. **Server-Component-first.** `app/page.tsx` is a Server Component that renders the entire screen tree. Only specific interactive pieces are `'use client'` islands.
2. **Promote shared layout NOW, not later.** Header, footer, and language switcher already need to be reused on the Homepage. Promoting them as part of this feature keeps the diffs scoped (rather than forcing a follow-up "extract" PR when Awards Information lands).
3. **Centralise routes in `lib/routes.ts`.** Single source of truth for route names. Resolves Q17/Q18 with one config point.
4. **Static content over DB for v1.** Awards and event config live in `lib/content/{awards,event}.ts`. If/when the team wants admin editability, swap to DB-backed without changing component code (the data shape stays the same).
5. **No new runtime dependencies.** Native `Date`, `setInterval`, and the existing stack (Supabase + next-intl + Tailwind) cover the spec.
6. **Auth-gate on the server, not on the client.** The bell + account icon DOM is conditionally rendered server-side via `getUser()`; unauthenticated users never see the markup.

### Implementation Recommendations

1. **Start with**: extending the middleware allow-list (one-line change) so `/` is reachable. Then build the static page shell (header + hero placeholder + footer) before adding the countdown + interactive islands.
2. **Leverage**: every Login-feature scaffold (test stack, i18n, Supabase, fonts, tokens). The biggest "save" is the LanguageSwitcher — promoting it costs ~5 minutes vs reimplementing.
3. **Avoid**: duplicating the footer copyright. Use a shared `<SiteFooter>` that both the Login screen (centred copyright only) and Homepage (with nav + standards link) consume via props.

### Testing Recommendations

1. **Focus on**: countdown state machine (idle/before-event/at-zero/invalid-config), award-card slug-to-anchor navigation, server-side auth gating in the header, notification panel state transitions.
2. **Mock**: Supabase + notifications fetcher in unit tests; render the page with both authenticated and unauthenticated mocks to verify the server-side gate.
3. **E2E**: visit `/` while signed out (verify public render), visit `/` while signed in (verify bell + account icon appear), click an award card (verify hash navigation lands at `/awards-information#<slug>`).

---

## Files to Review Before Implementation

- [ ] `.momorph/constitution.md` — sections II (Next.js + Supabase), IV (Security), V (Responsive)
- [ ] `.momorph/specs/i87tDx10uM-homepage-saa/spec.md` — Q1–Q18 must be answered (or defaults applied per this plan)
- [ ] `app/(auth)/login/language-switcher.tsx` — the reuse target; understand its props before promotion
- [ ] `middleware.ts` — the public allow-list to extend
- [ ] `app/layout.tsx` — already async with `getLocale()`; no changes expected
- [ ] `app/globals.css` — design tokens already established; extend if Figma extraction surfaces new ones
- [ ] `app/page.tsx` — currently boilerplate; replaced by Homepage

---

## Open Questions

The 18 questions in `spec.md` (Q1–Q18) are mirrored here for plan-time decisions. The plan applies defaults so planning isn't blocked; each can flip without restructuring the plan.

---

## Notes

The Homepage feature is **the project's second feature plan**, building on the foundation the Login feature established. Most plumbing already exists; this plan focuses on *adding* the Homepage's content + interactions, not on (re)building infrastructure. Subsequent screens (Awards Information, Sun* Kudos, Profile, Admin Dashboard) inherit the same shells.
