# Screen: Homepage SAA

## Screen Info

| Property | Value |
|----------|-------|
| **Figma Frame ID** | i87tDx10uM (node 2167:9026) |
| **Figma Link** | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2167-9026 |
| **Screen Group** | Authenticated (also reachable as a public landing for unauthenticated browsing of public sections) |
| **Status** | discovered |
| **Discovered At** | 2026-05-07 |
| **Last Updated** | 2026-05-07 |

---

## Description

Authenticated landing page for SAA 2025 (Sun* Awards) — the screen a Sunner lands on after completing Google sign-in. The page is the primary discovery surface for the event: it leads with the "Root Further" key visual + countdown to the gala, surfaces the six award categories as a card grid, promotes the Sun* Kudos campaign, and exposes a global header (logo, primary nav, language, notifications, account menu) plus a floating widget for quick actions. Most content is also viewable when unauthenticated; logged-in users additionally see notifications, the account menu, and (for admins) the Admin Dashboard entry.

---

## Navigation Analysis

### Incoming Navigations (From)

| Source Screen | Trigger | Condition |
|---------------|---------|-----------|
| Login | OAuth callback success (`/auth/google/callback`) | Authentication completed |
| Any page | Click header logo | Always available |
| Any page | Click footer logo | Always available |
| Any page | Click "About SAA 2025" nav (header or footer) | Always available |
| Direct URL | `/` deep link | Public; auth-only widgets hidden when not signed in |

### Outgoing Navigations (To)

| Target Screen | Trigger Element | Node ID | Confidence | Notes |
|---------------|-----------------|---------|------------|-------|
| Awards Information | Header button "Awards Information" | I2167:9091;186:1587 | High | Primary nav link |
| Awards Information | Footer button "Awards Information" | I5001:14800;342:1411 | High | Footer nav link |
| Awards Information (`#top-talent`) | Top Talent card (image / title / "Chi tiết") | 2167:9075 | High | Hashtag slug to anchor |
| Awards Information (`#top-project`) | Top Project card | 2167:9076 | High | Hashtag slug to anchor |
| Awards Information (`#top-project-leader`) | Top Project Leader card | 2167:9077 | High | Hashtag slug to anchor |
| Awards Information (`#best-manager`) | Best Manager card | 2167:9079 | High | Hashtag slug to anchor |
| Awards Information (`#signature-2025-creator`) | Signature 2025 - Creator card | 2167:9080 | High | Hashtag slug to anchor |
| Awards Information (`#mvp`) | MVP card | 2167:9081 | High | Hashtag slug to anchor |
| Awards Information | Hero CTA "ABOUT AWARDS" | 2167:9063 | High | Primary hero CTA |
| Sun* Kudos | Header button "Sun* Kudos" | I2167:9091;186:1593 | High | Primary nav link |
| Sun* Kudos | Footer button "Sun* Kudos" | I5001:14800;342:1412 | High | Footer nav link |
| Sun* Kudos | Hero CTA "ABOUT KUDOS" | 2167:9064 | High | Primary hero CTA |
| Sun* Kudos | Sun* Kudos block "Chi tiết" | I3390:10349;313:8426 | High | Section CTA |
| Tiêu chuẩn chung (General Standards) | Footer button (mms_7.5_Button-IC) | I5001:14800;1161:9487 | Medium | Footer-only link; target page not yet in scope |
| Notification panel | Header bell icon (mms_A1.6) | I2167:9091;186:2101 | High | Opens drawer/popover; auth required |
| Dropdown-profile | Header account icon (mms_A1.8) | I2167:9091;186:1597 | High | Linked frame `721:5223` "Dropdown-profile"; options Profile / Sign out / Admin Dashboard (admin only) |
| Language menu (VN / EN) | Header language button (mms_A1.7) | I2167:9091;186:1696 | High | Locale toggle; re-renders page |
| Quick action menu | Floating widget (mms_6_Widget Button) | 5022:15169 | Medium | Opens menu of quick actions (write Kudos, view rules, etc.) |
| Self (scroll to top) | Click logo or active nav item | n/a | High | Active nav re-click scrolls to top |

