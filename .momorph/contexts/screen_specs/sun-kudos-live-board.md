# Screen: Sun* Kudos - Live board

## Screen Info

| Property | Value |
|----------|-------|
| **Figma Frame ID** | MaZUn5xHXZ (node 2940:13431) |
| **Figma Link** | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2940-13431 |
| **Screen Group** | Authenticated (auth-required; unauthenticated visitors redirected to `/login` per the same gate as Awards Information / test case ID-1) |
| **Status** | discovered |
| **Discovered At** | 2026-05-11 |
| **Last Updated** | 2026-05-11 |

---

## Description

Sun* Kudos Live board — the **public-facing landing page for the Sun* Kudos campaign** (Hệ thống ghi nhận và cảm ơn). It is the target of every "Sun* Kudos" header/footer nav link, every Homepage hero "ABOUT KUDOS" CTA, and the "Chi tiết" CTA inside the shared `D1_Sunkudos` promo block (used on Homepage SAA *and* Awards Information). The page surfaces four major panels under the shared Header / Footer:

1. **A_KV Kudos** — hero block with the campaign slogan "Hệ thống ghi nhận và cảm ơn" + the giant KUDOS wordmark/logo
2. **Button chuc nang** — two pill CTAs side-by-side:
   - "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?" (compose / write Kudos — primary CTA, opens the Viết Kudo flow)
   - "Tìm kiếm profile Sunner" (search Sunners — opens search experience)
3. **B_Highlight** ("HIGHLIGHT KUDOS") — featured Kudos posts in a horizontal carousel with prev / "2/5" pagination / next controls
4. **B.7_Spotlight** ("SPOTLIGHT BOARD") — a pannable / zoomable "388 KUDOS" map of Sunner names with a real-time activity ticker ("08:30PM Nguyễn Bá Chức đã nhận được một Kudos mới") and an inline "Tìm kiếm sunner" search input
5. **C_All kudos** ("ALL KUDOS") — two-column body:
   - Left: scrolling feed of **KUDO Post cards** (sender → receiver heading, timestamp, hashtag chips, content card, attached images, hashtag/about row, hearts + "Copy link" button)
   - Right (D_Thống menu phải): sticky stats panel — kudos received, kudos sent, hearts, secret boxes opened, secret boxes unopened, "Mở quà" button — and a "10 SUNNER nhận quà" leaderboard

The screen reuses the same shared **Header** (logo / About SAA 2025 / Awards Information / Sun* Kudos [active] / language / 🔔 / 👤) and **Footer** as Homepage SAA and Awards Information; the active nav state for "Sun* Kudos" uses the `186:1501` variant (underline + glow), matching how Awards Information highlights its own nav entry.

---

## Navigation Analysis

### Incoming Navigations (From)

| Source Screen | Trigger | Condition |
|---------------|---------|-----------|
| Homepage SAA | Header button "Sun* Kudos" | Always available (active nav highlights on Kudos page) |
| Homepage SAA | Footer button "Sun* Kudos" | Always available |
| Homepage SAA | Hero CTA "ABOUT KUDOS" | Always available |
| Homepage SAA | Kudos promo block "Chi tiết" (mms_D1_Sunkudos) | Always available |
| Hệ thống giải (Awards Information) | Header "Sun* Kudos" nav | Always available |
| Hệ thống giải (Awards Information) | Footer "Sun* Kudos" nav | Always available |
| Hệ thống giải (Awards Information) | Kudos promo block "Chi tiết" (D1_Sunkudos) | Always available |
| Direct URL | `/kudos` (deep link) | Auth required; unauthenticated → redirect to `/login` |
| Floating-widget "Write Kudos" (Homepage) | Quick action button | Authenticated only — TBD whether the widget opens the page or a modal |

### Outgoing Navigations (To)

