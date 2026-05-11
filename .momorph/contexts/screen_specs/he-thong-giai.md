# Screen: Hệ thống giải (Awards Information)

## Screen Info

| Property | Value |
|----------|-------|
| **Figma Frame ID** | zFYDgyj_pD (node 313:8436) |
| **Figma Link** | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=313-8436 |
| **Screen Group** | Authenticated (route guard redirects unauthenticated users to `/login`, per test case ID-1) |
| **Status** | discovered |
| **Discovered At** | 2026-05-11 |
| **Last Updated** | 2026-05-11 |

---

## Description

Awards Information page — the canonical reference for the six SAA 2025 award categories. The route is the target of every "Awards Information" link, every hero "ABOUT AWARDS" CTA, and every individual award card on Homepage SAA. The page presents the **six award categories as a single long-scroll catalogue**, anchored by a left rail sticky menu (Top Talent / Top Project / Top Project Leader / Best Manager / Signature 2025 Creator / MVP). Each award entry shows a circular award-medal visual, a long Vietnamese description (vinh danh…), the number of awards (`Số lượng giải thưởng`) with prize info, and judging notes. The page closes with a Sun* Kudos promo block (CTA into Sun* Kudos) and the global footer. Hashtag deep links (`#top-talent`, `#top-project`, etc.) are required so that the Homepage card clicks and header/footer links land on the right section.

---

## Navigation Analysis

### Incoming Navigations (From)

| Source Screen | Trigger | Condition |
|---------------|---------|-----------|
| Homepage SAA | Header button "Awards Information" | Always available |
| Homepage SAA | Footer button "Awards Information" | Always available |
| Homepage SAA | Hero CTA "ABOUT AWARDS" | Always available |
| Homepage SAA | Click any award card / "Chi tiết" — lands on the matching `#<slug>` | Always available |
| Direct URL | `/awards` (deep link, with optional `#<slug>`) | Public; auth-only widgets gated at render |

### Outgoing Navigations (To)

| Target Screen | Trigger Element | Node ID | Confidence | Notes |
|---------------|-----------------|---------|------------|-------|
| Self (scroll to `#top-talent`) | Left-rail menu "Top Talent" | 313:8460 | High | Active state on mount; smooth-scroll to anchor `D.1` |
| Self (scroll to `#top-project`) | Left-rail menu "Top Project" | 313:8461 | High | Smooth-scroll to anchor `D.2` |
| Self (scroll to `#top-project-leader`) | Left-rail menu "Top Project Leader" | 313:8462 | High | Smooth-scroll to anchor `D.3` |
| Self (scroll to `#best-manager`) | Left-rail menu "Best Manager" | 313:8463 | High | Smooth-scroll to anchor `D.4` |
| Self (scroll to `#signature-creator-2025`) | Left-rail menu "Signature 2025 Creator" | 313:8464 | High | Smooth-scroll to anchor `D.5` |
| Self (scroll to `#mvp`) | Left-rail menu "MVP" | 313:8465 | High | Smooth-scroll to anchor `D.6` |
| Sun* Kudos | Sun* Kudos promo block "Chi tiết" | 335:12023 (Group 380 / Frame 367) | High | Same promo component as Homepage |
| Homepage SAA | Header logo | I313:8440;178:1033 | High | Standard header behavior |
| Homepage SAA | Header "About SAA 2025" nav | I313:8440;186:1579 | High | Standard header behavior |
| Sun* Kudos | Header "Sun* Kudos" nav | I313:8440;186:1593 | High | Standard header behavior |
| Sun* Kudos | Footer "Sun* Kudos" nav | I354:4323;342:1412 | High | Standard footer behavior |
| Tiêu chuẩn chung | Footer "Tiêu chuẩn chung" | I354:4323;1161:9487 | Medium | Footer-only link |
| Homepage SAA | Footer logo | I354:4323;342:1408 | High | Standard footer behavior |
| Homepage SAA | Footer "About SAA 2025" | I354:4323;342:1410 | High | Standard footer behavior |
| Notification panel | Header bell icon | I313:8440;186:2101 | High | Auth required |
| Dropdown-profile | Header account icon | I313:8440;186:1597 | High | Auth required |
| Language menu (VN / EN) | Header language toggle | I313:8440;186:1696 | High | Re-renders page |