### Navigation Rules
- **Back behavior**: Standard browser back; no custom interception
- **Deep link support**: Yes — `/` (homepage). Hashtag deep links (`/awards#top-talent`, etc.) supported via card clicks
- **Auth required**: No for the page itself. Auth required for: notification bell, account menu, any admin-only entry. Unauthenticated visitors see a Login entry in place of the user avatar (TBD with design)
- **If unauthenticated**: Public sections render normally; account/notification controls are hidden or replaced by a Login entry

---

## Component Schema

### Layout Structure

```
┌──────────────────────────────────────────────────────────────┐
│ HEADER (mms_A1_Header)                                        │
│ [Logo] [About SAA 2025*] [Awards Information] [Sun* Kudos]    │
│                                  [🔔] [VN ▾] [👤]             │
├──────────────────────────────────────────────────────────────┤
│ KEYVISUAL / HERO (mms_3.5_Keyvisual + Bìa)                    │
│                                                              │
│              [ Root Further Logo ]                           │
│                                                              │
│   ┌─────────────────────────────────────────────────┐        │
│   │ Coming soon                                      │        │
│   │ ┌────┐ ┌────┐ ┌────┐                             │        │
│   │ │ 00 │ │ 00 │ │ 00 │     B1 Countdown            │        │
│   │ └────┘ └────┘ └────┘                             │        │
│   │  DAYS   HOURS  MINUTES                           │        │
│   │                                                  │        │
│   │ Thời gian: 18h30                                 │        │
│   │ Địa điểm: Nhà hát nghệ thuật quân đội            │        │
│   │ Tường thuật trực tiếp tại Group Facebook Sun*    │        │
│   │                                                  │        │
│   │ [ ABOUT AWARDS ]  [ ABOUT KUDOS ]   B3 CTA       │        │
│   └─────────────────────────────────────────────────┘        │
├──────────────────────────────────────────────────────────────┤
│ ROOT / FURTHER intro (mms_B4_content)                         │
│   Đoạn mô tả "Root Further" (nhiều đoạn văn)                  │
├──────────────────────────────────────────────────────────────┤
│ HỆ THỐNG GIẢI THƯỞNG (mms_C)                                  │
│   Sun* annual awards 2025 / Hệ thống giải thưởng              │
│   ┌──────┐ ┌──────┐ ┌──────┐                                  │
│   │Talent│ │Proj. │ │P.Lead│   Row 1                          │
│   └──────┘ └──────┘ └──────┘                                  │
│   ┌──────┐ ┌──────┐ ┌──────┐                                  │
│   │ B.M. │ │Sig25 │ │ MVP  │   Row 2                          │
│   └──────┘ └──────┘ └──────┘                                  │
├──────────────────────────────────────────────────────────────┤
│ SUN* KUDOS BLOCK (mms_D1_Sunkudos)                            │
│   Phong trào ghi nhận / Sun* Kudos / mô tả / [Chi tiết]       │
├──────────────────────────────────────────────────────────────┤
│ FOOTER (mms_7_Footer)                                         │
│ [Logo] [About SAA 2025] [Awards Info] [Sun* Kudos] [T/c chung]│
│                          Bản quyền thuộc về Sun* © 2025       │
└──────────────────────────────────────────────────────────────┘
                                        [Floating widget ✎ / SAA]
```

### Component Hierarchy