| Target Screen | Trigger Element | Node ID | Confidence | Notes |
|---------------|-----------------|---------|------------|-------|
| Viết Kudo (compose Kudos flow, screen `ihQ26W78P2`) | Primary CTA "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?" | 2940:13449 | High | Primary write-Kudos entry point |
| Search Sunner (TBD — likely `Dropdown search user` / search overlay) | CTA "Tìm kiếm profile Sunner" | 2940:13450 | High | Sister search input also exists inside B.7 Spotlight (2940:14833) |
| Search Sunner | Spotlight inline search "Tìm kiếm sunner" | 2940:14833 | High | Same component (186:2757) as the top search CTA |
| Self (B_Highlight carousel page) | "B.5.1_Button lùi" / prev | 2940:13472 | High | Local pagination, no route change ("2/5") |
| Self (B_Highlight carousel page) | "B.5.3_Button tiến" / next | 2940:13474 | High | Local pagination |
| Self (Spotlight pan/zoom) | "B.7.2_Pan zoom" canvas | 3007:17479 | Medium | Interactive pan + zoom over the SPOTLIGHT BOARD; no route change |
| View Kudo (screen `onDIohs2bS`) | Click a KUDO Post card body / "about link" | I3127:21871;256:5158 (and siblings on C.5–C.7) | Medium | Card → detail view (or expanded modal). Confirm with product. |
| Profile người khác (screen `w4WUvsJ9KI`) | Click sender / receiver avatar/name in a KUDO Post | I3127:21871;256:4858 / I3127:21871;256:4860 | Medium | Standard "click avatar → profile" pattern |
| Profile người khác / Profile bản thân | Click a Sunner name in the Spotlight map (e.g. "Đỗ hoàng Hiệp") | TEXT nodes under 2940:14174 | Low | Pattern-based; confirm during specify pass |
| Hashtag filter result (TBD — see `Dropdown Hashtag filter`) | Click `#hashtag` chip on a KUDO Post | I3127:21871;2234:33038 / 256:5158 | Medium | Likely opens a filtered Kudos feed; confirm route |
| Open secret box / Chúc mừng (gift-box flows) | "D.1.8_Button mở quà" | 2940:13497 | High | Triggers the secret-box opening sequence (frames `J3-4YFIpMM`, `_YLVd7Ij6e`, `SOzErYSp_S`, etc.) |
| Profile người khác | Click any of the 10 leaderboard entries in "D.3_10 SUNNER nhận quà" | 2940:13510 | Medium | Standard leaderboard → profile link |
| (Clipboard copy — no navigation) | "C.4.2_Copy link button" on each KUDO Post | I3127:21871;256:5216 | High | Copies the deep-link to the Kudo; no route change |
| (Heart toggle — no navigation) | "C.4.1_Hearts" on each KUDO Post | I3127:21871;256:5175 | High | Like/unlike a Kudo |
| Homepage SAA | Header logo / "About SAA 2025" nav | I2940:13433;178:1033 / I2940:13433;186:1579 | High | Standard shared-header behavior |
| Hệ thống giải (Awards Information) | Header "Awards Information" nav | I2940:13433;186:1587 | High | Standard shared-header behavior |
| Language menu (Dropdown-ngôn ngữ, `hUyaaugye2`) | Header language toggle | I2940:13433;186:1696 | High | Re-renders page |
| Notification panel (TBD) | Header bell icon | I2940:13433;186:2101 | High | Auth required (same as Homepage / Awards) |
| Dropdown-profile (`z4sCl3_Qtk`) / Dropdown-profile Admin (`54rekaCHG1`) | Header account icon | I2940:13433;186:1597 | High | Auth required; admin variant for role=admin |
| Homepage SAA | Footer logo / "About SAA 2025" | I2940:13522;342:1408 / I2940:13522;342:1409 | High | Standard shared-footer behavior |
| Hệ thống giải (Awards Information) | Footer "Awards Information" | I2940:13522;342:1409 | High | Standard shared-footer behavior |
| Tiêu chuẩn chung (TBD) | Footer "Tiêu chuẩn chung" | I2940:13522;342:1409 | Medium | Footer-only link |

### Navigation Rules

- **Back behavior**: Standard browser back
- **Deep link support**: Yes — `/kudos` (matches the route already wired into Homepage / Awards). Hashtag filters and Kudo detail links are anticipated (`/kudos?hashtag=…`, `/kudos/:id`); to be confirmed in `momorph.specify` / `momorph.apispecs`.
- **Auth required**: **Yes** — unauthenticated visitors are redirected to `/login` (test case ID-1 gate, same model as Awards Information). Header notification + account controls follow the same auth gating.
- **Active nav state**: Header highlights the "Sun* Kudos" button using the `186:1501` variant (underline + glow), as observed in the Figma overview.
- **Carousel pagination**: Highlight Kudos carousel is intra-page only (`B.5_slide` shows `2/5`). No URL change on next/prev.
- **Pan/zoom**: Spotlight board canvas (`B.7.2_Pan zoom`) is intra-page only. Pan/zoom does not change the URL.

---

## Component Schema

### Layout Structure

