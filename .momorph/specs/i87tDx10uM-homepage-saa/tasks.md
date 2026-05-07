# Tasks: Homepage SAA

**Frame**: `i87tDx10uM-homepage-saa`
**Prerequisites**: [`plan.md`](plan.md) ✓, [`spec.md`](spec.md) ✓, [`design-style.md`](design-style.md) ✓, [`research.md`](research.md) ✓
**Created**: 2026-05-07
**Branch**: `feat/homepage`

---

## Task Format

```
- [ ] T### [P?] [Story?] Description | file/path.ts
```

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this belongs to (US1, US2, US3, US4, US5, US6, US7)
- **|**: Primary file path affected by this task

> **TDD**: Per constitution §III, every Phase 3+ implementation task is preceded by a failing-test task with the same `[StoryX]` label. Tests MUST fail before the implementation task lands a passing diff.

---

## Phase 1: Setup (Asset Preparation)

**Purpose**: Download and organize Figma media so all subsequent UI tasks can render real visuals.

- [ ] T001 Create `feat/homepage` branch from `main`; verify clean working tree; pull latest dependencies (`npm ci`)
- [ ] T002 Create asset directory structure | `public/assets/homepage/{logos,icons,images,awards}/` (mkdir -p)
- [ ] T003 [P] Download keyvisual hero image via `get_media_files` for node `2167:9028` (`MM_MEDIA_Keyvisual BG`) | `public/assets/homepage/images/keyvisual-homepage.png`
- [ ] T004 [P] Download Sun* Kudos promo background via `get_media_files` for node `I3390:10349;313:8416` | `public/assets/homepage/images/kudos-bg.png`
- [ ] T005 [P] Download Sun* Kudos logo+wordmark group via `get_media_files` for node `I3390:10349;329:2948` | `public/assets/homepage/logos/kudos-logo-wordmark.png`
- [ ] T006 [P] Download bell icon via `get_media_files` for node `I2167:9091;186:2101;186:2020;186:1420` | `public/assets/homepage/icons/bell.svg`
- [ ] T007 [P] Download user-profile icon via `get_media_files` for node `I2167:9091;186:1597;186:1420` | `public/assets/homepage/icons/user-profile.svg`
- [ ] T008 [P] Download arrow-up-right icon via `get_media_files` for node `I2167:9063;186:1766` (one extraction; reused by 9 button instances) | `public/assets/homepage/icons/arrow-up-right.svg`
- [ ] T009 [P] Download pen icon via `get_media_files` for node `I5022:15169;214:3839;186:1763` | `public/assets/homepage/icons/pen.svg`
- [ ] T010 [P] Download kudos-glyph icon via `get_media_files` for node `I5022:15169;214:3839;186:1766;214:3762` | `public/assets/homepage/icons/kudos-glyph.svg`
- [ ] T011 [P] Download 6 award thumbnails via `get_media_files` for nodes `I2167:9075;214:1019;81:2442`, `I2167:9076;…`, `I2167:9077;…`, `I2167:9079;…`, `I2167:9080;…`, `I2167:9081;…` | `public/assets/homepage/awards/{top-talent,top-project,top-project-leader,best-manager,signature-creator-2025,mvp}-thumb.png`
- [ ] T012 [P] Download 6 award name overlays via `get_media_files` for nodes `I2167:9075;214:1019;214:666;10:951` (and 5 sibling nodes per design-style.md) | `public/assets/homepage/awards/{slug}-name.png`
- [ ] T013 [P] Symlink or copy reusable Login assets (`saa-logo.png`, `root-further.png`, `flag-vn.svg`, `chevron-down.svg`) into `public/assets/homepage/logos/`, `public/assets/homepage/images/`, `public/assets/homepage/icons/` so the Homepage imports its own ownership paths | `public/assets/homepage/{logos,images,icons}/`
- [ ] T014 [P] Create `assets-map.md` listing every Figma Node ID → public path mapping for QA reference | `.momorph/specs/i87tDx10uM-homepage-saa/assets-map.md`

**Checkpoint**: `public/assets/homepage/` contains all 35 media items. Setup complete.

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: Shared infrastructure and promoted components that every user story depends on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Routing & middleware

- [ ] T015 Add `'/'` to `PUBLIC_PATHS` in middleware so unauthenticated visitors aren't redirected to `/login` (FR-001) | `middleware.ts`
- [ ] T016 Update existing middleware test to assert `/` does not redirect unauthenticated traffic | `middleware.test.ts`
- [ ] T017 Create centralised `ROUTES` constant covering `home`, `login`, `awardsInformation`, `sunKudos`, `profile`, `adminDashboard` per plan defaults Q17/Q18 | `lib/routes.ts`

### Design tokens (additive to Login's globals.css)

- [ ] T018 Append Homepage-specific tokens (`--color-bell-badge`, `--color-kudos-bg`, `--color-kudos-wordmark`, `--gradient-cover-homepage`, `--shadow-card-glow`) to `app/globals.css` per `design-style.md` § "globals.css extension" | `app/globals.css`