```
Homepage SAA (FRAME 2167:9026)
├── mms_3.5_Keyvisual (Group)              # Background hero image
│   └── MM_MEDIA_Keyvisual BG
├── Cover (Rectangle)                      # Foreground overlay
├── mms_A1_Header (Instance, 186:1602)
│   ├── mms_A1.1_LOGO
│   ├── mms_A1.2_Button-Selected state     # "About SAA 2025" (active)
│   ├── mms_A1.3_Button Hover State        # "Awards Information"
│   ├── mms_A1.5_Button-Normal state       # "Sun* Kudos"
│   ├── mms_A1.7_Language                  # VN/EN switcher
│   ├── mms_A1.6_Notification              # Bell + badge
│   └── mms_A1.8_Button-IC                 # Account menu trigger
├── Bìa (Frame)                            # Hero card overlaying keyvisual
│   ├── Frame 487
│   │   ├── MM_MEDIA_Root Further Logo
│   │   ├── Frame 523
│   │   │   ├── mms_B1_Countdown time      # B1.2 "Coming soon" + B1.3 timer (Days/Hours/Minutes)
│   │   │   └── mms_B2_Thông tin sự kiện   # Time / Venue / Live note
│   │   └── mms_B3_Call-To-Action
│   │       ├── mms_B3.1_Button-IC About    # "ABOUT AWARDS"
│   │       └── mms_B3.2_Button-IC Kudos    # "ABOUT KUDOS"
│   └── Frame 486
│       ├── Group 434                       # Root / Further wordmark (text-as-image)
│       └── mms_B4_content                  # Multi-paragraph intro copy
├── mms_6_Widget Button (Instance, 214:3908) # Floating quick-action pill
├── Hệ thống giải thưởng (Frame)
│   ├── mms_C1_Header Giải thưởng
│   └── mms_C2_Award list (Group)
│       ├── Frame 491                       # Row 1 (3 cards)
│       │   ├── mms_C2.1_Top Talent Award
│       │   ├── mms_C2.2_Top Project Award
│       │   └── mms_C2.3_Top Project Leader Award
│       └── Frame 493                       # Row 2 (3 cards)
│           ├── mms_C2.4_Best Manager Award
│           ├── mms_C2.5_Signature 2025 - Creator Award
│           └── mms_C2.6_MVP Award
├── mms_D1_Sunkudos (Instance, 335:11943)
│   └── mms_D2_Content                      # Title / sub / description / Chi tiết button
└── mms_7_Footer (Instance, 342:1427)
    ├── mms_7.1_LOGO
    ├── mms_7.2_Button-IC                   # "About SAA 2025"
    ├── mms_7.3_Button-IC                   # "Awards Information"
    ├── mms_7.4_Button-IC                   # "Sun* Kudos"
    ├── mms_7.5_Button-IC                   # "Tiêu chuẩn chung"
    └── Copyright text
```

### Main Components

| Component | Type | Node ID | Description | Reusable |
|-----------|------|---------|-------------|----------|
| Header | Organism | 2167:9091 | Global app header (logo, nav, language, notifications, account) | Yes |
| LanguageSwitcher | Molecule | I2167:9091;186:1696 | VN/EN toggle | Yes |
| NotificationBell | Molecule | I2167:9091;186:2101 | Bell icon + unread badge; opens panel | Yes |
| AccountMenu | Molecule | I2167:9091;186:1597 | Avatar trigger; Profile / Sign out / Admin Dashboard | Yes |
| Hero / KeyVisual | Organism | 2167:9027 + 2167:9030 | Brand hero with countdown + CTAs | No (page-specific) |
| Countdown | Organism | 2167:9035 | Days / Hours / Minutes tiles, env-driven target | Yes |
| EventInfo | Atom block | 2167:9053 | Time / Venue / Live-stream note | No |
| HeroCTAs | Molecule | 2167:9062 | "ABOUT AWARDS" + "ABOUT KUDOS" buttons | No |
| RootFurtherIntro | Atom block | 5001:14827 | Multi-paragraph theme description | No |
| AwardsSection | Organism | 2167:9068 | Section title + card grid | No |
| AwardCard | Molecule | 2167:9075 (template) | Thumbnail + title + description + "Chi tiết" | Yes (×6) |
| KudosBlock | Organism | 3390:10349 | Promo block with background, copy, "Chi tiết" CTA | Yes |
| FloatingWidget | Molecule | 5022:15169 | Quick-action pill (write Kudos / SAA rules) | Yes |
| Footer | Organism | 5001:14800 | Global footer (logo, nav, copyright) | Yes |

---

## Form Fields (If Applicable)

Not applicable — this screen has **no form fields**. All interactions are navigation, menu toggles, or read-only content.

---

## API Mapping

### On Screen Load

| API | Method | Purpose | Response Usage |
|-----|--------|---------|----------------|
| /users/me | GET | Resolve current session, user profile, role | Decide whether to render notifications/account menu and admin entry |
| /event/config | GET | Provide gala config (start datetime ISO-8601, venue, live-stream URL) | Drive countdown, B2 event info; if env-driven, may be a build-time constant instead |
| /awards | GET | List of award categories (id, name, slug, short description, thumbnail) | Render the C2 award grid |
| /kudos/promo | GET (optional) | Fetch the Sun* Kudos promo block copy / image | Render D1 Sunkudos section |
| /notifications/unread-count | GET | Drive bell badge | Show/hide unread badge (auth only) |

