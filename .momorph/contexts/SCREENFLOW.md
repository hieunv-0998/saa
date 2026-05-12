# Screen Flow Overview

## Project Info
- **Project Name**: SAA 2025 (Sun* Awards)
- **Figma File Key**: 9ypp4enmFmdK3YAFJLIu6C
- **Figma URL**: https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C
- **Created**: 2026-05-06
- **Last Updated**: 2026-05-12

---

## Discovery Progress

| Metric | Count |
|--------|-------|
| Total Screens | 6 (in scope so far) |
| Discovered | 6 |
| Remaining | TBD (View Kudo, Profile bản thân, Profile người khác, Open secret box chain, Dropdown-profile, Notification panel, Tiêu chuẩn chung, Admin Dashboard, Dropdown Hashtag filter, search dropdown) |
| Completion | In progress |

---

## Screens

| # | Screen Name | Frame ID | Figma Link | Status | Detail File | Predicted APIs | Navigations To |
|---|-------------|----------|------------|--------|-------------|----------------|----------------|
| 1 | Login | GzbNeVGJHz | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=662-14387 | discovered | screen_specs/login.md | `GET /auth/google`, `GET /auth/google/callback`, `GET /users/me` | Homepage SAA (post-login), Google OAuth (external) |
| 2 | Homepage SAA | i87tDx10uM | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2167-9026 | discovered | screen_specs/homepage-saa.md | `GET /users/me`, `GET /event/config`, `GET /awards`, `GET /kudos/promo`, `GET /notifications/unread-count`, `GET /notifications`, `POST /auth/logout` | Awards Information, Sun* Kudos, Notification panel, Dropdown-profile, Tiêu chuẩn chung, Login (on sign-out) |
| 3 | Hệ thống giải (Awards Information) | zFYDgyj_pD | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=313-8436 | implemented | screen_specs/he-thong-giai.md | Static config (`lib/content/awards.ts`); inherited auth + notifications APIs | Self (hash anchors per category), Sun* Kudos, Homepage SAA (header/footer), Tiêu chuẩn chung, Notification panel, Dropdown-profile |
| 4 | Countdown — Prelaunch page | 8PJQswPZmU | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2268-35127 | implemented | [spec](../specs/8PJQswPZmU-countdown-prelaunch/screen.md) | None — reads `NEXT_PUBLIC_EVENT_STARTS_AT` env var via `getEventConfig()` | `/coming-soon` route (shipped 2026-05-11); no in-page navigation; ops flag flip (still TBD) → Login / Homepage SAA |
| 5 | Sun* Kudos - Live board | MaZUn5xHXZ | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2940-13431 | discovered | screen_specs/sun-kudos-live-board.md | `GET /kudos`, `GET /kudos/highlights`, `GET /kudos/spotlight`, `GET /kudos/activity` (or WS/SSE), `GET /kudos/me/stats`, `GET /users/leaderboard?prizeBoxes=true&limit=10`, `GET /users/search?q=`, `POST/DELETE /kudos/:id/likes`, `POST /secret-boxes/next`; inherited auth/event/notifications APIs | Viết Kudo (write Kudo), Search Sunner (overlay), View Kudo, Profile người khác (avatars / spotlight names / leaderboard), Open secret box flow, Homepage SAA, Awards Information, Tiêu chuẩn chung, Notification panel, Dropdown-profile, Language menu |
| 6 | Viết Kudo (Send-Kudos dialog) | ihQ26W78P2 | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=520-11647 | discovered | screen_specs/viet-kudo.md | `GET /users/search?q=` (Người nhận autocomplete), `GET /hashtags` (Hashtag dropdown), `POST /uploads` (image attachments, ≤5), `POST /kudos` (submit); inherited auth APIs | Sun* Kudos - Live board (close on cancel/submit; no route change — modal overlay) |

---

## Navigation Graph