```
┌────────────────────────────────────────────────────────────────┐
│ HEADER (shared — same as Homepage / Awards)                     │
│ [Logo] [About SAA 2025] [Awards Information] [Sun* Kudos•]      │
│                                  [VN ▾] [🔔•] [👤]              │
├────────────────────────────────────────────────────────────────┤
│ A_KV Kudos (hero)                                               │
│   Hệ thống ghi nhận và cảm ơn                                   │
│   ░░KUDOS░░ (wordmark + logomark)                               │
├────────────────────────────────────────────────────────────────┤
│ Button chuc nang                                                │
│ ┌─────────────────────────────────────────┐ ┌────────────────┐  │
│ │ ✎  Hôm nay, bạn muốn gửi lời cảm ơn ... │ │ 🔍 Tìm kiếm    │  │
│ │   (Write Kudo CTA)                       │ │   profile Sun. │  │
│ └─────────────────────────────────────────┘ └────────────────┘  │
├────────────────────────────────────────────────────────────────┤
│ B_Highlight  · "HIGHLIGHT KUDOS"                                │
│  ◀  [ Featured Kudo card ]   2/5   ▶                            │
├────────────────────────────────────────────────────────────────┤
│ B.7_Spotlight · "SPOTLIGHT BOARD"                               │
│  388 KUDOS                                  [🔍 Tìm kiếm sunner]│
│  ▒▒▒▒ Pan + zoom map of Sunner names  ▒▒▒▒                      │
│  Activity ticker: "08:30PM … đã nhận được một Kudos mới"        │
├────────────────────────────────────────────────────────────────┤
│ C_All kudos · "ALL KUDOS"                                       │
│ ┌────────────────────────────────┐  ┌────────────────────────┐  │
│ │ Feed (C.2_Danh sách lời cảm ơn) │  │ D_Thống menu phải      │  │
│ │                                 │  │ (sticky right rail)    │  │
│ │ ┌─ KUDO Post (C.3) ─────────┐   │  │ ┌─ D.1 Thống kê ─────┐  │  │
│ │ │ [Sender]  →  [Receiver]   │   │  │ │ Kudos nhận: ##     │  │  │
│ │ │ 10:00 - 10/30/2025         │   │  │ │ Kudos gửi: ##      │  │  │
│ │ │ #hashtag #hashtag          │   │  │ │ Số tim: ##         │  │  │
│ │ │ "Lời cảm ơn..."            │   │  │ │ ───                │  │  │
│ │ │ [img] [img] [img] [img]    │   │  │ │ Secret box mở: ##  │  │  │
│ │ │ ♥ 12   [ Copy link ]       │   │  │ │ Secret box ?: ##   │  │  │
│ │ └────────────────────────────┘   │  │ │ [  Mở quà  ]       │  │  │
│ │ ┌─ KUDO Post (C.5) ──────────┐   │  │ └────────────────────┘  │  │
│ │ │ ...                         │   │  │ ┌─ D.3 Top 10 ──────┐  │  │
│ │ └────────────────────────────┘   │  │ │ #1 ...             │  │  │
│ │ ┌─ KUDO Post (C.6) ──────────┐   │  │ │ #2 ...             │  │  │
│ │ │ ...                         │   │  │ │ ...               │  │  │
│ │ └────────────────────────────┘   │  │ │ #10 ...            │  │  │
│ │ ┌─ KUDO Post (C.7) ──────────┐   │  │ └────────────────────┘  │  │
│ │ │ ...                         │   │  │                        │  │
│ │ └────────────────────────────┘   │  │                        │  │
│ └────────────────────────────────┘  └────────────────────────┘  │
├────────────────────────────────────────────────────────────────┤
│ FOOTER (shared — Bản quyền thuộc về Sun* © 2025)                │
└────────────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
Sun* Kudos - Live board (2940:13431)
├── Keyvisual (INSTANCE 2940:13432 — componentId 1210:12613)
│   ├── MM_MEDIA_KV Background (RECTANGLE)
│   └── Cover (RECTANGLE)
├── Header (INSTANCE 2940:13433 — componentId 186:1602; shared)
│   ├── Logo (178:1033)
│   ├── Primary nav (About SAA / Awards Info / Sun* Kudos• — active variant 186:1501)
│   └── Frame 482 (Language 186:1696, Notification 186:2101, User 186:1597)
├── Bìa (FRAME 2940:13434)
│   ├── Frame 532 (2940:13435)
│   │   ├── Frame 487 → A_KV Kudos (2940:13437)
│   │   │   ├── "Hệ thống ghi nhận và cảm ơn" (TEXT 2940:13439)
│   │   │   └── MM_MEDIA_Kudos logo (GROUP 2940:13440 — KUDOS wordmark)
│   │   ├── Button chuc nang (FRAME 2940:13448)
│   │   │   ├── A.1_Button ghi nhận (INSTANCE 2940:13449 — componentId 186:2757; primary CTA)
│   │   │   └── Tìm kiếm sunner (INSTANCE 2940:13450 — componentId 186:2757; search CTA)
│   │   └── B_Highlight (FRAME 2940:13451)
│   │       ├── B.1_header (FRAME 2940:13452 — "HIGHLIGHT KUDOS")
│   │       ├── B.2_HIGHLIGHT KUDOS (GROUP 2940:13461 — featured card)
│   │       └── B.5_slide (FRAME 2940:13471)
│   │           ├── B.5.1_Button lùi (INSTANCE 2940:13472 — componentId 186:1425)
│   │           ├── B.5.2_số trang (TEXT 2940:13473 — "2/5")
│   │           └── B.5.3_Button tiến (INSTANCE 2940:13474 — componentId 186:1425)
│   ├── Frame 552 (2940:14170 — Spotlight band)
│   │   ├── Rectangle 60 (2940:14169 — black panel bg)
│   │   ├── B.6_Header Giải thưởng (FRAME 2940:13476 — "Sun* Annual Awards 2025" + subtitle "SPOTLIGHT BOARD")
│   │   └── B.7_Spotlight (FRAME 2940:14174)
│   │       ├── image 24 / image 25 / Root further mo rong 1 (RECTANGLE — decorative bg)
│   │       ├── B.7.1_388 KUDOS (TEXT 3007:17482)
│   │       ├── B.7.2_Pan zoom (FRAME 3007:17479 — interactive canvas)
│   │       ├── B.7.3_Tìm kiếm sunner (INSTANCE 2940:14833 — componentId 186:2757; inline search)
│   │       ├── Repeated Sunner-name TEXT nodes (Đỗ hoàng Hiệp, Dương thúy An, Mai phương Thúy, Lê Kiều Trang, Nguyễn Văn Quy, Nguyễn Bá Chức, Nguyễn Hoàng Linh, ...)
│   │       └── Activity ticker TEXT rows ("08:30PM … đã nhận được một Kudos mới")
│   ├── C_All kudos (FRAME 2940:13475)
│   │   ├── C.1_Header Giải thưởng (FRAME 2940:14221 — "Sun* Annual Awards 2025" + subtitle "ALL KUDOS")
│   │   └── Frame 502 (FRAME 2940:13481 — two-column)
│   │       ├── C.2_Danh sách lời cảm ơn (FRAME 2940:13482)
│   │       │   ├── C.3_KUDO Post (INSTANCE 3127:21871 — componentId 256:5231)
│   │       │   ├── C.5_KUDOpost (INSTANCE 3127:22053 — same componentId 256:5231)
│   │       │   ├── C.6_KUDOpost (INSTANCE 3127:22375 — same componentId 256:5231)
│   │       │   └── C.7_KUDOpost (INSTANCE 3127:22439 — same componentId 256:5231)
│   │       └── D_Thống menu phải (FRAME 2940:13488)
│   │           ├── D.1_Thống kê tổng quat (FRAME 2940:13489)
│   │           │   ├── D.1.2_Số kudos nhận được (INSTANCE 2940:13491 — componentId 256:6756)
│   │           │   ├── D.1.3_Số kudos đã gửi (INSTANCE 2940:13492 — componentId 256:6756)
│   │           │   ├── D.1.4_Số tim (FRAME 3241:14882)
│   │           │   ├── D.1.5_phân cách nội dung (RECTANGLE 2940:13494 — divider)
│   │           │   ├── D.1.6_Số secret box đã mở (INSTANCE 2940:13495 — componentId 256:6756)
│   │           │   ├── D.1.7_Số secret box chưa mở (INSTANCE 2940:13496 — componentId 256:6756)
│   │           │   └── D.1.8_Button mở quà (INSTANCE 2940:13497 — componentId 186:1567)
│   │           └── D.3_10 SUNNER nhận quà (FRAME 2940:13510)
└── Header cuối / Footer (INSTANCE 2940:13522 — componentId 342:1427; shared)
```