### Navigation Rules

- **Back behavior**: Standard browser back
- **Deep link support**: Yes — `/awards` plus hashtag anchors per category (`#top-talent`, `#top-project`, `#top-project-leader`, `#best-manager`, `#signature-creator-2025`, `#mvp`). Page must auto-scroll to the matching section on mount when a hash is present. Note: the upstream test cases reference `/he-thong-giai` — those will need to be regenerated (or a server-side redirect alias added) once `/awards` is wired up.
- **Auth required**: **Yes** — unauthenticated visitors are redirected to `/login` (test case ID-1). Header notification + account controls follow the same gating model as Homepage SAA
- **Active section sync**: Scrolling updates the active menu item (Top Talent is the default/active state at top of page)

---

## Component Schema

### Layout Structure

```
┌────────────────────────────────────────────────────────────────┐
│ HEADER (mms_A1_Header — same as Homepage)                       │
│ [Logo] [About SAA 2025] [Awards Information•] [Sun* Kudos]      │
│                                  [VN ▾] [🔔•] [👤]              │
├────────────────────────────────────────────────────────────────┤
│ KEYVISUAL (3_Keyvisual — background image 20)                   │
│                                                                │
│ ┌──────────────────────────────────────────────────────────┐   │
│ │  Sun* Annual Awards 2025                                 │   │
│ │  ────────                                                │   │
│ │  Hệ thống giải thưởng SAA 2025                            │   │
│ └──────────────────────────────────────────────────────────┘   │
├────────────────────────────────────────────────────────────────┤
│ B_HỆ THỐNG GIẢI THƯỞNG (two-column long-scroll)                 │
│                                                                │
│ ┌───────────┐  ┌─────────────────────────────────────────┐     │
│ │ C_MENU    │  │ D.1 Top Talent #top-talent              │     │
│ │ ─────────  │  │  [Medal]   ┌──────────────────────┐     │     │
│ │ • Top Tal. │  │            │ 🎯 Top Talent         │     │     │
│ │   Top Proj │  │            │ Giải thưởng vinh danh │     │     │
│ │   T.P.Lead │  │            │ những cá nhân…       │     │     │
│ │   B.Mgr    │  │            │ ───                   │     │     │
│ │   Sig.2025 │  │            │ 💎 Số lượng giải: 24  │     │     │
│ │   MVP      │  │            │ ───                   │     │     │
│ │            │  │            │ 🏆 Giải thưởng / TC   │     │     │
│ │  (sticky)  │  │            └──────────────────────┘     │     │
│ │            │  │  ─────────────────────────────────────  │     │
│ │            │  │ D.2 Top Project #top-project (mirror)   │     │
│ │            │  │  ┌──────────────────────┐  [Medal]      │     │
│ │            │  │  │ 🎯 Top Project        │              │     │
│ │            │  │  │ ...                   │              │     │
│ │            │  │  └──────────────────────┘              │     │
│ │            │  │  ─────────────────────────────────────  │     │
│ │            │  │ D.3 Top Project Leader #top-project-leader │   │
│ │            │  │ ─────────────────────────────────────   │     │
│ │            │  │ D.4 Best Manager #best-manager (mirror) │     │
│ │            │  │ ─────────────────────────────────────   │     │
│ │            │  │ D.5 Signature 2025 Creator              │     │
│ │            │  │     #signature-creator-2025             │     │
│ │            │  │ ─────────────────────────────────────   │     │
│ │            │  │ D.6 MVP #mvp (mirror)                   │     │
│ └───────────┘  └─────────────────────────────────────────┘     │
├────────────────────────────────────────────────────────────────┤
│ SUN* KUDOS PROMO (D1_Sunkudos — same component as Homepage)     │
│  KUDOS                                                          │
│  [Promo copy]                                                   │
│  [ Chi tiết → ]                                                 │
├────────────────────────────────────────────────────────────────┤
│ FOOTER (mms_A2_Footer — same as Homepage)                       │
└────────────────────────────────────────────────────────────────┘
```