### Promote LanguageSwitcher (shared with Login)

- [ ] T019 [P] `git mv` LanguageSwitcher component from Login co-location to shared layout | `components/layout/language-switcher.tsx` (from `app/(auth)/login/language-switcher.tsx`)
- [ ] T020 [P] `git mv` LanguageSwitcher test alongside the moved component | `components/layout/language-switcher.test.tsx`
- [ ] T021 Update Login imports of `<LanguageSwitcher>` to point at the new shared path | `app/(auth)/login/login-header.tsx`, `app/(auth)/login/page.tsx`
- [ ] T022 Re-run the LanguageSwitcher tests + the 10 Login tests that depend on the switcher; confirm all green | (test runner)

### Shared layout primitives

- [ ] T023 [P] Create `<NavLink>` Client Component — wraps `<Link>` with `usePathname()` active-state logic (path-prefix match per spec FR-008/active-state rule), applies `aria-current="page"` + visual highlight, intercepts same-route clicks with `e.preventDefault()` + `window.scrollTo({ top: 0, behavior: 'smooth' })` | `components/layout/nav-link.tsx`
- [ ] T024 [P] Create `<NavLink>` test — active vs inactive state, same-route click prevents default + scrolls to top, hash + query string ignored in match | `components/layout/nav-link.test.tsx`
- [ ] T025 [P] Create `lib/navigation/active-link.ts` — pure `isActive(currentPath, navHref)` helper; unit-testable without DOM | `lib/navigation/active-link.ts`
- [ ] T026 [P] Create `active-link.ts` test — covers `/`, `/awards-information`, `/awards-information#slug`, `/awards-information/details`, `/sun-kudos`, `/sun-kudos/foo` | `lib/navigation/active-link.test.ts`
- [ ] T027 [P] Create `<SiteFooter>` Server Component — accepts `nav?: NavItem[]` prop (Login passes undefined → centred copyright; Homepage passes 4 nav items); hardcodes copyright year `'2025'` per Q16 | `components/layout/site-footer.tsx`
- [ ] T028 [P] Create `<SiteFooter>` test — renders centred copyright when `nav` is undefined; renders 4 nav items + copyright when `nav` is provided; hardcoded `2025` year | `components/layout/site-footer.test.tsx`
- [ ] T029 Replace `app/(auth)/login/login-footer.tsx` with a thin wrapper that renders `<SiteFooter />` (no `nav` prop) | `app/(auth)/login/login-footer.tsx`
- [ ] T030 Update Login footer test to import the new path; remove the orphan year-formatting test (year is now hardcoded) | `app/(auth)/login/login-footer.test.tsx`

### Auth helpers

- [ ] T031 [P] Create `signOutAction` Server Action — calls `supabase.auth.signOut()`, `revalidatePath('/')`, then `redirect('/login')` per Q9 | `lib/auth/actions.ts`
- [ ] T032 [P] Create `signOutAction` test — mocks Supabase; asserts signOut called and redirect to `/login` | `lib/auth/actions.test.ts`
- [ ] T033 [P] Create `getProfileRole(userId)` server-side helper — queries `profiles` table for `role`; returns `'regular'` on missing row / error / missing column (graceful fallback while `momorph.database` is in-flight) | `lib/auth/profile.ts`
- [ ] T034 [P] Create `getProfileRole` test — happy path (admin returns `'admin'`), missing row returns `'regular'`, query error returns `'regular'` | `lib/auth/profile.test.ts`

### Content modules

- [ ] T035 [P] Create `lib/content/awards.ts` — static array of 6 categories with `id`, `slug`, `nameKey`, `descriptionKey`, `thumbnailSrc`, `nameOverlaySrc` per spec table | `lib/content/awards.ts`
- [ ] T036 [P] Create `awards.ts` test — verifies all 6 entries match the spec slugs (Q6 default), keys exist, asset paths point under `public/assets/homepage/awards/` | `lib/content/awards.test.ts`
- [ ] T037 [P] Create `lib/content/event.ts` — read `NEXT_PUBLIC_EVENT_STARTS_AT` env, Zod-validate as ISO-8601, expose `getEventConfig()` returning `{ startsAt: Date | null, venueKey: 'event.venue', liveStreamKey: 'event.liveStreamNote' }`; returns `null` startsAt on missing/invalid env (FR-004) | `lib/content/event.ts`
- [ ] T038 [P] Create `event.ts` test — valid ISO-8601 with timezone returns Date, missing env returns `null`, malformed string returns `null`, far-future date works, past date works | `lib/content/event.test.ts`

### Notifications repository (graceful when DB is missing)

- [ ] T039 [P] Create `lib/notifications/repository.ts` — `getUnreadCount(userId)` and `listNotifications(userId, { cursor?, limit = 20 })` with cursor encoded as `${created_at}_${id}` per Q20; both tolerate missing tables (return 0 / empty array on PG error) | `lib/notifications/repository.ts`
- [ ] T040 [P] Create `repository.ts` test — happy paths, cursor encoding/decoding, missing table returns safe defaults | `lib/notifications/repository.test.ts`