### Main Components

| Component | Type | Node ID | Description | Reusable |
|-----------|------|---------|-------------|----------|
| Header (mms_A1) | Organism | I2940:13433 | Same shared header as Homepage SAA / Awards Information | Yes (shared) |
| Kudos Hero (A_KV Kudos) | Organism | 2940:13437 | "Hệ thống ghi nhận và cảm ơn" tagline + KUDOS wordmark + logomark | No (page-specific) |
| Search/CTA pill button (186:2757) | Molecule | 186:2757 | Used 3× on this screen: write-Kudo CTA, top search, spotlight inline search | Yes |
| Highlight Kudos card | Organism | 2940:13461 | Featured Kudo (single card in B_Highlight carousel) | Yes (variants for different highlighted Kudos) |
| Slider controls (B.5_slide) | Molecule | 2940:13471 | Prev / page indicator "M/N" / Next | Yes |
| Spotlight Board (B.7_Spotlight) | Organism | 2940:14174 | "388 KUDOS" pan/zoom map + activity ticker + inline search | No (page-specific) |
| Pan/Zoom Canvas (B.7.2) | Molecule | 3007:17479 | Interactive viewport for the Sunner-name spotlight | No |
| Activity ticker row | Atom | 2940:14230 / 3004:1599x | Single-line entries: "HH:MMPM <Sunner> đã nhận được một Kudos mới" | Yes (repeated) |
| KUDO Post (C.3 / C.5–C.7) | Organism | 3127:21871 (componentId 256:5231) | Sender → Receiver header, time, hashtag chips, content card, image strip, hashtag/about row, hearts + "Copy link" | Yes (one component, 4 instances on this screen) |
| Sender / Receiver Info | Molecule | 256:4830 (set 2009:13867) | Avatar + name + role/department block | Yes |
| Hashtag chip row | Molecule | 2234:33038 | Inline hashtag chips for a Kudo | Yes |
| Image attachment strip | Molecule | I3127:21871;256:5176 | Up to 5 thumbnails per Kudo (C.3.6_Image đính kèm) | Yes |
| Hearts (like) control | Molecule | I3127:21871;256:5175 | Heart icon + count | Yes |
| Copy link button | Atom/Molecule | I3127:21871;256:5216 (componentId 186:1433) | Copies the Kudo deep-link to clipboard | Yes |
| Stats row (256:6756) | Molecule | 256:6756 | Label + numeric stat (used 5× in D.1) | Yes |
| Mở quà button | Atom | 2940:13497 (componentId 186:1567) | Primary yellow CTA to open the secret-box flow | Yes |
| Top 10 leaderboard (D.3) | Organism | 2940:13510 | Ranked list of 10 Sunners receiving prizes | No |
| Footer (mms_A2) | Organism | I2940:13522 | Same shared footer as Homepage / Awards Information | Yes (shared) |