> D.1, D.3, D.5 lay the award medal on the LEFT and content on the RIGHT.
> D.2, D.4, D.6 mirror the layout (medal on RIGHT, content on LEFT).

### Component Hierarchy

```
Awards Information Screen (313:8436)
├── Cover (RECTANGLE 313:8439) — full-bleed bg
├── Header (INSTANCE 313:8440 — componentId 186:1602)
│   ├── Logo (178:1033)
│   ├── Primary nav (About SAA / Awards Info• / Sun* Kudos)
│   └── Frame 482 (Language, Notification badge, User Profile)
├── 3_Keyvisual (GROUP 313:8437) — hero background image
├── Bìa (FRAME 313:8449) — main body
│   ├── KV (FRAME 313:8450) — Root Further sub-logo
│   ├── A_Title hệ thống giải thưởng (FRAME 313:8453)
│   │   ├── "Sun* Annual Awards 2025" (TEXT 313:8454)
│   │   ├── Divider rectangle (313:8455)
│   │   └── "Hệ thống giải thưởng SAA 2025" (TEXT 313:8457)
│   ├── B_Hệ thống giải thưởng (FRAME 313:8458)
│   │   ├── C_Menu list (FRAME 313:8459)
│   │   │   ├── C.1_Top talent (active) (313:8460)
│   │   │   ├── C.2_Top project (313:8461)
│   │   │   ├── C.3_Top Project leader (313:8462)
│   │   │   ├── C.4_Best manager (313:8463)
│   │   │   ├── C.5_Signature 2025 (313:8464)
│   │   │   └── C.6_MVP (313:8465)
│   │   └── D.Danh sách giải thưởng (FRAME 313:8466)
│   │       ├── D.1_Top talent (313:8467 — variant 214:2554)
│   │       ├── D.2_Top Project (313:8468 — variant 214:2646)
│   │       ├── D.3_Top Project Leader (313:8469 — variant 214:2554)
│   │       ├── D.4_Thông tin giải / Best Manager (313:8470 — variant 214:2646)
│   │       ├── D.5_Signature 2025 (313:8471 — custom frame, 7 sub-rows)
│   │       └── D.6_MVP (313:8510 — variant 214:2646)
│   └── D1_Sunkudos (INSTANCE 335:12023 — componentId 335:11943)
└── Footer (INSTANCE 354:4323 — componentId 342:1427)
```

### Main Components

| Component | Type | Node ID | Description | Reusable |
|-----------|------|---------|-------------|----------|
| Header (mms_A1) | Organism | I313:8440 | Same shared header as Homepage SAA | Yes (shared) |
| Hero Title block | Molecule | 313:8453 | Title "Sun* Annual Awards 2025" + subtitle "Hệ thống giải thưởng SAA 2025" | No |
| Award Catalogue (B) | Organism | 313:8458 | Two-column: sticky left menu + scrolling award list | No |
| Catalogue Menu Item | Molecule | 186:1426 (set) | Two variants — active (186:1501, underline + glow text) and inactive (186:1433); icon + label | Yes |
| Award Card — image-left | Organism | 214:2554 (set 214:2647) | Medal image left, content right | Yes |
| Award Card — image-right | Organism | 214:2646 (set 214:2647) | Mirror layout | Yes |
| Award Medal | Atom/Asset | 81:2443 | Circular medal with halo + crown | Yes |
| Award Content Block | Molecule | I313:8467;214:2526 | Title row (🎯 icon + name) + description + divider + quantity row (💎 icon + count) + judging notes | Yes |
| Sun* Kudos Promo | Organism | 335:12023 / 335:11943 | Identical to the Kudos block on Homepage SAA — KUDOS wordmark + copy + "Chi tiết" CTA | Yes (shared) |
| Footer (mms_A2) | Organism | I354:4323 | Same shared footer as Homepage SAA | Yes (shared) |

