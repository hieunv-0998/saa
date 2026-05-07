# Implementation Plan: Homepage SAA

**Frame**: `i87tDx10uM-homepage-saa`
**Date**: 2026-05-07
**Spec**: [`spec.md`](spec.md)
**Research**: [`research.md`](research.md)

---

## Summary

Build the **public landing page at `/`** for SAA 2025 — the post-Google-OAuth destination AND the public face of the program. The Homepage is a Next.js App Router Server Component that renders five logical regions (header, hero, root-further intro, awards grid + Kudos promo, footer) with a small set of `'use client'` islands for the interactive bits (countdown, language switcher, account menu, notification bell, floating widget).

The Homepage **inherits a working scaffold** from the Login feature (Supabase SSR helpers, middleware, i18n, Tailwind tokens, Montserrat fonts, test stack, LanguageSwitcher). This plan focuses on three things:

1. **Promoting** Login-feature components that the Homepage now also needs (LanguageSwitcher → shared layout).
2. **Extending** the middleware allow-list so `/` is reachable for unauthenticated visitors.
3. **Adding** the Homepage-specific content and interactions: hero countdown, awards grid with hash-anchored navigation, notifications + account-menu auth-only affordances, Kudos cross-promo, and the floating quick-action widget.

The plan applies sensible defaults to the 18 open spec questions so planning isn't blocked; each is flagged with structural impact in the Open Questions section.

---

## Technical Context