```mermaid
flowchart TD
    subgraph PreLaunch["Pre-launch Gate"]
        Prelaunch[Countdown - Prelaunch page]
    end

    subgraph Auth["Authentication Flow"]
        Login[Login]
    end

    subgraph External["External"]
        Google[Google OAuth]
    end

    subgraph Main["Main Application"]
        Home[Homepage SAA]
        Awards[Hệ thống giải / Awards Information]
        Kudos[Sun* Kudos - Live board]
        WriteKudo[Viết Kudo - modal overlay]
        ViewKudo[View Kudo - TBD]
        ProfileSelf[Profile bản thân - TBD]
        ProfileOther[Profile người khác - TBD]
        SecretBox[Open secret box flow - TBD]
        Search[Search Sunner overlay - TBD]
        Hashtag[Dropdown Hashtag filter - TBD]
        Standards[Tiêu chuẩn chung - TBD]
        Profile[Dropdown-profile - TBD]
        Notif[Notification panel - TBD]
        Admin[Admin Dashboard - TBD]
    end

    Prelaunch -.->|Ops flips PRELAUNCH_MODE off / event start reached| Login
    Prelaunch -.->|Same flag flip (if user already authenticated)| Home
    Login -.->|Pre-launch gate active| Prelaunch
    Home -.->|Pre-launch gate active| Prelaunch

    Login -->|Click 'LOGIN With Google'| Google
    Google -->|OAuth callback success| Home
    Login -.->|Language switch| Login

    Home -->|Header / Footer 'Awards Information'| Awards
    Home -->|Hero 'ABOUT AWARDS'| Awards
    Home -->|Click any award card / 'Chi tiết'| Awards
    Home -->|Header / Footer 'Sun* Kudos'| Kudos
    Home -->|Hero 'ABOUT KUDOS'| Kudos
    Home -->|Kudos block 'Chi tiết'| Kudos
    Home -->|Footer 'Tiêu chuẩn chung'| Standards
    Home -->|Click avatar| Profile
    Profile -->|Sign out| Login
    Profile -.->|Admin Dashboard (admin only)| Admin
    Home -->|Click bell| Notif
    Home -.->|Language switch / 'About SAA 2025'| Home

    Awards -->|Left-rail menu / hash anchors| Awards
    Awards -->|Kudos promo 'Chi tiết'| Kudos
    Awards -->|Header / Footer 'Sun* Kudos'| Kudos
    Awards -->|Header logo / 'About SAA 2025'| Home
    Awards -->|Footer 'Tiêu chuẩn chung'| Standards
    Awards -->|Click avatar| Profile
    Awards -->|Click bell| Notif

    Kudos -->|A.1 'Hôm nay, bạn muốn gửi lời cảm ơn...' write-Kudos input (modal open)| WriteKudo
    WriteKudo -->|'Gửi' submit success (POST /kudos) — modal closes, new card prepended| Kudos
    WriteKudo -->|'Hủy' / close icon / backdrop — modal closes, no change| Kudos
    Kudos -->|'Tìm kiếm profile Sunner' / Spotlight inline search| Search
    Kudos -->|Click KUDO Post body / 'about link'| ViewKudo
    Kudos -->|Click sender/receiver avatar/name on KUDO Post| ProfileOther
    Kudos -->|Click Sunner name in Spotlight map| ProfileOther
    Kudos -->|Click leaderboard entry (D.3 Top 10)| ProfileOther
    Kudos -->|Click hashtag chip| Hashtag
    Kudos -->|'Mở quà' button (D.1.8)| SecretBox
    Kudos -->|Header logo / 'About SAA 2025'| Home
    Kudos -->|Header / Footer 'Awards Information'| Awards
    Kudos -->|Footer 'Tiêu chuẩn chung'| Standards
    Kudos -->|Click avatar| Profile
    Kudos -->|Click bell| Notif
    Search -->|Select Sunner| ProfileOther
```

---

## Screen Groups

### Group: Pre-launch
| Screen | Purpose | Entry Points |
|--------|---------|--------------|
| Countdown — Prelaunch page | Minimal teaser shown in place of the app before the gala/site officially opens; displays "Sự kiện sẽ bắt đầu sau" + DAYS/HOURS/MINUTES tiles. No header, footer, or interactive controls | Any route while pre-launch gating flag is on; ops controls when it deactivates |

### Group: Authentication
| Screen | Purpose | Entry Points |
|--------|---------|--------------|
| Login | Single sign-on via Google for SAA 2025 | App launch, unauthenticated route guard, logout redirect |