---

## Form Fields (If Applicable)

No persistent form inputs on this screen. The page has two search-trigger CTAs ("Tìm kiếm profile Sunner" — top of page, and "Tìm kiếm sunner" — inline in Spotlight Board) that open a search experience (likely a dropdown/overlay such as `Dropdown search user admin` or a dedicated search modal). The composer form lives on the **Viết Kudo** screen (`ihQ26W78P2`), not here.

---

## API Mapping

### On Screen Load

| API | Method | Purpose | Response Usage |
|-----|--------|---------|----------------|
| `/users/me` | GET | Resolve auth state + role | Drive notification / account / admin affordances; populate D.1 stats key (`me.id`) |
| `/kudos/highlights` | GET (predicted) | Featured Kudos for the HIGHLIGHT KUDOS carousel | Render B.2 highlight cards + B.5 pagination ("2/5") |
| `/kudos/spotlight` | GET (predicted) | Aggregated count + names for the Spotlight Board (e.g., 388 KUDOS) | Render B.7.1 count, place name nodes inside B.7.2 Pan/zoom |
| `/kudos/activity` (or WebSocket / SSE) | GET (predicted) | Live activity feed shown in Spotlight ("HH:MMPM <Sunner> đã nhận được một Kudos mới") | Render the ticker rows; refresh on a real-time channel |
| `/kudos` | GET (predicted) | Paginated ALL KUDOS feed for C.2 | Render C.3 / C.5 / C.6 / C.7 KUDO Post cards (default sort = newest) |
| `/kudos/me/stats` | GET (predicted) | Per-user stats for the right rail | Populate D.1.2–D.1.7 (kudos received, sent, hearts, secret boxes opened/unopened) |
| `/users/leaderboard?prizeBoxes=true&limit=10` | GET (predicted) | Top 10 Sunners receiving prizes | Populate D.3 |
| `/event/config` | GET | Shared event datetime / live-stream link | Available to header CTAs (same as Homepage) |
| `/notifications/unread-count` | GET (auth only) | Bell badge | Same as Homepage / Awards |