**Language/Framework**: TypeScript 5.x (strict) / Next.js 16 App Router / React 19
**Primary Dependencies** (all existing): `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `next-intl`, Tailwind CSS 4. **No new runtime dependencies for v1.**
**Database**: Supabase (PostgreSQL) — `auth.users` (built-in) + `profiles` (already on `momorph.database`'s scope from Login spec; this feature adds a `role` column requirement) + `notifications` (new, predicted)
**Testing**: Vitest + RTL + jsdom (unit/integration), Playwright + axe-playwright (E2E) — all already configured
**State Management**: Server-side via Supabase session cookies; minimal client state inside the islands (`useState`); locale unchanged from Login
**API Style**: Mostly server-rendered (Supabase client SDK on the server) + a handful of new Server Route Handlers for notifications + a sign-out Server Action

---

## Spec Coverage Trace

Every requirement in `spec.md` maps to a phase or file in this plan. Use this table to verify nothing is silently dropped.

| Spec item                                          | Plan coverage                                                                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **US1** (View Homepage + countdown, P1)            | Phase 2 (page shell + countdown island)                                                                                          |
| **US2** (Browse awards via grid, P1)               | Phase 3 (awards grid + slug-to-anchor `<Link>`)                                                                                  |
| **US3** (Switch language, P2)                      | Phase 1 (LanguageSwitcher promotion) + Phase 4 (mounted in header)                                                                |
| **US4** (Notifications panel, P2 auth-only)        | Phase 5 (NotificationBell + NotificationPanel + `/api/notifications`)                                                            |
| **US5** (Account menu, P2 auth-only)               | Phase 5 (AccountMenu + signOut Server Action + role check)                                                                       |
| **US6** (Kudos cross-promo, P2)                    | Phase 3 (KudosPromo block in page)                                                                                               |
| **US7** (Floating widget, P3)                      | Phase 6 (FloatingWidget MVP — opens placeholder menu; action set deferred per Q4)                                                |
| FR-001 (public render at `/`)                      | Phase 1 step 1 — extend middleware `PUBLIC_PATHS` to include `/`                                                                  |
| FR-002 (countdown 3 tiles + minute updates)        | `app/_components/countdown.tsx` (Phase 2)                                                                                       |
| FR-003 (zero state hides "Coming soon")            | Same component                                                                                                                   |
| FR-004 (invalid datetime fallback)                 | Zod-validated parse in `lib/content/event.ts`                                                                                   |
| FR-005 (Awards entry points)                       | Hero CTA + header link + footer link + 6 cards — all `<Link href={ROUTES.awardsInformation}>` (Phase 3, Phase 4)                  |
| FR-006 (slug navigation)                           | `<Link href={`${ROUTES.awardsInformation}#${slug}`} />` from each card (Phase 3)                                                  |
| FR-007 (Kudos entry points)                        | Same — 4 entry points all use `ROUTES.sunKudos`                                                                                  |
| FR-008 (active-link click → scroll-to-top)         | `<NavLink>` component (Phase 1) handles same-route clicks via `e.preventDefault() + window.scrollTo`                              |
| FR-009 (logo click → `/` + scroll-to-top)          | Same `<NavLink>` for the logo wrapper                                                                                             |
| FR-010 (auth-only header items)                    | Server-side gate in `<SiteHeader>` (Phase 4); client never sees DOM                                                              |
| FR-011 (bell badge)                                | `app/page.tsx` server-prefetches `getUnreadCount()` and passes the initial count as a prop to `<NotificationBell>`; the client island re-fetches via `/api/notifications/unread-count` only after manual refresh or panel open. **Avoids badge flicker between SSR and hydration.** (Phase 5) |
| FR-012 (bell opens panel)                          | `<NotificationBell>` `'use client'` (Phase 5)                                                                                    |
| FR-013 (account menu Profile/Sign out/Admin)       | `<AccountMenu>` `'use client'`; Admin Dashboard rendered conditionally based on server-passed `isAdmin` prop (Phase 5)            |
| FR-014 (Sign out → `/login`)                       | `signOutAction` Server Action (Phase 5)                                                                                          |
| FR-015 (locale persistence)                        | Existing `setLocaleAction` reused (Phase 1 promotion)                                                                            |
| FR-016 (popovers close on outside/Esc/re-click)    | Each popover Client Component implements click-outside + Esc; AccountMenu and NotificationBell mirror LanguageSwitcher's pattern |
| FR-017 (awards grid 3 col desktop / 2 col mobile)  | `<AwardsGrid>` Tailwind classes (Phase 3)                                                                                        |
| FR-018 (floating widget click opens menu)          | `<FloatingWidget>` (Phase 6)                                                                                                     |
| FR-019 (footer with hardcoded `2025` per Q16)      | `<SiteFooter>` (Phase 1 — promote, then Phase 4 mount)                                                                            |
| FR-020 (graceful awards-source failure)            | `lib/content/awards.ts` is a hardcoded constant — can't fail at runtime; if Q3 flips to DB, add try/catch in the Server Component |
| FR-021 (notification fetch failure UX)             | `<NotificationPanel>` shows retry message (Phase 5)                                                                              |
| TR-001 (FCP < 1.5s, Server-Component-first)        | Whole page is a Server Component except for 5 small islands                                                                      |
| TR-002 (server-side auth gating, no client gating) | Header reads `getUser()` + role server-side; conditionally renders client islands                                                |
| TR-003 (Supabase SSR + new endpoints)              | New `/api/notifications` endpoints + `signOutAction`                                                                            |
| TR-004 (Tailwind only)                             | Same conventions as Login                                                                                                        |
| TR-005 (a11y: keyboard, ARIA, focus return)        | Each Client Component implements per the §V baseline that the Login feature established                                          |
| TR-006 (test-first per §III)                       | Every Phase 2/3/4/5/6 step lists `**Test**` before `**Implement**`                                                                |
| Edge: rapid resize / awards data failure / countdown drift / bell SR-friendly badge / popover Esc | All covered in component implementations or test scenarios               |

---

## Constitution Compliance Check

*GATE: Must pass before implementation can begin.*

| Constitution Rule | How this plan satisfies it |
| ----------------- | -------------------------- |
| §I Clean Code & Source Organization | Files placed under `app/`, `components/layout/`, `lib/`, `lib/content/`, `lib/auth/`, `types/` per the prescribed tree. PascalCase components, kebab-case other files. No file expected to exceed 300 lines. |
| §II Next.js + Supabase Best Practices | Server Components default; only 5 small `'use client'` islands. `@supabase/ssr` for all server reads. Service-role key never imported from client code. Tailwind utilities + `@theme` tokens already in `globals.css`. |
| §III Test-First Development | Each user story's acceptance scenarios become failing tests before implementation. ≥80% unit/integration coverage; E2E covers all P1 stories. |
| §IV OWASP Security | Auth gating server-side (A07). Role check server-side. Notification list scoped via Supabase RLS (A01). Zod validates the event-config env var (A03). No new server-action input boundaries beyond sign-out + locale change. Production error responses opaque. |
| §V Responsive Web Design | Mobile-first Tailwind utilities; awards grid responsive (3 col desktop / 2 col mobile per spec FR-017). All popovers keyboard-operable; bell badge SR-friendly per spec a11y note. WCAG 2.1 AA verified via axe in E2E. |
| Tech Stack table | Zero new runtime deps; reuses everything from Login. Test stack reused. |
| Development Workflow | Feature lives on `feat/homepage` branch; conventional commits per the Login feature precedent. |

**Compliance status**: ✅ No violations or exceptions required.

---

## Architecture Decisions

### Frontend Approach

- **Component structure**: feature-based co-location for Homepage-specific bits in `app/_components/`; shared layout (header, footer, language switcher, account menu, notification bell, floating widget) in `components/layout/`.
- **Server-Component-first**: `app/page.tsx` is a Server Component. It calls `getUser()` once, looks up the user's `profiles.role` if authenticated, and passes both as props through the layout. Five `'use client'` islands cover the interactive bits.
- **Auth-gate on the server**: the header conditionally renders `<NotificationBell>` and `<AccountMenu>` client islands based on the server-side auth state. If `user === null`, the islands aren't even in the rendered HTML.
- **Routes constant**: every navigation target lives in `lib/routes.ts` as a `ROUTES` const object. Resolves Q17/Q18 with one source of truth.
- **Active-link match**: `<NavLink>` Client Component reads `usePathname()` and applies `aria-current="page"` + a visual highlight when the current pathname matches its `href` (path-prefix rule per spec).

### Backend Approach

- **No custom backend service.** Authentication remains via Supabase Auth (existing). Notifications and event config either come from Supabase tables (eventually) or static env vars / consts (v1).
- **New Server Route Handlers**:
  - `app/api/notifications/route.ts` (GET) — paginated notification list scoped via RLS.
  - `app/api/notifications/unread-count/route.ts` (GET) — count for the bell badge.
- **New Server Action**: `signOutAction` in `lib/auth/actions.ts` — `'use server'`, calls `supabase.auth.signOut()` then `redirect('/login')`.
- **Database**: this plan adds requirements on `momorph.database` — `profiles.role` column and a new `notifications` table with RLS. Schema details deferred there.

### State management

| Surface                         | Where                                                    |
| ------------------------------- | -------------------------------------------------------- |
| Auth state (server-rendered)    | `getUser()` + `profiles.role` lookup in `app/page.tsx`   |
| Locale (cookie)                 | `saa_locale` (existing)                                  |
| Countdown                       | `<Countdown>` `useState({now, target})` + `setInterval` (cleared on unmount) |
| Language switcher               | Existing `<LanguageSwitcher>` (after promotion)          |
| Account menu                    | `<AccountMenu>` `useState({isOpen})` + outside-click + Esc |
| Notification bell + panel       | `<NotificationBell>` `useState({isOpen, items, loading, error})`; fetches `/api/notifications` on first open |
| Floating widget                 | `<FloatingWidget>` `useState({isOpen})`                  |

### Integration points

- Existing services: Supabase Auth, `next-intl`.
- Shared components to leverage: existing `<LanguageSwitcher>`, existing fonts/tokens, existing middleware scaffold.
- New API contracts: `/api/notifications`, `/api/notifications/unread-count`, `signOutAction`.

---

## Project Structure

### Documentation (this feature)

```text
.momorph/specs/i87tDx10uM-homepage-saa/
├── spec.md          # Feature specification (already exists)
├── research.md      # Codebase research (already exists)
├── plan.md          # This file
└── tasks.md         # (next step) Generated by /momorph.tasks
```

### Source Code (new files)

```text
# Page route
app/
├── page.tsx                         # Server Component — replaces the Create-Next-App boilerplate
└── _components/                     # Homepage-specific (private, not routes)
    ├── countdown.tsx                # 'use client' — 3 tiles ticking every minute
    ├── hero.tsx                     # Server — key visual + countdown + event info + CTAs
    ├── root-further.tsx             # Server — intro paragraph (`B4`)
    ├── awards-grid.tsx              # Server — wraps the 6 award cards
    ├── award-card.tsx               # Server — single card with title + description + Chi tiết link
    └── kudos-promo.tsx              # Server — Sun* Kudos cross-promo block (D1/D2)