### i18n bundles

- [ ] T041 Append `homepage`, `awards`, `kudos`, `header`, `footer.nav.*`, `floatingWidget`, `event`, `countdown`, `notifications` namespaces to vi.json with the exact strings from plan.md § "Source Code (i18n bundle additions)"; copy Vietnamese strings verbatim from spec | `lib/i18n/messages/vi.json`
- [ ] T042 Append matching English equivalents under the same key paths | `lib/i18n/messages/en.json`
- [ ] T043 Add `.env.example` entry: `NEXT_PUBLIC_EVENT_STARTS_AT=2025-12-26T18:30:00+07:00` (matches Figma `26/12/2025`); document in README's "Environment variables" section | `.env.example`

### Icon component (frontend guideline)

- [ ] T044 [P] Create `<Icon>` wrapper component — `<Icon name="bell|user-profile|arrow-up-right|pen|kudos-glyph|chevron-down|flag-vn" size={24} />` resolves to `<Image>` from `public/assets/homepage/icons/` per design-style.md icon registry | `components/ui/icon.tsx`
- [ ] T045 [P] Create `<Icon>` test — renders correct img alt, applies size, falls back gracefully on unknown name | `components/ui/icon.test.tsx`

**Checkpoint**: Foundation ready. Routes, tokens, navigation, footer, auth helpers, content modules, i18n, and icon primitive are all in place. User story implementation can now begin.

---

## Phase 3: User Story 1 - View the Homepage and the gala countdown (Priority: P1) 🎯 MVP

**Goal**: Public visitors and authenticated users land on `/` and see the hero with `ROOT FURTHER` artwork, `Coming soon` subtitle, 3 countdown tiles (DAYS / HOURS / MINUTES), event info (date / venue / livestream note), and the two primary CTAs.

**Independent Test**: Visit `/` (signed-out and signed-in). Verify hero renders, countdown ticks once after 60s, single-digit values are zero-padded, past event time shows `00 00 00` with hidden subtitle, invalid datetime shows fallback, and the awards-grid 3-col layout renders below.

### Tests (US1) — written first (must FAIL)

- [ ] T046 [P] [US1] Write `<Countdown>` test — initial render with future target shows correct days/hours/minutes (zero-padded); after `vi.advanceTimersByTime(60_000)` minutes tile decrements; with target in the past, all tiles render `00 00 00` and `Coming soon` subtitle is hidden; with target=null, fallback `--` placeholder renders; cleanup on unmount | `app/_components/countdown.test.tsx`
- [ ] T047 [P] [US1] Write `<Hero>` test — renders Root Further logo `<Image>`, mounts `<Countdown>` inside `<Suspense>`, renders event info text (time/venue/livestream copy from i18n), renders both `ABOUT AWARDS` and `ABOUT KUDOS` CTA `<Link>`s with correct hrefs from `ROUTES` | `app/_components/hero.test.tsx`
- [ ] T048 [P] [US1] Write `app/page.test.tsx` for unauthenticated path — renders `<SiteHeader>` (without bell/account), `<Hero>`, `<RootFurther>` (placeholder until US2), `<SiteFooter>`; no redirect | `app/page.test.tsx`

### Implementation (US1)

- [ ] T049 [US1] Implement `<Countdown>` Client Component — `useState({ now, targetMs })`, `useEffect` setInterval 60_000ms ticking minute granularity (Q14 default: 60s-from-mount), zero-padded 2-digit display, hides `Coming soon` when targetMs <= now, renders `--` placeholders when target=null, respects `prefers-reduced-motion: reduce` (no anim, just text update) | `app/_components/countdown.tsx`
- [ ] T050 [US1] Implement `<Hero>` Server Component — composes Root Further `<Image>` + `<Countdown target={getEventConfig().startsAt} />` + event info block (time/venue/livestream pulled via `useTranslations`) + CTA pair (B3.1 primary + B3.2 secondary) using design tokens from design-style.md | `app/_components/hero.tsx`
- [ ] T051 [US1] Implement `app/page.tsx` Server Component — replaces Create-Next-App boilerplate; calls `getUser()` server-side, computes `isAdmin` and `unreadCount` (zero for unauthenticated), passes them to `<SiteHeader>`; renders `<Hero>`, placeholder for B4/C2/D1 (filled in US2/US6), and `<SiteFooter />` with the 4-item nav | `app/page.tsx`
- [ ] T052 [US1] Apply background layers: keyvisual `<Image fill priority>` + cover gradient div using `--gradient-cover-homepage` per design-style.md "Stacking / Background Layers"; both behind main content (z-index −10 / 0) | `app/page.tsx`
- [ ] T053 [US1] Run all US1 tests; iterate until green; manual smoke test in dev (`npm run dev`) — visit `/` signed-out and signed-in, confirm countdown ticks after 1 minute | (test runner + manual)

**Checkpoint**: US1 complete. Hero + countdown + event info + CTAs render correctly for both auth modes.