### On User Action

| Action | API | Method | Request Body | Response |
|--------|-----|--------|--------------|----------|
| Click primary CTA "Hôm nay, bạn muốn gửi lời cảm ơn..." | — | — | Navigate to Viết Kudo (`/kudos/new` — TBD) | — |
| Click "Tìm kiếm profile Sunner" (top or inline) | `/users/search?q=` | GET (predicted) | — | Returns Sunner list for the dropdown; selecting a Sunner navigates to their profile |
| Click Spotlight Sunner name (on the Pan/zoom map) | — | — | Navigate to Profile người khác (`/users/:id`) | — |
| Click ◀ / ▶ on Highlight carousel | `/kudos/highlights?page=` | GET (optional) | — | If paginated server-side; otherwise client-only paginate over pre-fetched array |
| Click hashtag chip on a KUDO Post | `/kudos?hashtag=:tag` | GET (predicted) | — | Filtered Kudos feed |
| Click sender / receiver avatar/name on a KUDO Post | — | — | Navigate to Profile người khác (`/users/:id`) | — |
| Click heart on a KUDO Post | `/kudos/:id/likes` | POST / DELETE (predicted) | `{}` | Updated heart count |
| Click "Copy link" on a KUDO Post | — | — | Copy Kudo permalink to clipboard | — |
| Click KUDO Post body / "about link" | — | — | Navigate to View Kudo (`/kudos/:id` — TBD) | — |
| Click "D.1.8_Button mở quà" | `/secret-boxes/next` | POST (predicted) | — | Returns the next unopened secret box; transitions to the Open secret box flow (`J3-4YFIpMM` → `K-LuEblC08` → `SOzErYSp_S`) |
| Click leaderboard entry (D.3) | — | — | Navigate to Profile người khác (`/users/:id`) | — |
| Click header bell | `/notifications` | GET | — | Notification list (same as Homepage / Awards) |
| Click language toggle | `/users/me/preferences` | PATCH (optional) | `{locale}` | Persists locale; re-renders strings |
| Click "Sign out" (account menu) | `/auth/logout` | POST | — | Cleared session → redirect `/login` |

### Error Handling

| Error Code | Message | UI Action |
|------------|---------|-----------|
| 401 on any kudos endpoint | — | Auth gate triggered — redirect to `/login` |
| 500 / network on `/kudos` feed | "Không thể tải danh sách Kudos. Vui lòng thử lại." | Render retry block; header / footer stay visible |
| 500 / network on `/kudos/spotlight` | "Không thể tải bảng spotlight." | Show fallback ticker (empty) + retry on the Spotlight band |
| 500 / network on `/kudos/me/stats` | "Không tải được thống kê." | Render dashes ("—") in D.1 stats and a retry control |
| 409 (already liked) on heart | — | Reconcile local state with server count |
| 404 on KUDO Post detail | "Kudo không còn tồn tại." | Toast + remove card from feed |

---

## State Management

### Local State

| State | Type | Initial | Purpose |
|-------|------|---------|---------|
| `highlightsIndex` | number | 0 | Active card in the HIGHLIGHT KUDOS carousel |
| `feedPage` | number | 1 | Pagination cursor for `/kudos` |
| `feedLoading` | boolean | true | Skeleton state for C.2_Danh sách lời cảm ơn |
| `spotlightLoading` | boolean | true | Skeleton state for the Spotlight Board |
| `statsLoading` | boolean | true | Skeleton state for D.1 |
| `searchOpen` | boolean | false | Controls the search dropdown/overlay (shared with both search CTAs) |
| `searchQuery` | string | "" | Debounced query for `/users/search` |
| `spotlightTransform` | `{ x, y, scale }` | `{0, 0, 1}` | Pan/zoom transform on B.7.2 |

### Global State

| State | Store | Read/Write | Purpose |
|-------|-------|------------|---------|
| `user` | authStore | Read | Conditional rendering for notification / account / admin entries; key for stats |
| `locale` | i18nStore | Read | Picks language for static copy |
| `notificationsUnread` | notificationStore | Read | Bell badge count |
| `kudosFeedCache` | kudosStore | Read/Write | Optimistic updates for hearts; dedupe across page mounts |
| `liveActivity` | kudosLiveStore | Read/Write | Streamed activity ticker rows |