# Notification + sign-out route handlers + actions
app/api/
└── notifications/
    ├── route.ts                     # GET — cursor-paginated list (auth-only via RLS)
    │                                # Query params: ?cursor={created_at}_{id}&limit=20 (default)
    │                                # Response: { items: Notification[], nextCursor: string | null }
    └── unread-count/
        └── route.ts                 # GET — count for bell badge; auth-only

# Stub destinations for the account menu (avoid dev 404s — real screens TBD)
app/profile/
└── page.tsx                         # Stub Server Component — "Coming soon" placeholder
                                     # Authenticated route (middleware enforces). Real spec TBD.
app/admin/
└── page.tsx                         # Stub Server Component — "Coming soon" placeholder.
                                     # Admin-only — middleware enforces auth; the page itself checks
                                     # `getProfileRole(user.id) === 'admin'` and redirects to '/' otherwise.

# Shared layout (promoted from Login + new)
components/layout/
├── site-header.tsx                  # Server — logo + primary nav + LanguageSwitcher + (auth) bell + (auth) account
│                                    # IMPORTANT: header MUST be `relative z-30` so its dropdowns (account
│                                    # menu, notification panel, language listbox) render above <main>/<footer>
│                                    # at z-10 (same constraint Login's header solved). See login-header for
│                                    # the prior z-index regression-guard rationale.
├── site-footer.tsx                  # Server — logo + nav + standards link + copyright. Props:
│                                    #   - `nav?: NavItem[]` (Homepage passes 4 items; Login passes undefined → centred copyright)
│                                    #   - `copyrightYear?: string` (default `'2025'` — gala year hardcoded per Q16)
│                                    # Replaces app/(auth)/login/login-footer.tsx.
├── nav-link.tsx                     # 'use client' — active-link wrapper around <Link>
├── language-switcher.tsx            # 'use client' — PROMOTED from app/(auth)/login/language-switcher.tsx
├── account-menu.tsx                 # 'use client' — Profile / Sign out / Admin Dashboard popover
├── notification-bell.tsx            # 'use client' — bell + badge
├── notification-panel.tsx           # 'use client' — list panel inside the bell popover
└── floating-widget.tsx              # 'use client' — fixed pill bottom-right

# Library code
lib/
├── routes.ts                        # ROUTES = { home: '/', login: '/login', awardsInformation: '/awards-information', sunKudos: '/sun-kudos', profile: '/profile', adminDashboard: '/admin' }
├── content/
│   ├── awards.ts                    # Static array of 6 award categories with i18n keys + slugs
│   └── event.ts                     # ISO-8601 startsAt from env, Zod-validated.
│                                    # Venue + live-stream are i18n keys (`event.venue`, `event.liveStreamNote`)
│                                    # so they translate via the bundle, not via separate env vars per locale.
├── auth/
│   ├── actions.ts                   # 'use server' — signOutAction (calls supabase.auth.signOut(),
│   │                                # revalidatePath('/'), then redirect('/login'))
│   └── profile.ts                   # getProfileRole(userId): Promise<'regular' | 'admin'> — server-side
│                                    # query against the `profiles` table; returns 'regular' on missing/error
├── navigation/
│   └── active-link.ts               # isActive(currentPath, navHref): boolean (path-prefix match,
│                                    # ignores query + hash per spec FR-008 / active-state rule)
└── notifications/
    └── repository.ts                # Supabase queries — getUnreadCount(userId): Promise<number>,
                                     # listNotifications(userId, { cursor?, limit }): Promise<{
                                     # items: Notification[], nextCursor: string | null }>.
                                     # **Pagination: cursor-based on `created_at DESC + id DESC`,
                                     # default limit 20 (Q20).**