---

## Phase 4: User Story 2 - Browse awards from the homepage grid (Priority: P1)

**Goal**: User clicks any of the 6 award cards (image, title, or `Chi tiết` link) and lands on `/awards-information#<slug>`. Hero `ABOUT AWARDS` CTA navigates without anchor. Awards section header (caption + title + description) renders above the grid.

**Independent Test**: From `/`, click each of the 6 cards via image, title, and link separately — verify all three click targets resolve to the same `/awards-information#<slug>`. Click `ABOUT AWARDS` CTA → lands at `/awards-information` top. On a card with missing slug (forced via test fixture), navigation falls back to `/awards-information` (no anchor).

### Tests (US2) — written first

- [ ] T054 [P] [US2] Write `<RootFurther>` test — renders 3 paragraph blocks from `t('homepage.rootFurther.paragraph1|quote|paragraph2')`; quote uses `<em>` and is centered; paragraphs are justified | `app/_components/root-further.test.tsx`
- [ ] T055 [P] [US2] Write `<AwardCard>` test — renders title, description (line-clamp-2), and `Chi tiết` link; all three click targets resolve to `${ROUTES.awardsInformation}#${slug}`; missing slug falls through to `${ROUTES.awardsInformation}` (no anchor); applies `mix-blend-mode:screen` + `--shadow-card-glow` style on picture | `app/_components/award-card.test.tsx`
- [ ] T056 [P] [US2] Write `<AwardsGrid>` test — renders all 6 cards in DOM order matching `lib/content/awards.ts`; uses CSS Grid `grid-cols-3` at desktop and `grid-cols-2` at tablet width per FR-017; data-fail simulation renders empty fallback message | `app/_components/awards-grid.test.tsx`
- [ ] T057 [P] [US2] Write awards section header test — caption "Sun* annual awards 2025" + divider + title "Hệ thống giải thưởng" (gold, 57/64 700) + optional description (per design-style.md note) | `app/_components/awards-header.test.tsx`

### Implementation (US2)

- [ ] T058 [US2] Implement `<RootFurther>` Server Component — renders B4 content card (1152 wide, padding 120 104, rounded-lg, gap-8) with paragraph 1, italic quote (English + Vietnamese parenthetical), paragraph 2 — all wired to i18n keys per plan.md | `app/_components/root-further.tsx`
- [ ] T059 [US2] Implement `<AwardCard>` Server Component — 336 wide, gap-6 col, picture 336×336 with rounded-3xl + 1px gold border + mix-blend-screen + `--shadow-card-glow` shadow + Image overlay name; below: title (24/32 weight 400 gold), description (16/24 weight 400 ls 0.5 white, line-clamp-2), Chi tiết link (16/24 500 ls 0.15 white + arrow icon) | `app/_components/award-card.tsx`
- [ ] T060 [US2] Implement `<AwardsGrid>` Server Component — `grid grid-cols-3 gap-x-20 gap-y-20` desktop / `grid-cols-2 gap-12` tablet / `grid-cols-1 gap-8` mobile; iterates `lib/content/awards.ts` and renders `<AwardCard>` for each | `app/_components/awards-grid.tsx`
- [ ] T061 [US2] Implement `<AwardsHeader>` Server Component (C1) — caption row + divider rectangle + title row at 57px font-size with -0.25 tracking gold; optional description per design-style.md Note in C1 section | `app/_components/awards-header.tsx`
- [ ] T062 [US2] Mount `<RootFurther>`, `<AwardsHeader>`, `<AwardsGrid>` inside `app/page.tsx` between `<Hero>` and the (US6) Kudos slot per the plan's vertical-slice structure | `app/page.tsx`
- [ ] T063 [US2] Run US2 tests; iterate until green; manual: click each of the 6 cards (image, title, link); verify hash navigation; click hero CTA → lands at `/awards-information` (top) | (test runner + manual)

**Checkpoint**: US2 complete. Awards grid links navigate to correct hash anchors; cards visually match Figma.

---

## Phase 5: User Story 3 - Switch interface language (Priority: P2)

**Goal**: User clicks the language selector in the header (default `VN`) and switches to `EN` or back. All localised strings re-render. Choice persists across reload.

**Independent Test**: On `/`, click language switcher → click `EN`. Verify all hero copy, event info labels, Root Further intro, awards titles/descriptions, Kudos block, and footer flip to English. Reload — choice persists. Click outside an open menu — closes without changing locale.

### Tests (US3) — written first