### Server cache

- `/kudos/highlights` — short cache (~1 min) and refresh on focus
- `/kudos` (feed) — paginated; cache per `page`. Invalidate on heart toggle (optimistic)
- `/kudos/me/stats` — invalidate after the user composes a Kudo or opens a secret box
- `/kudos/spotlight` + `/kudos/activity` — prefer WebSocket / SSE for live updates; HTTP fallback at ~30 s

---

## UI States

### Loading State
- Hero + CTAs render immediately (static)
- HIGHLIGHT KUDOS: shimmering placeholder card with "—/—" pagination
- SPOTLIGHT BOARD: faded background, "0 KUDOS" or dashed count, ticker rows hidden
- ALL KUDOS: 3–4 KUDO Post skeleton cards
- Right rail: dashed values in D.1 stats, leaderboard placeholders

### Error State
- Per-panel retry blocks (each main panel can fail independently — Highlight / Spotlight / Feed / Stats / Leaderboard)
- Network-wide failure: top-of-feed banner "Không thể tải nội dung. [Tải lại]"

### Success State
- All 4 panels populate; hearts and copy-link controls become interactive
- Live ticker streams in new rows at the top with subtle fade-in

### Empty State
- HIGHLIGHT KUDOS: hide the carousel + show "Chưa có Kudos nổi bật" placeholder
- ALL KUDOS feed empty: "Chưa có lời cảm ơn nào — hãy là người đầu tiên gửi Kudos!" + CTA to write a Kudo
- D.1 stats: zero values rendered normally (`0`), no special empty state
- D.3 leaderboard: hide section if fewer than 1 Sunner; otherwise render however many returned (up to 10)

---

## Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Heading order | `h1` = "Hệ thống ghi nhận và cảm ơn" (A_KV); `h2` per major panel (HIGHLIGHT KUDOS / SPOTLIGHT BOARD / ALL KUDOS) |
| Carousel | Prev / Next buttons get `aria-label`; live region announces "X / N" on change; allow keyboard arrows when focused |
| Pan/zoom canvas | Provide a screen-reader-friendly text alternative listing the 388 Sunner names; mouse/touch pan must have keyboard equivalents (or be marked `aria-hidden` with a fallback list) |
| Activity ticker | Mark as `aria-live="polite"` with throttled announcements (max 1 per 5 s) |
| Buttons | "Copy link" announces "Đã sao chép" via live region on success |
| Keyboard navigation | Tab order: Header → Hero CTAs → Highlight → Spotlight search → Feed cards → Right rail (Mở quà / leaderboard) → Footer |
| Color contrast | Verified at implementation time against project tokens |

---

## Responsive Behavior

| Breakpoint | Layout Changes |
|------------|----------------|
| Mobile (<768px) | Single column. CTAs stack full-width. Highlight carousel becomes swipeable. Spotlight reduces to a static-image fallback with separate "View map" CTA. ALL KUDOS feed stacks above the D rail (D rendered after feed). |
| Tablet (768–1024px) | Two-column resumes; D rail collapses to a narrower 280px and may un-stick if vertical space is tight. |
| Desktop (>1024px) | Per Figma: 1440px wide, content padding 144px, feed = 680px, D rail = 422px, gap = 80px. Right rail (D) sticks while the feed scrolls. |

---

## Analytics Events (Optional)

| Event | Trigger | Properties |
|-------|---------|------------|
| `screen_view` | On mount | `{ screen: "sun-kudos-live-board" }` |
| `write_kudo_cta_click` | Click primary CTA | `{ source: "header-cta" }` |
| `search_sunner_open` | Click any "Tìm kiếm sunner" CTA | `{ source: "header-cta" \| "spotlight" }` |
| `highlight_carousel_nav` | Prev / Next on B.5 | `{ direction, index }` |
| `spotlight_pan_zoom` | Interact with B.7.2 (debounced) | `{ scale }` |
| `kudo_card_view` | Card enters viewport | `{ kudoId }` |
| `kudo_like_toggle` | Heart click | `{ kudoId, liked }` |
| `kudo_copy_link` | Copy-link button | `{ kudoId }` |
| `secret_box_open_click` | D.1.8 Mở quà | `{ remaining }` |
| `leaderboard_click` | D.3 entry click | `{ userId, rank }` |

---

## Design Tokens

Visual tokens are resolved at implementation time via `query_section` / `get_node`. Notable values observable from the overview/section pass that affect *behavior*:

- KUDO Post card variants come from componentId `256:5231` (single component, repeated 4× as C.3 / C.5 / C.6 / C.7).
- Sender / receiver Info uses componentSet `2009:13867` (variants for different role/department layouts).
- Search/CTA pill is componentId `186:2757` (used 3× — write CTA, top search, spotlight search).
- Stats row uses componentId `256:6756` (5× in D.1).
- "Mở quà" button uses componentId `186:1567` (primary yellow CTA variant on background `#FFEA9E`).
- Page-wide background is `#00070C` (dark navy/black, matches Homepage / Awards).
- KUDO Post card background is `#FFF8E1` (cream).

---

## Implementation Notes

### Dependencies
- Shared layout: re-use the Header + Footer organisms already implemented for Homepage SAA / Awards Information.
- Routing: `/kudos` is already referenced by Homepage SAA + Awards Information promo CTAs. Confirm sub-routes (`/kudos/new`, `/kudos/:id`, `/kudos?hashtag=…`) during `momorph.specify`.
- Real-time: Spotlight ticker + Sunner-name updates likely require a WebSocket / SSE channel. Confirm with backend.
- Pan/zoom: a small dependency (e.g. `react-zoom-pan-pinch` or custom) for B.7.2.
- Asset: large background images for B.7 (image 24 / image 25 / Root further mo rong 1) — extract via media tools at implementation time.

### Special Considerations
- **Auth gate**: page must redirect unauthenticated visitors to `/login` (same model as Awards Information). Stats (D.1) and "Mở quà" require `me.id` — render the auth-only widgets behind `me ?` checks even though the route itself is auth-gated, so SSR/CSR transitions don't flash empty values.
- **Pan/zoom accessibility**: the SPOTLIGHT BOARD pan/zoom canvas must have a non-interactive text fallback for screen readers (the 388 names are present in the DOM but visually positioned arbitrarily).
- **Live updates**: throttle the activity ticker so it doesn't trigger excessive re-renders; cap visible rows to ~6 and crossfade older entries out.
- **KUDO Post component reuse**: C.3 is the canonical instance (descriptive names like "C.3.1_Thông tin người gửi"); C.5 / C.6 / C.7 are unrelabeled clones — when implementing, treat them as a single KudoPostCard.
- **Search overlay**: the top and spotlight "Tìm kiếm sunner" CTAs likely open the *same* overlay (`Dropdown search user`-style). Implement once and reuse.
- **Secret-box flow**: clicking "Mở quà" enters a multi-step flow with frames `J3-4YFIpMM` (chưa mở), `K-LuEblC08` (action bấm mở), `SOzErYSp_S` (Chúc mừng). Each of those screens should be discovered separately.
- **Mobile fallback for Spotlight**: pan/zoom on a small touch viewport is awkward; render a static thumbnail + "View map" CTA instead (see Responsive table).

---

## Analysis Metadata

| Property | Value |
|----------|-------|
| Analyzed By | Screen Flow Discovery |
| Analysis Date | 2026-05-11 |
| Needs Deep Analysis | No (overview + 4 key sub-sections inspected: hero, CTAs, feed, right rail) |
| Confidence Score | High (structure) / Medium (downstream targets — Viết Kudo, View Kudo, profile, secret-box, hashtag filter — all need to be discovered separately) |

### Next Steps
- [ ] Run `momorph.specs` for the Sun* Kudos Live board to capture per-panel behavior + validation
- [ ] Run `momorph.apispecs` to define the predicted endpoints (`/kudos`, `/kudos/highlights`, `/kudos/spotlight`, `/kudos/activity`, `/kudos/me/stats`, `/users/search`, `/users/leaderboard`, `/secret-boxes/next`)
- [ ] Discover **Viết Kudo** (`ihQ26W78P2`) — target of the primary write-Kudo CTA
- [ ] Discover **View Kudo** (`onDIohs2bS`) — target of KUDO Post card body / "about link"
- [ ] Discover **Profile bản thân** / **Profile người khác** (`3FoIx6ALVb` / `w4WUvsJ9KI`) — target of avatar/name clicks
- [ ] Discover **Open secret box** chain (`J3-4YFIpMM` → `K-LuEblC08` → `SOzErYSp_S`) — target of D.1.8 "Mở quà"
- [ ] Discover **Dropdown Hashtag filter** (`JWpsISMAaM`) and search dropdown (e.g. `BFf3J-wRPk`) — confirm whether they open here or on a dedicated page
- [ ] Confirm whether the activity ticker is WebSocket / SSE / polled HTTP with the backend team