# i18n bundle additions (formal namespace structure)
lib/i18n/messages/
├── vi.json                          # Append:
│                                    #   homepage.hero.title              "ROOT FURTHER"
│                                    #   homepage.hero.comingSoon         "Coming soon"
│                                    #   homepage.hero.ctaAbout           "ABOUT AWARDS"
│                                    #   homepage.hero.ctaKudos           "ABOUT KUDOS"
│                                    #   homepage.rootFurther             (paragraph copy)
│                                    #   homepage.awardsHeader.caption    "Sun* annual awards 2025"
│                                    #   homepage.awardsHeader.title      "Hệ thống giải thưởng"
│                                    #   homepage.awardsHeader.description "Các hạng mục..."
│                                    #   awards.{topTalent|topProject|...}.{name|description}
│                                    #   awards.detailsCta                "Chi tiết"
│                                    #   kudos.label                      "Phong trào ghi nhận"
│                                    #   kudos.title                      "Sun* Kudos"
│                                    #   kudos.description                (short copy)
│                                    #   kudos.detailsCta                 "Chi tiết"
│                                    #   header.nav.aboutSaa              "About SAA 2025"
│                                    #   header.nav.awardsInformation     "Awards Information"
│                                    #   header.nav.sunKudos              "Sun* Kudos"
│                                    #   header.bell.label                "Thông báo"
│                                    #   header.bell.labelWithUnread      "Thông báo ({count} chưa đọc)"
│                                    #   header.account.label             "Tài khoản"
│                                    #   header.account.profile           "Hồ sơ"
│                                    #   header.account.signOut           "Đăng xuất"
│                                    #   header.account.adminDashboard    "Quản trị"
│                                    #   footer.nav.* (mirrors header.nav, plus footer.nav.standards)
│                                    #   footer.copyright                 "Bản quyền thuộc về Sun* © 2025"
│                                    #   floatingWidget.label             "Hành động nhanh"
│                                    #   event.venue                      "Nhà hát nghệ thuật quân đội"
│                                    #   event.timeLabel                  "Thời gian"
│                                    #   event.venueLabel                 "Địa điểm"
│                                    #   event.liveStreamNote             "Tường thuật trực tiếp tại Group Facebook Sun* Family"
│                                    #   countdown.days                   "DAYS"
│                                    #   countdown.hours                  "HOURS"
│                                    #   countdown.minutes                "MINUTES"
│                                    #   notifications.empty              "Bạn không có thông báo nào"
│                                    #   notifications.retry              "Thử lại"
└── en.json                          # English equivalents under the same key paths

# Public assets (downloaded from Figma during Phase 0)
public/assets/
└── homepage/
    ├── images/
    │   ├── key-visual.{png,webp}    # `mms_3.5_Keyvisual` background art
    │   ├── kudos.{png,webp}         # Sun* Kudos promo image
    │   └── awards/
    │       ├── top-talent.png
    │       ├── top-project.png
    │       ├── top-project-leader.png
    │       ├── best-manager.png
    │       ├── signature-creator-2025.png
    │       └── mvp.png
    ├── icons/
    │   ├── bell.svg                 # A1.6 notification icon
    │   ├── widget-pen.svg           # Widget left icon
    │   └── widget-saa.svg           # Widget right icon
    └── (logo + chevron + flag SVGs already in public/assets/login/...)

# Tests
app/page.test.tsx                            # Server Component render — both auth modes; redirects-when-?
app/_components/countdown.test.tsx           # State machine: idle / before / at-zero / invalid-config
app/_components/award-card.test.tsx          # Renders title/description/CTA with the correct link
app/api/notifications/route.test.ts          # GET — happy path, unauthenticated, RLS scoping
components/layout/site-header.test.tsx       # Logo, nav active state, auth-mode gating
components/layout/site-footer.test.tsx       # Nav + hardcoded copyright `2025`
components/layout/nav-link.test.tsx          # Active vs inactive, scroll-to-top on active click
components/layout/account-menu.test.tsx      # Open/close, Profile/Sign out/Admin role gate, Esc, click-outside
components/layout/notification-bell.test.tsx # Badge count, panel open, fetch-on-open
components/layout/floating-widget.test.tsx   # Open/close, fixed position class
lib/auth/actions.test.ts                     # signOutAction calls signOut + redirect to /login
lib/content/event.test.ts                    # Valid ISO-8601, invalid datetime fallback, missing env