### Group: Authenticated
| Screen | Purpose | Entry Points |
|--------|---------|--------------|
| Homepage SAA | Post-login landing; surfaces gala countdown, award categories, Sun* Kudos promo, and global navigation | OAuth callback, header/footer logo, "About SAA 2025" nav, direct `/` URL |
| Hệ thống giải (Awards Information) | Canonical catalogue of the 6 SAA 2025 awards with hash anchors per category | Homepage SAA (header/footer/hero CTA/award cards/"Chi tiết"); direct `/awards[#slug]` URL — auth required, unauthenticated hits redirect to `/login` |
| Sun* Kudos - Live board | Public-facing landing page for the Sun* Kudos campaign — hero, write/search CTAs, HIGHLIGHT KUDOS carousel, SPOTLIGHT BOARD pan/zoom (388 KUDOS + live ticker), ALL KUDOS feed with per-user stats and Top 10 leaderboard | Homepage SAA (header/footer "Sun* Kudos" nav, hero "ABOUT KUDOS" CTA, Kudos promo "Chi tiết"); Awards Information (same header/footer/Kudos-promo entry points); direct `/kudos` URL — auth required, unauthenticated hits redirect to `/login` |
| Viết Kudo (Send-Kudos dialog) | Modal overlay form for composing a Kudo to a teammate — Người nhận (required search/autocomplete), rich-text textarea with "@mention" + B/I/S/number/link/quote toolbar, Hashtag chips (1–5 required), optional image attachments (≤5), "Gửi ẩn danh" toggle, and footer with "Hủy" / "Gửi" buttons | Sun* Kudos - Live board only — opened by clicking `A.1_Button ghi nhận` (`2940:13449`) on the write-Kudos input; not a standalone route |

> Homepage SAA is reachable as a public surface; auth-only affordances (notifications, account menu, admin entry) are hidden when the visitor is unauthenticated. Awards Information and Sun* Kudos - Live board both require auth (per test case ID-1) — unauthenticated requests redirect to `/login`. The Countdown — Prelaunch page sits **above** all of these: while its gating flag is on, server/middleware funnels every request (Login, Homepage, Awards, Kudos, etc.) to the pre-launch teaser. Flipping the flag off (manually or automatically at `eventStart`) restores normal routing.

---

## API Endpoints Summary

| Endpoint | Method | Screens Using | Purpose |
|----------|--------|---------------|---------|
| /auth/google | GET | Login | Initiate Google OAuth flow (redirect to Google) |
| /auth/google/callback | GET | Login | Handle OAuth callback, exchange code for session/JWT |
| /auth/logout | POST | Homepage SAA (account menu) | Clear session/cookie |
| /users/me | GET | Login (post-auth), Homepage SAA, others (TBD) | Fetch authenticated user profile + role |
| /users/me/preferences | PATCH | Homepage SAA | Persist locale preference (optional) |
| /event/config | GET | Homepage SAA, Countdown — Prelaunch page | Provide gala start datetime, venue, live-stream link (countdown source). Pre-launch screen consumes only the start datetime. |
| /awards | GET | Homepage SAA, Awards Information | List of award categories (id, name, slug, short description, medal image URL, prize count, judging notes, displayOrder) |
| /kudos/promo | GET | Homepage SAA (optional) | Promo block copy/image for Sun* Kudos section |
| /kudos | GET | Sun* Kudos - Live board | Paginated ALL KUDOS feed (sender, receiver, time, hashtags, content, images, hearts) |
| /kudos/highlights | GET | Sun* Kudos - Live board | Featured Kudos for the HIGHLIGHT KUDOS carousel ("2/5" pagination) |
| /kudos/spotlight | GET | Sun* Kudos - Live board | Aggregated count ("388 KUDOS") + Sunner-name positions for the SPOTLIGHT BOARD pan/zoom map |
| /kudos/activity | GET / WebSocket / SSE | Sun* Kudos - Live board | Real-time activity ticker ("HH:MMPM <Sunner> đã nhận được một Kudos mới") |
| /kudos/me/stats | GET | Sun* Kudos - Live board (D.1 right rail) | Per-user totals: kudos received, kudos sent, hearts, secret boxes opened/unopened |
| /kudos/:id/likes | POST / DELETE | Sun* Kudos - Live board (heart toggle) | Like / unlike a Kudo |
| /users/search?q= | GET | Sun* Kudos - Live board (search overlays) | Search Sunners by name/department for the two "Tìm kiếm sunner" CTAs |
| /users/leaderboard?prizeBoxes=true&limit=10 | GET | Sun* Kudos - Live board (D.3) | Top 10 Sunners receiving prizes |
| /secret-boxes/next | POST | Sun* Kudos - Live board (D.1.8 "Mở quà") | Open the next unopened secret box — transitions into the Open-secret-box flow |
| /kudos | POST | Viết Kudo (modal "Gửi") | Submit a new Kudo (receiverId, content, hashtags[], imageIds[], isAnonymous) — on 2xx the modal closes and the Live board prepends the new card |
| /hashtags | GET | Viết Kudo (E "Hashtag" dropdown) | List selectable hashtags (also used by Dropdown Hashtag filter on the Live board) |
| /uploads | POST | Viết Kudo (F "+ Image" attachment) | Upload an image attachment (≤5 per Kudo); returns the asset id referenced by `POST /kudos` |
| /notifications | GET | Homepage SAA (panel open) | Notification list |
| /notifications/unread-count | GET | Homepage SAA, Awards Information, Sun* Kudos | Drive bell badge |
| /i18n/locales | GET (optional) | Login | Load language resources for the language switcher |