### On User Action

| Action | API | Method | Request Body | Response |
|--------|-----|--------|--------------|----------|
| Click bell icon | /notifications | GET | `?limit=&cursor=` | Notification list rendered in panel/drawer |
| Click account → Sign out | /auth/logout | POST | n/a | Clear session/cookie; redirect to Login |
| Change language | (client-only) + optional `PATCH /users/me/preferences` | PATCH | `{ locale: "en" \| "vi" }` | Persist preference; re-render page |
| Click award card / "Chi tiết" | (client routing) | n/a | n/a | Navigate to `/awards#<slug>` |
| Click "ABOUT AWARDS" | (client routing) | n/a | n/a | Navigate to `/awards` |
| Click "ABOUT KUDOS" / Kudos "Chi tiết" | (client routing) | n/a | n/a | Navigate to `/kudos` |
| Click footer "Tiêu chuẩn chung" | (client routing) | n/a | n/a | Navigate to `/standards` (target TBD) |
| Click floating widget | (client only) | n/a | n/a | Open quick-action menu |

### Error Handling

| Error Code | Message | UI Action |
|------------|---------|-----------|
| 401 from /users/me | (silent) | Treat as unauthenticated; hide bell/account; show Login entry |
| Failed /awards | "Không thể tải hệ thống giải thưởng. Vui lòng thử lại." | Show inline error in section with Retry button |
| Failed /event/config | (silent fallback) | Show countdown placeholder (`-- DAYS / -- HOURS / -- MINUTES`) and a non-blocking notice |
| Invalid event datetime (env / API) | "Sự kiện chưa được cấu hình." | Hide countdown, keep page usable |
| 5xx | "Đã có lỗi xảy ra. Vui lòng thử lại sau." | Toast |
| Network offline | "Mất kết nối mạng." | Toast with retry |

---

## State Management

### Local State

| State | Type | Initial | Purpose |
|-------|------|---------|---------|
| countdown | `{ days, hours, minutes }` | computed from event start | Drive B1 timer; tick every minute |
| eventStarted | boolean | false | Hide "Coming soon" + freeze tiles at `00` once target reached |
| isLanguageMenuOpen | boolean | false | Control VN/EN dropdown |
| isNotificationOpen | boolean | false | Control notification panel |
| isAccountMenuOpen | boolean | false | Control account dropdown |
| isWidgetMenuOpen | boolean | false | Control floating widget menu |
| awardsLoading / awardsError | boolean / string \| null | false / null | UI state for the awards grid fetch |

### Global State (If Applicable)

| State | Store | Read/Write | Purpose |
|-------|-------|------------|---------|
| user | authStore | Read | Render auth-only header items, role-based menu |
| role | authStore | Read | Show/hide "Admin Dashboard" entry |
| locale | i18nStore | Read/Write | App-wide language preference |
| unreadCount | notificationStore | Read/Write | Bell badge; updated on panel open |

---

## UI States

### Loading State
- Awards grid: skeleton cards (6 placeholders) while `/awards` loads
- Notification panel: spinner while list loads
- Countdown: `-- / -- / --` if `/event/config` is in-flight (only when fetched at runtime)

### Error State
- Awards section: inline error block with Retry
- Notifications: empty-state error message inside the panel
- Toast for transient failures (sign-out, language preference save)

### Success State
- Countdown ticks every minute and stays accurate within ±60s
- Bell shows red dot when `unreadCount > 0`
- Hover/active styles on nav, cards, and CTAs match Figma states

### Empty State
- Awards grid: if `/awards` returns 0 items, show "Hệ thống giải thưởng đang được cập nhật." (message TBD)
- Notifications panel: "Không có thông báo." when list is empty
- Countdown: when target reached → all tiles read `00`, "Coming soon" hidden

---

## Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Focus management | Logical tab order: skip-link → logo → nav links → language → bell → account → main content → cards → footer → widget |
| Keyboard navigation | Dropdowns (language, notifications, account, widget) open with Enter/Space, close with Esc, support arrow-key navigation through items |
| Skip link | "Skip to main content" anchor jumping past the header |
| Screen reader | Cards expose accessible name "<Award name>, Chi tiết"; bell announces unread count; language button announces current locale |
| Live regions | Polite live region for countdown updates and toast notifications |
| Color contrast | Hero copy and CTA labels must meet WCAG AA over the keyvisual background |
| Localization | All visible strings sourced from i18n bundles (vi default, en supported) |
| Reduced motion | Respect `prefers-reduced-motion` for hover lift effects on cards and widget |