tests/e2e/
└── homepage.spec.ts                         # Public render, auth render, award-card slug nav, locale switch persists
```

### Modified Files

| File              | Changes                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `middleware.ts`   | Add `'/'` to `PUBLIC_PATHS` set so unauthenticated visitors aren't redirected to `/login` (per spec FR-001).                              |
| `app/page.tsx`    | **Replace** the Create-Next-App boilerplate with the actual Homepage (Server Component using the new layout + page sections).             |
| `app/(auth)/login/page.tsx` | Import the promoted `<LanguageSwitcher>` from its new path (`@/components/layout/language-switcher`) instead of the colocated copy. |
| `app/(auth)/login/login-header.tsx` | Same — update import.                                                                                                             |
| `app/(auth)/login/login-footer.tsx` | **Replace** with a thin wrapper that renders `<SiteFooter />` (no `nav` prop → centred-copyright variant for the Login screen). The Login feature's existing `t('footer.copyright', { year })` call moves into the shared component (hardcoded `'2025'` per Q16). |
| `app/(auth)/login/language-switcher.tsx` | **Delete** after move (replaced by `components/layout/language-switcher.tsx`).                                                |
| `app/(auth)/login/language-switcher.test.tsx` | **Move** alongside the component (`components/layout/language-switcher.test.tsx`).                                            |
| `lib/i18n/messages/{vi,en}.json` | Append nine namespaces: `homepage`, `awards`, `kudos`, `header`, `footer.nav.*` (footer's `copyright` already exists from the Login feature), `floatingWidget`, `event`, `countdown`, `notifications`. Full key list documented under Project Structure → Source Code (i18n bundle additions). Copy Vietnamese strings from spec verbatim; produce English equivalents under the same key paths. |
| `lib/auth/config.ts` | If Q1 picks "show Sign in for unauthenticated visitors", add a `SHOW_SIGN_IN_AFFORDANCE` flag.                                       |
| `next.config.ts`  | No change expected.                                                                                                                       |
| `package.json`    | No new deps for v1.                                                                                                                       |
| `.env.example`    | Add `NEXT_PUBLIC_EVENT_STARTS_AT` (ISO-8601 with timezone offset, e.g., `2025-12-31T18:30:00+07:00`). Venue + live-stream note are i18n keys — NOT env vars — so they translate per locale. |

### Dependencies to add

**None.** Native `Date` covers the countdown; the existing stack (Supabase + next-intl + Tailwind + Zod + Vitest + Playwright) handles everything else.

---

## Implementation Strategy

### Phase 0: Asset Preparation

- Use MCP tools (`list_media_nodes`, `get_media_files`, `get_figma_image`) to download:
  - Key visual artwork (`mms_3.5_Keyvisual` group, node `2167:9027`).
  - Award card thumbnails — 6 images, one per `mms_C2.x_*` (nodes `2167:9075`–`2167:9081`). Each card contains a `Picture-Award` raster.
  - Sun* Kudos promo image (`mms_D1_Sunkudos`, node `3390:10349` and its descendant image).
  - Bell icon (component A1.6, node `I2167:9091;186:2101`).
  - Floating widget pen + SAA icons (component 6, node `5022:15169`).
  - Account icon (A1.8, node `I2167:9091;186:1597`).
- Save to `public/assets/homepage/{images,icons}/` per the frontend guideline (kebab-case filenames).
- Re-use existing assets where possible (logo, chevron, flag icons already in `public/assets/login/`).
- Optimize raster assets (WebP siblings); minify SVGs.

### Phase 1: Foundation (one-time work that unblocks everything else)

1. **Extend the middleware allow-list** — add `'/'` to `PUBLIC_PATHS` in `middleware.ts`. Verify with the existing middleware test that `/` no longer redirects unauthenticated traffic to `/login`.
2. **Add `lib/routes.ts`** with the centralised `ROUTES` constant (resolves Q17/Q18 with documented defaults).
3. **Promote `<LanguageSwitcher>`** from `app/(auth)/login/language-switcher.tsx` to `components/layout/language-switcher.tsx` (move the component AND its test). Update Login imports. Run tests; should still be 17 green.
4. **Extract `<SiteFooter>`** to `components/layout/site-footer.tsx` — accepts a `nav?: NavItem[]` prop. The Login footer becomes `<SiteFooter />` (no nav prop = centred copyright). Hardcode the copyright year as `2025` per Q16.
5. **Add `<NavLink>`** in `components/layout/nav-link.tsx` — wraps `<Link>` and applies `aria-current="page"` + the visual active state when `usePathname()` matches its `href` (path-prefix). Same-route click triggers `window.scrollTo({ top: 0, behavior: 'smooth' })` and prevents the default navigation.
6. **Add `lib/auth/actions.ts`** with the `signOutAction` Server Action.
7. **Add `lib/content/event.ts`** — read `NEXT_PUBLIC_EVENT_STARTS_AT` env var, Zod-validate as ISO-8601, expose `getEventConfig()` returning `{ startsAt: Date | null, venue, liveStreamUrl? }`. Returns `null` startsAt if env is missing/invalid (FR-004).
8. **Add `lib/content/awards.ts`** — static array of 6 categories with `id`, `slug`, `nameKey`, `descriptionKey`, `thumbnailSrc`. The 6 entries match the spec table.
9. **Add `lib/notifications/repository.ts`** — thin Supabase query helpers (`getUnreadCount`, `listNotifications`). Used by both the Route Handlers and any server-side prefetch.
10. **Append i18n bundles** — add `homepage`, `awards`, `kudos`, `header`, `footer`, `floatingWidget` namespaces to `vi.json` and `en.json`. Copy Vietnamese strings verbatim from the spec; English translations are standard equivalents.

### Phase 2: User Story 1 (P1) — Hero countdown + event info + CTAs

Test-first vertical slice:

1. **Test**: `lib/content/event.test.ts` — valid ISO-8601 returns Date; missing env returns `null`; invalid format returns `null`.
2. **Implement**: `lib/content/event.ts`.
3. **Test**: `app/_components/countdown.test.tsx` — initial render with `target` in the future shows correct days/hours/minutes (zero-padded); after fake-advancing 1 minute, the minutes tile decrements; with `target` in the past, all tiles show `00 00 00` and the `Coming soon` subtitle is hidden; with `target === null`, fallback placeholder renders.
4. **Implement**: `app/_components/countdown.tsx` (`'use client'`).
5. **Test**: `app/page.test.tsx` — renders header + hero (key visual `<Image>` + countdown island wrapped in `<Suspense>` + event info text + ABOUT AWARDS / ABOUT KUDOS CTAs) for an unauthenticated visitor.
6. **Implement**: `app/page.tsx` (Server Component) and `app/_components/hero.tsx`. The page uses the existing `<html lang>` + `NextIntlClientProvider` from `app/layout.tsx`.

**Checkpoint**: an unauthenticated user can visit `/` and see the hero with a live countdown.

### Phase 3: User Story 2 (P1) — Awards grid + Kudos promo

1. **Test**: `app/_components/award-card.test.tsx` — renders title/description/CTA all linking to `${ROUTES.awardsInformation}#${slug}`; missing slug falls back to `${ROUTES.awardsInformation}`.
2. **Implement**: `award-card.tsx` (Server Component using `<Link>` for navigation; `next-intl` for copy).
3. **Test**: `awards-grid.test.tsx` — renders all 6 cards in DOM order matching `lib/content/awards.ts`.
4. **Implement**: `awards-grid.tsx` (Server Component).
5. **Test**: page test extended to verify `<RootFurther>`, `<C1Header>` (awards section header), `<AwardsGrid>`, and `<KudosPromo>` are mounted.
6. **Implement**: `root-further.tsx`, awards section header (inline in page), `kudos-promo.tsx`. Wire i18n strings.