---

## Data Flow

```mermaid
flowchart LR
    subgraph Client["Frontend"]
        Login[Login Screen]
        Home[Homepage SAA]
        Kudos[Sun* Kudos - Live board]
        WriteKudo[Viết Kudo modal]
    end

    subgraph API["Backend API"]
        AuthAPI[Auth Service]
        UserAPI[User Service]
        EventAPI[Event Service]
        AwardsAPI[Awards Service]
        KudosAPI[Kudos Service]
        SecretBoxAPI[Secret Box Service]
        NotifAPI[Notification Service]
        UploadAPI[Upload Service]
    end

    subgraph IdP["Identity Provider"]
        Google[(Google OAuth)]
    end

    Login -->|GET /auth/google| AuthAPI
    AuthAPI -->|302 Redirect| Google
    Google -->|code -> /auth/google/callback| AuthAPI
    AuthAPI -->|Session / JWT| Login
    Login -->|GET /users/me| UserAPI

    Home -->|GET /users/me| UserAPI
    Home -->|GET /event/config| EventAPI
    Home -->|GET /awards| AwardsAPI
    Home -->|GET /kudos/promo| KudosAPI
    Home -->|GET /notifications/unread-count| NotifAPI
    Home -->|GET /notifications| NotifAPI
    Home -->|POST /auth/logout| AuthAPI

    Kudos -->|GET /users/me| UserAPI
    Kudos -->|GET /kudos| KudosAPI
    Kudos -->|GET /kudos/highlights| KudosAPI
    Kudos -->|GET /kudos/spotlight| KudosAPI
    Kudos -.->|GET / WS /kudos/activity| KudosAPI
    Kudos -->|GET /kudos/me/stats| KudosAPI
    Kudos -->|POST/DELETE /kudos/:id/likes| KudosAPI
    Kudos -->|GET /users/search?q=| UserAPI
    Kudos -->|GET /users/leaderboard| UserAPI
    Kudos -->|POST /secret-boxes/next| SecretBoxAPI
    Kudos -->|GET /notifications/unread-count| NotifAPI

    WriteKudo -->|GET /users/search?q=| UserAPI
    WriteKudo -->|GET /hashtags| KudosAPI
    WriteKudo -->|POST /uploads| UploadAPI
    WriteKudo -->|POST /kudos| KudosAPI
```

---

## Technical Notes

### Authentication Flow
- Google OAuth 2.0 single sign-on (no email/password form on Login)
- Session or JWT issued by backend after callback
- Token storage strategy TBD (httpOnly cookie recommended)
- Sign-out clears session and redirects to Login

### Internationalization
- Language switcher present in header (default appears to be Vietnamese based on copy)
- Supported locales: at least Vietnamese (`vi`) and English (`en`) per Homepage spec