---

## Responsive Behavior

| Breakpoint | Layout Changes |
|------------|----------------|
| Mobile (<768px) | Header collapses nav into a menu trigger (TBD with design); hero stacks vertically; countdown tiles wrap; CTAs stack full-width; awards grid 2 columns; Sun* Kudos block stacks (image above text); floating widget remains anchored bottom-right |
| Tablet (768–1024px) | Nav stays inline if space allows; hero centered with reduced typography; awards grid 2 columns; Kudos block side-by-side with reduced media |
| Desktop (>1024px) | Full hero with overlaid card on the left, countdown + CTAs visible; awards grid 3 columns × 2 rows; Kudos block side-by-side; widget stays fixed bottom-right |

---

## Analytics Events (Optional)

| Event | Trigger | Properties |
|-------|---------|------------|
| screen_view | On mount | `{ screen: "homepage" }` |
| nav_click | Header / footer nav click | `{ target: "awards" \| "kudos" \| "about" \| "standards", source: "header" \| "footer" }` |
| hero_cta_click | Click ABOUT AWARDS / ABOUT KUDOS | `{ cta: "about_awards" \| "about_kudos" }` |
| award_card_click | Click any award card | `{ award_slug }` |
| kudos_promo_click | Click Sun* Kudos "Chi tiết" | `{ source: "promo_block" }` |
| widget_open | Click floating widget | `{}` |
| language_changed | Switcher action | `{ from, to }` |
| notification_open | Click bell | `{ unread_count }` |
| logout | Click "Sign out" | `{}` |

---

## Implementation Notes

### Dependencies
- i18n library (next-intl) — already scaffolded
- Auth provider (Supabase SSR + middleware guard) — already scaffolded
- Date library / native `Intl` for ISO-8601 parsing of event start datetime
- Routing: Next.js App Router (`/`, `/awards`, `/kudos`)

### Special Considerations
- **Event datetime source**: per the existing test cases, the gala datetime is configured via an env var (ISO-8601). Confirm whether this is build-time (env) or run-time (`/event/config` API). If env, the countdown is purely client-computed.
- **Countdown ticks per minute** (not per second) — design intentionally omits seconds.
- **Hashtag deep links**: card click must build `/awards#<slug>` so the Awards page can scroll to anchor on load.
- **Role-based UI**: "Admin Dashboard" entry appears only when `user.role === "admin"`; gate at render time, not just route level.
- **Active nav scroll-to-top**: when the active nav item is re-clicked while already on its page, scroll to top instead of triggering a navigation.
- **Floating widget z-index**: must stay above page content but below modals/menus from header.
- **Public mode**: when unauthenticated, the page must still render fully (homepage is a public marketing surface). Replace bell/avatar with a Login affordance — design clarification required.
- **Award card data**: keep slugs stable (`top-talent`, `top-project`, `top-project-leader`, `best-manager`, `signature-2025-creator`, `mvp`) so hashtag links remain valid.
- **Asset handling**: `MM_MEDIA_Root Text` and `MM_MEDIA_Further Text` are rendered as images in Figma — implement as proper text (with web font) or keep as images per design direction.

---

## Analysis Metadata

| Property | Value |
|----------|-------|
| Analyzed By | Screen Flow Discovery (momorph.screenflow) |
| Analysis Date | 2026-05-07 |
| Needs Deep Analysis | Partial — confirm public-vs-authenticated rendering rules and event-datetime source |
| Confidence Score | High (structural), Medium (API contracts) |

### Next Steps
- [ ] Confirm event datetime source (env var vs `/event/config` endpoint) and timezone handling
- [ ] Confirm header behavior for unauthenticated users (Login button vs hidden controls)
- [ ] Confirm shape and pagination of `/awards` and `/notifications`
- [ ] Confirm "Tiêu chuẩn chung" footer destination (new screen or existing page anchor)
- [ ] Confirm floating widget action set (write Kudos? open SAA rules?)
- [ ] Define Awards Information and Sun* Kudos screens (currently TBD targets)
- [ ] Pull style tokens via `list_frame_styles` during implementation phase