**Checkpoint**: clicking any award card or the hero CTAs navigates to the matching destination with the correct hash.

### Phase 4: User Story 3 (P2) — Header + Language switcher + Footer (mounted)

1. **Test**: `nav-link.test.tsx` — active vs inactive based on `usePathname()`; same-route click prevents default and scrolls to top.
2. **Implement**: `nav-link.tsx`.
3. **Test**: `site-header.test.tsx` — logo, primary nav (3 NavLinks), LanguageSwitcher mounted; for auth-only items, the test asserts the bell + account icons are NOT rendered when `user={null}`. Asserts the `<header>` className contains `z-30` (regression guard, mirrors Login's `login-header.test.tsx`).
4. **Test**: mobile-nav case — at narrow viewports, primary nav links collapse into a hamburger toggle (Q19 default).
5. **Implement**: `site-header.tsx` (Server Component; receives `user`, `isAdmin`, `unreadCount` props from `app/page.tsx`). Mounts `<MobileNavToggle>` (Client Component) below the `md` breakpoint to expand into a sheet panel with the same NavLinks.
6. **Test**: `site-footer.test.tsx` — hardcoded copyright `2025`, 4 footer NavLinks (`About SAA 2025`, `Awards Information`, `Sun* Kudos`, `Tiêu chuẩn chung`).
7. **Implement**: `site-footer.tsx` (already promoted in Phase 1; Phase 4 just mounts it on the Homepage).
8. **Test**: page-level integration — locale switch via cookie causes hero copy to flip from `vi` → `en`.

**Checkpoint**: the Homepage renders with full header + footer for unauthenticated visitors; language switcher works.

### Phase 5: User Stories 4 + 5 (P2 auth-only) — NotificationBell + AccountMenu + signOut

1. **Test**: `lib/auth/actions.test.ts` — `signOutAction` calls `supabase.auth.signOut()` and `redirect('/login')`.
2. **Implement**: `lib/auth/actions.ts`.
3. **Test**: `app/api/notifications/route.test.ts` — GET returns 200 + items for an authenticated user; 401 for unauthenticated; respects RLS.
4. **Test**: `app/api/notifications/unread-count/route.test.ts` — same pattern.
5. **Implement**: both route handlers using `lib/notifications/repository.ts`.
6. **Test**: `notification-bell.test.tsx` — badge presence based on prop; click opens panel; fetch-on-open populates list; fetch failure shows retry message; aria-label includes unread state.
7. **Implement**: `notification-bell.tsx` + `notification-panel.tsx`.
8. **Test**: `account-menu.test.tsx` — opens on click/Enter/Space; closes on click-outside/Esc/re-click; renders `Profile`/`Sign out` for regular role; renders ALL THREE for admin; clicking Sign out invokes `signOutAction`.
9. **Implement**: `account-menu.tsx`.
10. **Update** `site-header.tsx` to mount `<NotificationBell>` and `<AccountMenu>` conditionally based on the `user` prop.
11. **Update** `app/page.tsx` to read three things server-side and pass them through the layout: `getUser()`, `getProfileRole(user.id)` (mocked to `'regular'` until `momorph.database` lands the column), and (when authenticated) `getUnreadCount(user.id)`. Passing `unreadCount` as a prop avoids the bell-badge flicker between SSR and hydration.

**Checkpoint**: an authenticated user sees the bell + account icon; clicking the account icon and selecting Sign out clears the session and redirects to `/login`.

### Phase 6: User Story 7 (P3) — Floating widget

1. **Test**: `floating-widget.test.tsx` — opens on click; closes on outside-click/Esc; renders the placeholder action set (final actions deferred per Q4).
2. **Implement**: `floating-widget.tsx` mounted in `app/page.tsx` after the footer.

**Checkpoint**: floating pill is visible on `/`; clicking opens a placeholder menu.

### Phase 7: Polish & Cross-Cutting

1. Add E2E `tests/e2e/homepage.spec.ts` covering: public render (no auth redirect), authenticated render (bell + account visible), award-card slug navigation lands at `/awards-information#<slug>`, language switch persists across reload, sign-out clears session.
2. Run axe-playwright a11y assertions for both `vi` and `en` locales.
3. Run Lighthouse / Web Vitals for FCP < 1.5s (SC-001).
4. Verify responsive layout at mobile (360px), tablet (768px), and desktop (1280px) per constitution §V — pay special attention to awards-grid 2-col vs 3-col.
5. Run `npm audit`; address any high/critical CVEs.
6. Update README's "Routes" section to mention the Homepage.

---

## Risk Assessment

| Risk                                                                                | Probability | Impact | Mitigation                                                                                                                              |
| ----------------------------------------------------------------------------------- | ----------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Q1–Q18 not answered before implementation, defaults diverge from product intent     | Medium      | High   | Defaults applied per the Open Questions table; everything is config-driven (`lib/routes.ts`, `lib/content/*.ts`, `lib/auth/config.ts`) so course-corrections are non-structural. |
| Hash navigation breaks if Awards Information page picks a different slug scheme    | Medium      | High   | All slugs centralised in `lib/content/awards.ts`. The Awards Information feature MUST consume the same constant (or render `id` attributes from the same source). Contract documented in spec FR-006. |
| Hydration mismatch on the Countdown when server clock ≠ client clock                | Medium      | Medium | Server emits an SSR placeholder (`--`); the client takes over after `useEffect` fires and computes from `new Date()`. No diff because the SSR snapshot is intentionally the safe fallback. |
| LanguageSwitcher promotion accidentally breaks Login                                | Low         | High   | Move with `git mv` to preserve history; update imports in Login files; rerun the existing 17 LanguageSwitcher tests + the 10 Login tests that depend on the switcher. |
| Notifications back-end (table + RLS) not yet provisioned                            | Medium      | Medium | The Server Route Handlers tolerate missing tables — they return `{ items: [], unreadCount: 0 }` when the query throws. UI shows "Bạn không có thông báo nào" gracefully. |
| Profile + Admin Dashboard routes don't exist yet                                    | High        | Low    | The account-menu items render as plain `<Link>`s to the asserted routes. If those routes 404 in dev, the menu still works — only the destinations are stubs. Tracked in Dependencies. |
| Footer year drift if Login footer uses `{currentYear}` and Homepage uses `2025`     | Low         | Low    | Phase 1 step 4 hardcodes `2025` in the shared `<SiteFooter>`, fixing both pages atomically. |

### Estimated complexity

- **Frontend**: Medium (5 new client islands, all fairly small; the page itself is mostly composition).
- **Backend**: Low (2 thin Route Handlers + 1 Server Action; no new DB design owned by this feature).
- **Testing**: Medium (~40 new tests across components, integrations, and 1 E2E spec).

---

## Integration Testing Strategy

### Test Scope

- [x] Component / module interactions: page ↔ SiteHeader ↔ AccountMenu / NotificationBell; Countdown ↔ Suspense boundary; AwardsGrid ↔ AwardCard ↔ Link with hash.
- [x] External dependencies: Supabase Auth (existing); Supabase notifications query.
- [x] Data layer: `profiles.role` read; `notifications` query with RLS.
- [x] User workflows: public visit → render; authenticated visit → bell + account; award card click → hash navigation; language switch → cookie write + revalidatePath; sign-out → session clear + redirect.

### Mocking strategy

| Dependency           | Strategy                                             | Rationale                                                           |
| -------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| Supabase Auth (unit) | Mock `getUser()` + `signOut()`                       | Keep tests fast and offline                                         |
| Notifications repo (unit) | Mock `getUnreadCount` / `listNotifications`     | Same                                                                 |
| Supabase Auth (E2E)  | Real (local Supabase or test project)                | Sign-out flow is auth-state critical                                |
| Notifications (E2E)  | Seeded test data via Supabase                        | Verify RLS works end-to-end                                          |
| Date / time          | `vi.setSystemTime` for Countdown unit tests          | Deterministic time math                                              |
| `next/navigation`    | Mock `usePathname` for NavLink unit tests            | Same as Login feature precedent                                      |

### Coverage goals

| Area                                       | Target | Priority |
| ------------------------------------------ | ------ | -------- |
| Countdown state machine                    | 100%   | High     |
| AwardCard slug-to-href mapping             | 100%   | High     |
| NavLink active-state matcher               | 100%   | High     |
| Header auth-mode gating                    | 100%   | High     |
| AccountMenu role-gate (admin vs regular)   | 100%   | High     |
| NotificationBell badge + fetch error path  | 95%    | High     |
| signOutAction                              | 100%   | High     |
| Page-level integration (i18n + auth)       | 80%    | Medium   |
| E2E (5 critical paths)                     | All P1 + P2 stories | High |

---

## Dependencies & Prerequisites

### Required Before Start

- [x] Constitution reviewed.
- [x] `spec.md` reviewed — Q1–Q18 noted; defaults applied below.
- [x] `research.md` completed.
- [x] Login feature shipped — provides Supabase SSR helpers, middleware, i18n, LanguageSwitcher, design tokens, fonts, test stack.
- [ ] `momorph.database` updates — `profiles.role` column + new `notifications` table + RLS policies. The Homepage tolerates the absence of these (graceful fallbacks) but the auth-only stories aren't fully testable without them.
- [ ] Q1, Q2, Q3, Q15, Q18 answered by product (or defaults accepted).

### External Dependencies

- Supabase Auth (Google provider configured during Login feature).
- Supabase project with the `profiles` table extended for `role` and the `notifications` table created (TBD by `momorph.database`).

---

## Next Steps

After plan approval:

1. **Resolve** Q1, Q2, Q3, Q15, Q18 with product. The rest can use the documented defaults.
2. **Run** `/momorph.database` to design `profiles.role` + `notifications` schema + RLS.
3. **Run** `/momorph.tasks` to break this plan into executable tasks.
4. **Begin** implementation following the phased order above on `feat/homepage` branch.

---

## Open Questions (defaults applied)

The plan applies these defaults so planning isn't blocked. Confirm each before / during implementation; structural impact noted.

| #     | Question                                          | Default applied                                                                                          | Structural impact if changed                                                                              |
| ----- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Q1    | Auth-mode header — bell/account hidden vs `Sign in` affordance | Hidden entirely for unauthenticated visitors (simpler, matches the post-OAuth-as-primary-flow assumption) | Low — add a `<HeaderSignInLink>` Client Component; conditional in `site-header.tsx`. |
| Q2    | Event datetime source                              | Env var `NEXT_PUBLIC_EVENT_STARTS_AT` (ISO-8601). Venue + live-stream note are i18n keys (`event.venue`, `event.liveStreamNote`) — they translate per locale, no separate env vars per language. | Low — replace `lib/content/event.ts` with a Server-Component fetch from `/api/event/config`. The page becomes dynamic. |
| Q3    | Awards data source                                 | Static `lib/content/awards.ts` constant                                                                  | Low — swap the import for a `getAwards()` Server-side fetch from `/api/awards`. Component shape stays identical. |
| Q4    | Floating widget action set                         | Placeholder menu with TODO actions                                                                       | Trivial — add menu items.                                                                                  |
| Q5    | `Tiêu chuẩn chung` destination                     | Anchor link to `#tieu-chuan-chung` on the homepage (no separate route until a real destination exists)    | Trivial — change one href in `site-footer.tsx`.                                                            |
| Q6    | Award category slugs                               | `top-talent` / `top-project` / `top-project-leader` / `best-manager` / `signature-creator-2025` / `mvp` | Low — change strings in `lib/content/awards.ts`. Awards Information page MUST mirror.                       |
| Q7    | Notification freshness                             | Fetch-on-mount only (no Realtime in v1)                                                                  | Medium — add Supabase Realtime subscription in `notification-bell.tsx`.                                    |
| Q8    | Admin Dashboard route                              | Internal Next.js route at `/admin`                                                                        | Trivial — change `ROUTES.adminDashboard`.                                                                   |
| Q9    | Sign-out flow                                      | Server Action calls `signOut()` then `redirect('/login')`                                                 | Trivial — change the redirect target.                                                                      |
| Q10   | Admin role source                                  | `profiles.role` column (`'regular' \| 'admin'`)                                                          | Medium — replace `getProfileRole()` helper. Consumers (header, account-menu) unchanged.                    |
| Q11   | A1.2 active-link click on `/`                       | Scroll to top (no anchor; the homepage IS the About SAA 2025 content)                                     | Trivial — `<NavLink>` already does this.                                                                    |
| Q12   | Notification badge content                         | Numeric unread count (truncated to `99+` if > 99)                                                         | Trivial — change badge render in `notification-bell.tsx`.                                                  |
| Q13   | Floating widget on small viewports                 | Visible (smaller — Tailwind responsive classes per Figma)                                                 | Trivial — change Tailwind utilities.                                                                        |
| Q14   | Countdown tick alignment                           | 60s-from-mount (simpler; visitor drift acceptable for minute granularity)                                 | Low — add `setTimeout` to align to next minute boundary, then switch to `setInterval`.                     |
| Q15   | Award card descriptions                            | Stored in `lib/i18n/messages/{vi,en}.json` under `awards.<id>.description` keys; `lib/content/awards.ts` references them via `descriptionKey` | Low — replace lookups with API/CMS fetch.            |
| Q16   | Footer copyright year                              | Hardcoded `2025` (gala year, matches Figma) — fixes both Login and Homepage atomically via shared `<SiteFooter>` | Trivial — change one constant.                                                                          |
| Q17   | Profile route name                                 | `/profile`                                                                                                | Trivial — change `ROUTES.profile`.                                                                          |
| Q18   | Downstream route names                             | `/awards-information`, `/sun-kudos`                                                                       | Trivial — change `ROUTES.awardsInformation` / `ROUTES.sunKudos`. All call sites consume the constant.       |
| Q19   | Mobile primary-nav strategy (NEW)                  | Hamburger collapse below `md` (768px) breakpoint. Tap-to-open sheet panel with the 3 nav links.            | Low — adds a `<MobileNavToggle>` Client Component inside `<SiteHeader>`. Existing `<NavLink>` reused inside the sheet. |
| Q20   | Notification pagination model (NEW)                | Cursor-based on `(created_at DESC, id DESC)` tuple, default `limit=20`. Cursor encoded as `${created_at}_${id}` URL-safe string. | Low — change `lib/notifications/repository.ts` signature.                                |

---

## Notes

- This plan is the project's **second feature plan** and is significantly leaner than Login because the foundation (test stack, Supabase, i18n, fonts, tokens, middleware, LanguageSwitcher) already exists. The biggest single piece of work that's NOT pure-Homepage is the LanguageSwitcher promotion (Phase 1 step 3); folding that into this feature keeps the scope tight and prevents a follow-up "extract" PR.
- The plan deliberately does **not** specify visual CSS values (colours, paddings, fonts). Those are sourced from Figma at implementation time via `query_section`/`get_node` against the Node IDs in `spec.md`, and committed as Tailwind tokens in `app/globals.css` (extending the existing SAA palette).
- The Homepage **resolves the Login feature's Q1** (post-login destination = `/`) by being the destination. Phase 1 step 1 (extending the middleware allow-list) is the structural change Login deferred.
- The footer copyright year discrepancy (`{currentYear}` in Login, `2025` in Homepage spec) is fixed atomically by the `<SiteFooter>` promotion — Login starts displaying `2025` again as part of this feature.
- The `notifications` table and `profiles.role` column are owned by `momorph.database`. The Homepage tolerates their absence (graceful fallbacks) so this feature can ship in stages.
- Defaults for Q1, Q2, Q3, Q15, Q18 are the highest-leverage to lock in early — they shape the data flow. The other Qs are config-driven and can flip late without restructuring.