---

## Form Fields (If Applicable)

Not applicable — Awards Information is a read-only catalogue. No form inputs.

---

## API Mapping

### On Screen Load

| API | Method | Purpose | Response Usage |
|-----|--------|---------|----------------|
| `/users/me` | GET | Resolve auth state + role | Decide whether to render notification/account/admin affordances |
| `/awards` | GET | Fetch the six award definitions | Renders catalogue (`D.1–D.6`): slug, name, description (vi/en), medal image URL, prize count, judging notes |
| `/event/config` | GET (optional) | Same gala config as Homepage | Available to header CTAs if needed |
| `/notifications/unread-count` | GET (auth only) | Bell badge | Same as Homepage |
| `/kudos/promo` | GET (optional) | Promo block content | Same as Homepage |

### On User Action

| Action | API | Method | Request Body | Response |
|--------|-----|--------|--------------|----------|
| Click left-rail menu item | — | — | Smooth-scroll to anchor + replace `location.hash` | — |
| Scroll past section | — | — | Update active menu state via IntersectionObserver | — |
| Click "Chi tiết" in Kudos promo | — | — | Client-side navigation to `/kudos` | — |
| Click header bell | `/notifications` | GET | — | Notification list |
| Click language toggle | `/users/me/preferences` | PATCH (optional) | `{locale}` | Persists locale; re-renders strings |
| Click "Sign out" (account menu) | `/auth/logout` | POST | — | Cleared session → redirect `/login` |

### Error Handling

| Error Code | Message | UI Action |
|------------|---------|-----------|
| 401 (on `/awards`) | — | Page still renders; auth-only widgets hidden |
| 500 / network error on `/awards` | "Không thể tải danh sách giải thưởng. Vui lòng thử lại." | Render error state with retry button; keep header/footer |
| 404 on hash anchor | — | Scroll to top; clear hash silently |

---

## State Management

### Local State

| State | Type | Initial | Purpose |
|-------|------|---------|---------|
| `activeSlug` | string | first slug visible / hash-on-mount / `"top-talent"` | Drives the active menu pill |
| `awardsLoading` | boolean | true | Shows skeleton tiles while `/awards` is in flight |
| `awardsError` | string \| null | null | Render-time error message |
| `hash` | string | `location.hash` | Synchronised to `activeSlug` |

### Global State

| State | Store | Read/Write | Purpose |
|-------|-------|------------|---------|
| `user` | authStore | Read | Conditional rendering for notification/account/admin entries |
| `locale` | i18nStore | Read | Picks language for award copy and labels |
| `notificationsUnread` | notificationStore | Read | Bell badge count |

### Server cache

- `/awards` — long-cache (5–10 min). Re-fetch on locale change because `description` is language-keyed
- `/users/me`, `/notifications/unread-count` — same TTL/policy as Homepage SAA

---

## UI States

### Loading State
- Skeleton: title block + 6 award card silhouettes (rounded medal placeholder + 3 text rows)
- Left-rail menu renders immediately (static copy)

### Error State
- Catalogue area replaced by retry block; menu still visible (clicking still scrolls intra-page)

### Success State
- All 6 awards rendered in catalogue order
- Hash on mount → smooth-scroll to anchor and set active menu item

### Empty State
- N/A. The award set is fixed at 6 categories — if API returns fewer, render whatever is returned and log a soft warning. There is no zero-award state by product definition.

---

## Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Heading order | `h1` = "Sun* Annual Awards 2025", `h2` = each award name |
| Skip link | Provide "Skip to content" from header to `#top-talent` |
| Keyboard navigation | Menu items are `<a href="#slug">`; medal image is decorative (`alt=""`); CTA buttons reachable in tab order |
| Active-section announcement | Update `aria-current="true"` on the active menu item |
| Hash routing | Use `<a href="#slug">` so right-click "Open in new tab" yields the same URL with hash |
| Color contrast | Inherited from project tokens — verified at implementation time |

---

## Responsive Behavior

| Breakpoint | Layout Changes |
|------------|----------------|
| Mobile (<768px) | Single-column. Menu becomes a horizontal pill scroller pinned under the hero, sticky on scroll. Award rows stack image above content. |
| Tablet (768–1024px) | Two-column with narrower menu rail (`~140px`). Award rows keep their alternating layout. |
| Desktop (>1024px) | Per Figma: sticky left rail (`178px`) + content (`856px`), gap `80px`, max-width `1152px`. |

---

## Analytics Events (Optional)

| Event | Trigger | Properties |
|-------|---------|------------|
| `screen_view` | On mount | `{ screen: "awards-information", hash }` |
| `awards_menu_click` | Click left-rail menu | `{ slug }` |
| `awards_section_view` | Section enters viewport via IntersectionObserver | `{ slug }` |
| `kudos_promo_cta_click` | "Chi tiết" click in Kudos block | `{ from: "awards-information" }` |

---

## Design Tokens

Visual tokens (colors, fonts, spacing) are resolved at implementation time via `query_section` / `get_node`. Notable values observable from the overview pass that affect *behavior*:

- Active menu variant uses componentId `186:1501` (underline + text-shadow glow). Inactive variant uses `186:1433`.
- Award card variants come from set `214:2647` (`214:2554` left-image, `214:2646` right-image).
- Sun* Kudos promo node is a shared component instance (`335:11943`) — visual sync with Homepage is automatic if the same instance is rendered.

---

## Implementation Notes

### Dependencies
- Shared layout: re-use the Header + Footer organisms already implemented for Homepage SAA
- Routing: hash anchors need scroll-margin offset for the sticky header
- Asset: a single shared "Award medal" image asset is reused across all 6 categories (componentId `81:2443`)

### Special Considerations
- **Catalogue order is fixed**: Top Talent → Top Project → Top Project Leader → Best Manager → Signature 2025 Creator → MVP. Backend ordering must mirror this; if it doesn't, the FE re-orders client-side by a known `slug` whitelist
- **D.5 Signature 2025 Creator** has 7 sub-rows in the content frame (vs 5 for the rest) — leave room in the renderer for an "extra notes" block
- **Hash routing on mount**: implement after `awardsLoading=false` to avoid scrolling to a not-yet-rendered anchor
- **Active state mirroring**: avoid scroll-listener jank by relying on `IntersectionObserver` with a `~30% root margin` rather than `scroll` events
- **i18n**: award `description` and `judgingNotes` are long Vietnamese strings; treat them as i18n resources rather than embedding into source

---

## Analysis Metadata

| Property | Value |
|----------|-------|
| Analyzed By | Screen Flow Discovery |
| Analysis Date | 2026-05-11 |
| Needs Deep Analysis | No (overview + key sub-sections inspected) |
| Confidence Score | High |

### Next Steps
- [ ] Run `momorph.specs` for the Awards Information page to capture per-section behavior + validation
- [ ] Run `momorph.apispecs` to define `/awards` contract (slug, name, description, medalImageUrl, prizeCount, judgingNotes, displayOrder)
- [ ] Confirm the 6 slugs and their stability (used in hash routing and Homepage card targets)
- [ ] Confirm whether "Best Manager" copy is sourced from D.4 (the frame is named "Thông tin giải" but mapped to Best Manager position)
- [ ] Confirm shared header/footer extraction strategy with the Homepage implementation