- [ ] T064 [P] [US3] Write `<SiteHeader>` test — renders logo + 3 NavLinks + LanguageSwitcher; for unauthenticated user `user={null}` asserts bell + account icons NOT in DOM; asserts header className contains `relative z-30` (regression guard mirroring Login's pattern) | `components/layout/site-header.test.tsx`
- [ ] T065 [P] [US3] Write mobile-nav test — at narrow viewports (`< 768px`), primary nav links collapse into hamburger toggle; tap-to-open sheet panel renders the same NavLinks per Q19 default | `components/layout/mobile-nav-toggle.test.tsx`
- [ ] T066 [P] [US3] Write page-level locale-switch integration test — render page, simulate cookie write `saa_locale=en`, assert hero copy flipped to English; assert localised strings appear under the new locale's namespace | `app/page.locale-switch.test.tsx`

### Implementation (US3)

- [ ] T067 [US3] Implement `<MobileNavToggle>` Client Component — visible at `< md` breakpoint; `useState({ isOpen })`; renders hamburger icon button; opens sheet panel containing the 3 NavLinks; closes on outside-click / Esc / link-click | `components/layout/mobile-nav-toggle.tsx`
- [ ] T068 [US3] Implement `<SiteHeader>` Server Component — receives `user`, `isAdmin`, `unreadCount` props; renders 1512×80 absolute-positioned overlay with `z-30`, padding 12 144, bg `--color-header-bg`; left cluster (logo + 3 NavLinks); right cluster (bell + LanguageSwitcher + account icon) gated by `user != null`; mounts `<MobileNavToggle>` on small viewports | `components/layout/site-header.tsx`
- [ ] T069 [US3] Mount `<SiteHeader>` and `<SiteFooter>` (with 4-item nav prop) at the top/bottom of `app/page.tsx`; remove the placeholder header that Phase 3 may have inlined | `app/page.tsx`
- [ ] T070 [US3] Run US3 tests; iterate until green; manual: switch VI → EN, reload, verify persistence; outside-click closes menu | (test runner + manual)

**Checkpoint**: US3 complete. Header + footer mounted on Homepage; language switcher works, locale persists.

---

## Phase 6: User Story 4 - Open the notifications panel (Priority: P2, auth-only)

**Goal**: Authenticated user with unread notifications sees a red badge on the bell. Clicking the bell opens a panel listing the user's notifications. Unauthenticated users don't see the bell.

**Independent Test**: Sign in as a user with ≥1 unread notification; visit `/`; verify bell shows badge dot at `--color-bell-badge`. Click → panel opens with list. Sign in as a user with zero unread; bell visible without badge. Sign out; bell not in DOM.

### Tests (US4) — written first

- [ ] T071 [P] [US4] Write `app/api/notifications/route.test.ts` — GET returns 200 + `{ items, nextCursor }` for authenticated user; respects RLS scoping to `userId`; cursor pagination roundtrip; 401 for unauthenticated | `app/api/notifications/route.test.ts`
- [ ] T072 [P] [US4] Write `app/api/notifications/unread-count/route.test.ts` — GET returns 200 + `{ unreadCount: number }` for authenticated user; 401 for unauthenticated; 0 when table missing | `app/api/notifications/unread-count/route.test.ts`
- [ ] T073 [P] [US4] Write `<NotificationBell>` test — given `unreadCount={3}` initial prop, renders badge dot at `--color-bell-badge`; given `unreadCount={0}`, no badge; click button → panel opens; aria-label includes localised count text (e.g., `Thông báo (3 chưa đọc)`); badge has `aria-hidden="true"` | `components/layout/notification-bell.test.tsx`
- [ ] T074 [P] [US4] Write `<NotificationPanel>` test — fetch-on-open populates list; fetch failure shows retry message; empty state shows `notifications.empty` localised copy; panel closes on outside-click / Esc / re-click on bell | `components/layout/notification-panel.test.tsx`

### Implementation (US4)

- [ ] T075 [US4] Implement `app/api/notifications/route.ts` — GET handler; reads `cursor` + `limit` query params; calls `lib/notifications/repository.ts#listNotifications`; returns `{ items, nextCursor }`; 401 if no user; tolerates missing table | `app/api/notifications/route.ts`
- [ ] T076 [US4] Implement `app/api/notifications/unread-count/route.ts` — GET handler; calls `getUnreadCount(userId)`; returns `{ unreadCount }`; 401 if no user | `app/api/notifications/unread-count/route.ts`
- [ ] T077 [US4] Implement `<NotificationBell>` Client Component — 40×40 button, transparent bg, padding 10, rounded; renders bell icon (24×24); 8×8 badge dot at `--color-bell-badge` overlapping top-right when `unreadCount > 0`; click toggles `<NotificationPanel>`; localised aria-label includes count per spec a11y note | `components/layout/notification-bell.tsx`
- [ ] T078 [US4] Implement `<NotificationPanel>` Client Component — popover anchored to bell; on first open fetches `/api/notifications`; renders list of items; pagination via `Load more` button using `nextCursor`; loading / error / empty states; outside-click + Esc + re-click closes; focus returns to bell on close | `components/layout/notification-panel.tsx`
- [ ] T079 [US4] Update `<SiteHeader>` to mount `<NotificationBell unreadCount={unreadCount}>` only when `user != null` per FR-010; update `app/page.tsx` to call `getUnreadCount(user.id)` server-side and pass through (avoids hydration flicker) | `components/layout/site-header.tsx`, `app/page.tsx`
- [ ] T080 [US4] Run US4 tests; iterate until green; manual: sign in with seeded notifications, verify badge + panel | (test runner + manual)

**Checkpoint**: US4 complete. Bell + badge + panel visible to authenticated users only.

---

## Phase 7: User Story 5 - Open the account menu (Priority: P2, auth-only)

**Goal**: Authenticated user clicks the avatar/account icon → menu opens with `Profile` + `Sign out` (regular role) OR `Profile` + `Sign out` + `Admin Dashboard` (admin role). Unauthenticated users don't see the icon. Sign out clears session and redirects to `/login`.

**Independent Test**: Sign in as regular user → click account → see Profile + Sign out (no Admin). Sign in as admin → see all three. Press Esc → menu closes, focus returns to icon. Click Sign out → session cleared, lands at `/login`.

### Tests (US5) — written first

- [ ] T081 [P] [US5] Write `<AccountMenu>` test — opens on click/Enter/Space; closes on outside-click/Esc/re-click; renders `Profile` + `Sign out` for regular role; renders `Profile` + `Sign out` + `Admin Dashboard` for admin; clicking Sign out invokes `signOutAction`; focus returns to trigger on close | `components/layout/account-menu.test.tsx`
- [ ] T082 [P] [US5] Write account-menu integration test — full Server-Component flow: render page with admin user; click Sign out; assert `signOut()` called and redirected to `/login` | `components/layout/account-menu.integration.test.tsx`

### Implementation (US5)

- [ ] T083 [US5] Implement `<AccountMenu>` Client Component — 40×40 trigger button (border `--color-border` 1px, rounded, padding 10, transparent bg, user-profile icon 24×24); `useState({ isOpen })`; popover with menu items; admin role conditionally renders `Admin Dashboard` link; Sign out item triggers `signOutAction` Server Action; outside-click + Esc + re-click closes; focus returns to trigger | `components/layout/account-menu.tsx`
- [ ] T084 [US5] Update `<SiteHeader>` to mount `<AccountMenu role={isAdmin ? 'admin' : 'regular'}>` only when `user != null` per FR-010 | `components/layout/site-header.tsx`
- [ ] T085 [US5] Update `app/page.tsx` to call `getProfileRole(user.id)` server-side and pass `isAdmin` through to header | `app/page.tsx`
- [ ] T086 [P] [US5] Add stub destination `app/profile/page.tsx` — Server Component "Coming soon" placeholder; protected by middleware (authenticated route) | `app/profile/page.tsx`
- [ ] T087 [P] [US5] Add stub destination `app/admin/page.tsx` — Server Component "Coming soon" placeholder; checks `getProfileRole(user.id) === 'admin'` and redirects to `/` if not | `app/admin/page.tsx`
- [ ] T088 [US5] Run US5 tests; iterate until green; manual: sign in regular vs admin; click sign out and verify redirect | (test runner + manual)

**Checkpoint**: US5 complete. Account menu role-gated; Sign out works.

---

## Phase 8: User Story 6 - Open the Sun* Kudos promo (Priority: P2)

**Goal**: User clicks the `Chi tiết` button inside the Kudos promo block (or `ABOUT KUDOS` hero CTA, or header `Sun* Kudos` link, or footer `Sun* Kudos` link) → lands at `/sun-kudos`.

**Independent Test**: From `/`, click each of the 4 entry points individually — all four resolve to `ROUTES.sunKudos`.

### Tests (US6) — written first

- [ ] T089 [P] [US6] Write `<KudosPromo>` test — renders eyebrow `Phong trào ghi nhận`, title `Sun* Kudos` (gold 57/64 700), description (i18n), `Chi tiết` button → `ROUTES.sunKudos`; KUDOS wordmark renders as `<Image>` (per design-style.md Note 2 default — image, not webfont) | `app/_components/kudos-promo.test.tsx`

### Implementation (US6)

- [ ] T090 [US6] Implement `<KudosPromo>` Server Component — 1224 wide outer; inner 1120×500 with `bg-[var(--color-kudos-bg)]` + background image overlay + rounded-2xl; D2 content block (left, gap-8 col): eyebrow + title gold + description + Chi tiết button (126×56 gold pill, rounded-sm); KUDOS wordmark group (top-right) rendered as `<Image src="/assets/homepage/logos/kudos-logo-wordmark.png">` | `app/_components/kudos-promo.tsx`
- [ ] T091 [US6] Mount `<KudosPromo>` inside `app/page.tsx` after `<AwardsGrid>` per the plan's section order | `app/page.tsx`
- [ ] T092 [US6] Run US6 tests; iterate until green; manual: click each of the 4 Kudos entry points; verify all land at `/sun-kudos` | (test runner + manual)

**Checkpoint**: US6 complete. Kudos promo block + 4 entry points all link to Sun* Kudos page.

---

## Phase 9: User Story 7 - Floating widget quick actions (Priority: P3)

**Goal**: Floating pill button anchored bottom-right of viewport. Click opens a placeholder menu (action set deferred per Q4 — TBD).

**Independent Test**: From `/`, click the floating widget. Verify some panel/menu opens. Click outside; menu closes.

### Tests (US7) — written first

- [ ] T093 [P] [US7] Write `<FloatingWidget>` test — opens placeholder menu on click; closes on outside-click + Esc; verifies `position: fixed` (or Tailwind class containing `fixed`); hidden or shrunk on `< 360px` per Q13 default; renders pen + `/` + kudos-glyph contents per design-style.md | `components/layout/floating-widget.test.tsx`

### Implementation (US7)

- [ ] T094 [US7] Implement `<FloatingWidget>` Client Component — `fixed bottom-6 right-6 z-30 inline-flex items-center gap-2 py-4 px-4 rounded-full bg-[var(--color-primary)]` + inline `boxShadow: var(--shadow-card-glow)`; 106×64 pill; pen 24×24 icon + `/` glyph (Montserrat 24/32 700 dark) + kudos-glyph 24×24; opens placeholder action menu on click; outside-click + Esc closes | `components/layout/floating-widget.tsx`
- [ ] T095 [US7] Mount `<FloatingWidget>` in `app/page.tsx` after `<SiteFooter>` (so it overlays the page) | `app/page.tsx`
- [ ] T096 [US7] Run US7 tests; iterate until green; manual: click widget; verify placeholder menu | (test runner + manual)

**Checkpoint**: US7 complete. Floating widget visible; opens a menu.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: End-to-end verification, accessibility, performance, and pre-merge cleanup.

### E2E coverage

- [ ] T097 [P] Add E2E test `tests/e2e/homepage.spec.ts` — public render (no auth redirect); authenticated render (bell + account visible); award-card slug navigation lands at `/awards-information#<slug>`; language switch persists across reload; sign-out clears session | `tests/e2e/homepage.spec.ts`
- [ ] T098 [P] Run axe-playwright a11y assertions across both `vi` and `en` locales on the homepage E2E spec; fix any violations | `tests/e2e/homepage.spec.ts`

### Performance

- [ ] T099 [P] Run Lighthouse / Web Vitals against a built (`npm run build && npm start`) Homepage; verify FCP < 1.5s (SC-001); identify and fix biggest blockers (probably image sizing, font subsetting) | (Lighthouse output)
- [ ] T100 [P] Audit `<Image>` usage on the page — confirm `priority` is set on above-the-fold images (logo, keyvisual, root-further); confirm `width`/`height` set or `fill` with relative parent | grep through `app/`, `components/layout/`

### Responsive QA

- [ ] T101 Manual visual sweep at 360 px (mobile S), 768 px (tablet), 1024 px (small desktop), 1440 px, 1512 px (design ref) — verify awards grid 1/2/3 col transitions, header collapse, footer wrap, floating widget visibility | (browser devtools)

### Security

- [ ] T102 Run `npm audit`; address any high/critical CVEs; defer mediums to backlog | (npm output)
- [ ] T103 Verify Notification Route Handlers do not leak service-role key from client; confirm RLS test data shows scoping works end-to-end | (manual review)

### Code review prep

- [ ] T104 [P] Update README's "Routes" section to mention the Homepage at `/` and the new endpoints (`/api/notifications`, `/api/notifications/unread-count`) | `README.md`
- [ ] T105 [P] Verify no orphaned imports or dead code (especially around the deleted `app/(auth)/login/language-switcher.tsx`); run `npm run lint` | (linter output)
- [ ] T106 Run full test suite (`npm test`); confirm all green; update CI snapshot baselines if any visual regression suite is in place | (test runner)
- [ ] T107 Review the open-questions list in plan.md; confirm Q1, Q2, Q3, Q15, Q18 have been resolved by product OR documented as accepted defaults; update plan.md status if needed | `.momorph/specs/i87tDx10uM-homepage-saa/plan.md`
- [ ] T108 Open PR `feat/homepage` → `main` with summary linking back to `spec.md`, `design-style.md`, `plan.md`, and the test plan; request review from frontend lead and design QA | (gh CLI)

**Checkpoint**: All user stories complete and validated. Homepage ready for merge.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; can start immediately. T003–T013 are all `[P]` (different asset files).
- **Phase 2 (Foundational)**: Depends on Phase 1. **BLOCKS** all user stories.
  - Within Phase 2: routing/middleware (T015–T017) and globals.css (T018) must land before LanguageSwitcher promotion (T019–T022). NavLink (T023–T024), SiteFooter (T027–T030), auth helpers (T031–T034), content modules (T035–T038), repository (T039–T040), i18n (T041–T043), and Icon (T044–T045) are all parallel-able once the basics are in.
- **Phase 3 (US1, P1)**: Depends on Phase 2 completion. **MVP candidate** — can ship after Phase 3 if a hard deadline forces it.
- **Phase 4 (US2, P1)**: Depends on Phase 2 + 3 (uses `app/page.tsx` from US1). Required for full P1.
- **Phase 5 (US3, P2)**: Depends on Phase 2 (NavLink + LanguageSwitcher + SiteHeader skeleton). Independent of US1/US2 visually but mounting requires page.tsx from Phase 3.
- **Phase 6 (US4, P2 auth-only)**: Depends on Phase 5 (SiteHeader). Requires Supabase `notifications` table from `momorph.database` for full E2E; tolerates absence per repository fallback.
- **Phase 7 (US5, P2 auth-only)**: Depends on Phase 5 (SiteHeader). Requires `profiles.role` column for full role gating; defaults to `'regular'` until column lands.
- **Phase 8 (US6, P2)**: Depends on Phase 4 (uses page.tsx slot). Independent of auth.
- **Phase 9 (US7, P3)**: Depends on Phase 3 (mounting in page.tsx). No dependency on other US.
- **Phase 10 (Polish)**: Depends on all previous phases.

### Within Each User Story

- Tests (`[Story] Write …`) MUST be written and FAIL before the matching `[Story] Implement …` task.
- Models / library helpers before consumers (so `lib/content/event.ts` lands before `<Countdown>`).
- Server Components before Client islands (so `app/page.tsx` skeleton lands before mounting client islands).
- One `[Story]` checkpoint complete before moving to the next priority.

### Parallel Opportunities

- All Phase 1 asset downloads (T003–T013) run concurrently; one job per asset.
- Phase 2 has many `[P]` tasks: SiteFooter creation + NavLink creation + auth helpers + content modules + repository + Icon all touch different files and can run in parallel after the routes/tokens land.
- Within each user story, the `Tests (USX)` block is fully `[P]`-able (different test files).
- US3, US4, US5, US6, US7 phases can be pipelined: once US3 lands `<SiteHeader>`, US4 + US5 can be developed in parallel by different teammates (different files: bell vs account menu).
- E2E + Lighthouse + npm audit + README update in Phase 10 are all `[P]`.

---

## Implementation Strategy

### MVP First (Recommended for tight deadline)

1. Complete Phase 1 + Phase 2.
2. Complete Phase 3 (US1: hero + countdown).
3. Complete Phase 4 (US2: awards grid).
4. **STOP and VALIDATE**: Public visitors can see the SAA hero + countdown + awards grid. This alone is shippable as a "coming soon" landing page if needed.
5. Add Phase 5 (US3: language) — small lift, big polish.
6. Add Phase 8 (US6: Kudos cross-promo) — independent of auth.
7. Add Phase 6 + Phase 7 (US4 + US5: bell + account, auth-only) once `momorph.database` lands `profiles.role` and `notifications`.
8. Add Phase 9 (US7: floating widget).
9. Phase 10 polish.

### Incremental Delivery

1. Setup + Foundation (Phase 1 + 2).
2. US1 → test → deploy behind feature flag.
3. US2 → test → deploy.
4. US3 → test → deploy.
5. US6 → test → deploy.
6. US4 + US5 (paired, auth-only) → test → deploy after DB migrations land.
7. US7 → test → deploy.
8. Polish → final release.

---

## Notes

- **Tests are mandatory** per constitution §III. Every implementation task is preceded by a test task; the test must FAIL before the implementation lands a green diff.
- **Commit cadence**: one conventional commit per phase or per user story. Use `momorph.commit` to draft messages.
- **Update memory**: if implementation surprises you (e.g., the SVN-Gotham font ships natively after all, or `mix-blend-mode: screen` doesn't render in Safari), record the surprise as a feedback memory so the next screen benefits.
- **Update spec.md / plan.md if requirements change** during implementation; keep them as the source of truth, not stale snapshots.
- **Mark tasks complete as you go** by changing `[ ]` → `[x]` and committing.
- **Open Questions still pending product**: Q1, Q2, Q3, Q15, Q18 (per plan.md). Implementation uses defaults; flip when answered (no structural rework needed).
- **Parallel-by-default for [P] tasks**: when a phase has multiple `[P]` tasks, dispatch them as concurrent agent calls or assign to multiple developers. Keep one in_progress at a time per developer to avoid file conflicts.

### Total Task Count

- **Phase 1 (Setup)**: 14 tasks
- **Phase 2 (Foundation)**: 31 tasks
- **Phase 3 (US1)**: 8 tasks (3 tests + 5 impl)
- **Phase 4 (US2)**: 10 tasks (4 tests + 6 impl)
- **Phase 5 (US3)**: 7 tasks (3 tests + 4 impl)
- **Phase 6 (US4)**: 10 tasks (4 tests + 6 impl)
- **Phase 7 (US5)**: 8 tasks (2 tests + 6 impl)
- **Phase 8 (US6)**: 4 tasks (1 test + 3 impl)
- **Phase 9 (US7)**: 4 tasks (1 test + 3 impl)
- **Phase 10 (Polish)**: 12 tasks

**Grand total: 108 tasks** across 10 phases. Independent test criteria are defined per user story; suggested MVP scope is **Phase 3 (US1) only** — a hero with a countdown is the minimum viable Homepage front door.