### State Management
- Global auth store TBD (Zustand / Redux / Context)
- Language preference persisted (localStorage / cookie / `/users/me/preferences`)
- Notification unread count cached in store, refreshed on bell open

### Routing
- `/login` is a public route
- `/` (Homepage) is a public marketing surface; auth-only widgets gated at render
- All other routes (Awards, Kudos, Profile, Admin, etc.) protected behind auth guard that redirects to `/login`
- Hashtag deep links (`/awards#<slug>`) are required for award card navigation

### Countdown Source
- Gala start datetime is configurable (env var or `/event/config`) in ISO-8601 with timezone
- Countdown ticks per minute; once target reached, all tiles freeze at `00` and "Coming soon" hides

---

## Discovery Log

| Date | Action | Screens | Notes |
|------|--------|---------|-------|
| 2026-05-06 | Initial discovery | Login | Google SSO only; Vietnamese copy; key visual + footer |
| 2026-05-07 | Added Homepage SAA | Homepage SAA | Authenticated landing; hero + countdown + 6 award cards + Kudos promo + floating widget; primary fan-out to Awards Information and Sun* Kudos (both not yet in scope) |
| 2026-05-11 | Added Awards Information | Hệ thống giải (zFYDgyj_pD) | Long-scroll catalogue with sticky left rail of 6 menu items + 6 award entries (alternating image-left / image-right). Reuses shared Header / Footer / Kudos promo components. Hash anchors required (`/awards#top-talent` etc.) to honor Homepage card targets. |
| 2026-05-11 | Implemented Awards Information | Hệ thống giải | Shipped at `/awards` under `app/(authenticated)/`. KudosPromo extracted to `components/promotions/`. Static config in `lib/content/awards.ts` extended with `prizeCount`, `prizeAudience`, `prizeTiers`, `layout`, `displayOrder`, `hasAdditionalNotes`. Helper hook `useScrollSpy` + `slug-whitelist` cover scroll-spy, hash sanitization, and reduced-motion. Auth gate verified via middleware test. 26 new tests; 281/281 suite passes. |
| 2026-05-11 | Added Countdown — Prelaunch page | Countdown — Prelaunch page (8PJQswPZmU) | Pre-launch teaser frame with "Sự kiện sẽ bắt đầu sau" caption + DAYS/HOURS/MINUTES tiles. No header/footer/CTAs/email-capture. Public; gated above the app via env/middleware flag (TBD). Shares the same event-start datetime source as the Homepage countdown. Flow file: [spec](../specs/8PJQswPZmU-countdown-prelaunch/screen.md). |
| 2026-05-11 | Implemented Countdown — Prelaunch page | Countdown — Prelaunch page | Shipped at `/coming-soon`. Countdown component extracted to `components/countdown/` (shared with Homepage hero) and extended with `subtitle`, `liveRegion`, and `variant: 'hero' \| 'prelaunch'` props plus a `visibilitychange` resync in `subscribe()` (FR-003). New i18n keys `countdown.prelaunchCaption` and `countdown.liveRegionTemplate` in both bundles. Background image at `public/assets/countdown/images/background.png`. Middleware `PUBLIC_PATHS` opened for `/coming-soon`. Page does not import any auth code (FR-009). The PRELAUNCH_MODE gate is still a separate follow-up. |
| 2026-05-11 | Added Sun* Kudos - Live board | Sun* Kudos - Live board (MaZUn5xHXZ) | Long-scroll authenticated landing page for the Sun* Kudos campaign at `/kudos`. Resolves the previously-TBD target of Homepage hero "ABOUT KUDOS" CTA, the Sun* Kudos header/footer nav, and the shared `D1_Sunkudos` promo "Chi tiết" button (used by both Homepage and Awards Information). Five panels under the shared Header / Footer: A_KV Kudos hero ("Hệ thống ghi nhận và cảm ơn" + KUDOS wordmark), two pill CTAs (write Kudo / search Sunner — componentId 186:2757), B_Highlight carousel ("2/5" pagination), B.7_Spotlight pan/zoom "388 KUDOS" board with live activity ticker + inline search, and C_All kudos two-column body (KUDO Post feed component 256:5231 ×4 + D right rail with stats panel 256:6756 ×5, "Mở quà" button 186:1567, and Top 10 leaderboard). Auth-gated (same model as Awards Information). Many downstream targets (Viết Kudo, View Kudo, profiles, secret-box chain, hashtag filter, search overlay) are not yet discovered. Flow file: `screen_specs/sun-kudos-live-board.md`. |
| 2026-05-12 | Added Viết Kudo (Send-Kudos dialog) | Viết Kudo (ihQ26W78P2) | Modal overlay launched from the Live board's `A.1_Button ghi nhận` (`2940:13449`) write-Kudos input — **not a separate route**. Form items: A title "Gửi lời cám ơn và ghi nhận đến đồng đội"; B "Người nhận" required search/autocomplete (B.1 label / B.2 search field, hits `GET /users/search?q=`); C rich-text toolbar (C.1 bold, C.2 italic, C.3 strike, C.4 number, C.5 link, C.6 quote); D textarea with "@mention" support + D.1 helper "Bạn có thể '@ + tên' để nhắc tới đồng nghiệp khác"; E "Hashtag" chips (1–5 required, "+ Hashtag" opens dropdown, "Tối đa 5"); F "Image" attachments (optional, ≤5, "+ Image" hidden once 5 reached, per-thumbnail "x" delete); G "Gửi ẩn danh" toggle; H footer with H.1 "Hủy" (closes modal, discards) and H.2 "Gửi" (disabled until B + D + E pass, submits POST /kudos, closes on success, Live board prepends the new card). New APIs predicted: `POST /kudos`, `GET /hashtags`, `POST /uploads`. Flow file: `screen_specs/viet-kudo.md` (TBD). |

---

## Next Steps

- [x] Discover Awards Information screen (target of hero CTA, header/footer nav, all 6 award cards) — completed 2026-05-11
- [x] Discover Countdown — Prelaunch page (pre-launch teaser gating the whole app) — completed 2026-05-11
- [x] Decide pre-launch route — resolved to `/coming-soon` (2026-05-11; see `8PJQswPZmU-countdown-prelaunch/plan.md`)
- [ ] Decide pre-launch gating mechanism (env flag vs `/event/config` flag vs middleware time check) — still open; the screen is shipped at `/coming-soon` but the gate's traffic-funneling logic is a separate follow-up
- [x] Align Prelaunch countdown source with Homepage countdown — done; both screens read `NEXT_PUBLIC_EVENT_STARTS_AT` via the same `getEventConfig()` helper from `lib/content/event.ts`
- [x] Discover Sun* Kudos screen (target of hero CTA, header/footer nav, Kudos block CTA) — completed 2026-05-11 (Sun* Kudos - Live board, `MaZUn5xHXZ`)
- [x] Discover Viết Kudo (`ihQ26W78P2`) — completed 2026-05-12 (modal overlay opened from `A.1_Button ghi nhận` on the Live board)
- [ ] Discover View Kudo (`onDIohs2bS`) — target of KUDO Post card body / "about link"
- [ ] Discover Profile bản thân (`3FoIx6ALVb`) and Profile người khác (`w4WUvsJ9KI`) — target of avatar / Spotlight name / leaderboard clicks
- [ ] Discover Open secret box chain (`J3-4YFIpMM` → `K-LuEblC08` → `SOzErYSp_S`) — target of D.1.8 "Mở quà" on the Live board
- [ ] Discover Dropdown Hashtag filter (`JWpsISMAaM`) and search dropdown — target of hashtag chips and the two "Tìm kiếm sunner" CTAs on the Live board
- [ ] Confirm whether the Spotlight activity ticker is WebSocket / SSE / polled HTTP with the backend team
- [ ] Discover Dropdown-profile (linked frame `721:5223`) for Profile / Sign out / Admin Dashboard
- [ ] Discover Notification panel/drawer
- [ ] Discover Tiêu chuẩn chung page (footer-only link)
- [ ] Confirm OAuth callback contract with backend team (cookie vs JWT)
- [ ] Confirm supported locales for language switcher (vi, en confirmed; any others?)
- [ ] Confirm event datetime source (env var vs `/event/config` API) and timezone handling
- [ ] Confirm Homepage behavior for unauthenticated visitors (Login affordance vs hidden controls)
- [ ] Confirm floating-widget action set (write Kudos / SAA rules / other)
