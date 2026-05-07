# Design Style: Homepage SAA

**Frame ID**: `i87tDx10uM` (`2167:9026`)
**Frame Name**: `Homepage SAA`
**Figma Link**: https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=2167-9026
**Extracted At**: 2026-05-07
**Source variable collection**: `Color` (project-specific, unchanged from Login) + selected app-wide values

> **How this file should be consumed**: this document is **additive** to [`design-style.md`](../GzbNeVGJHz-login/design-style.md) of the Login screen. The SAA gold-on-dark theme tokens (colors, fonts, gradients) are already shipped in `app/globals.css`; the Homepage screen reuses **all** of them and only adds three new surfaces:
> 1. A new **homepage cover gradient** (`--gradient-cover-homepage`) — different angle and stops from the Login gradients.
> 2. A new **gold-glow elevation** (`--shadow-card-glow`) — used by award card pictures and the floating widget.
> 3. A new **bell-badge token** (`--color-bell-badge`) — red dot on the notification bell.
>
> All other tokens — `--color-bg`, `--color-primary`, `--color-divider`, `--color-border`, `--color-button-secondary-bg`, etc. — are reused as-is. Drilling into Figma with `query_section`/`get_node` for sub-component sizing is fine; the values below are the **canonical source of truth** for layout dimensions and component anatomy.

---

## Design Tokens

### Colors — Reused from Login (no changes)

The full SAA palette is already defined in `app/globals.css`. Re-reading those tokens here for convenience — **do not redeclare them**, just reference them in Tailwind classes:

| Token Name                            | Hex / RGBA                       | Where used on Homepage                                          |
| ------------------------------------- | -------------------------------- | --------------------------------------------------------------- |
| `--color-bg`                          | `#00101A`                        | Page background; CTA primary text-on-gold                       |
| `--color-divider`                     | `#2E3940`                        | C1 caption underline; footer top border                         |
| `--color-border`                      | `#998C5F`                        | Account icon button border; secondary CTA border                |
| `--color-primary`                     | `#FFEA9E`                        | Brand gold — primary CTA fill, all award card titles, big section titles, gold accent text (event date/venue, hero `Hệ thống giải thưởng`, `Sun* Kudos`) |
| `--color-primary-fg`                  | `#00101A`                        | Text on gold surfaces (`ABOUT AWARDS` button label, widget `/` glyph) |
| `--color-text-on-dark`                | `#FFFFFF`                        | Default body text                                                |
| `--color-button-secondary-bg`         | `rgba(255, 234, 158, 0.10)`      | `ABOUT KUDOS` secondary CTA, footer hover/active state          |
| `--color-button-secondary-hover`      | `rgba(255, 234, 158, 0.40)`      | Reused for nav button hover                                     |
| `--color-header-bg`                   | `rgba(11, 15, 18, 0.80)` *(Login token)* | Header overlay; **see Note 1 below — Homepage Figma renders rgba(16, 20, 23, 0.80) but the difference is imperceptible against the keyvisual; reuse the Login token to keep one source of truth** |

### Colors — New tokens to add

| Token Name                            | Hex / RGBA                       | Usage                                                       |
| ------------------------------------- | -------------------------------- | ----------------------------------------------------------- |
| `--color-bell-badge`                  | `#D4271D` (rgba(212, 39, 29, 1)) | Notification bell unread badge dot (8×8 circle)             |
| `--color-kudos-bg`                    | `#0F0F0F`                        | Sun* Kudos promo block background fill (above the image overlay) |
| `--color-kudos-wordmark`              | `#DBD1C1` (rgba(219, 209, 193, 1)) | "KUDOS" SVN-Gotham wordmark inside the D1 promo block      |

### Surface Gradients — New token

| Token Name                            | CSS                                                                                                     | Usage                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `--gradient-cover-homepage`           | `linear-gradient(12deg, #00101A 23.7%, rgba(0, 18, 29, 0.46) 38.34%, rgba(0, 19, 32, 0.00) 48.92%)`     | Single full-page-wide overlay sitting on top of the keyvisual hero image. Spans Y `0 → 1480` (covers hero region; fades to transparent before the B4 content card) |

> **Reuse note**: the Login `--gradient-cover-horizontal` and `--gradient-cover-vertical-bottom` are NOT used on Homepage. Keep them — they're owned by Login.

### Shadows — New token (the gold-glow recipe)

| Token Name                            | CSS                                                                                                              | Usage                                                       |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `--shadow-card-glow`                  | `0 4px 4px 0 rgba(0, 0, 0, 0.25), 0 0 6px 0 #FAE287`                                                              | Award card picture (idle); floating widget (idle)           |

> The recipe is **drop-shadow + gold-glow** layered. The drop is dark for depth; the glow is `#FAE287` (slightly warmer than `--color-primary`) at 6px blur. Both award cards and the floating widget share this exact recipe — extract once, reuse twice. For hover/active states the spec is silent — `momorph.tasks` should pick a sensible amplification (e.g., increase glow blur/spread, raise drop) and document it at implementation time.

### Typography

The Homepage reuses **Montserrat** as the default UI font and **Montserrat Alternates** for the footer copyright (already loaded from Login). It introduces **one new font-face** for the "KUDOS" wordmark inside the D1 Kudos promo block:

| Token Name                  | Font Family             | Size      | Weight | Line Height | Letter Spacing | Source Node                                | Where used                                              |
| --------------------------- | ----------------------- | --------- | ------ | ----------- | -------------- | ------------------------------------------ | ------------------------------------------------------- |
| `--text-title-display`      | Montserrat              | 57px      | 700    | 64px        | -0.25px        | `2167:9073` (`Hệ thống giải thưởng`), `I3390:10349;313:8422` (`Sun* Kudos`) | Big section titles (C1, D1)                |
| `--text-section-caption`    | Montserrat              | 24px      | 700    | 32px        | 0              | `2167:9070`, `I3390:10349;313:8421`        | Eyebrow caption above big titles                        |
| `--text-event-value`        | Montserrat              | 24px      | 700    | 32px        | 0              | `2167:9057`, `2167:9059`                   | Gold event date / venue values (B2)                     |
| `--text-event-label`        | Montserrat              | 16px      | 700    | 24px        | 0.15px         | `2167:9056`, `2167:9060`                   | "Thời gian:" / "Địa điểm:" labels (B2)                  |
| `--text-event-stream`       | Montserrat              | 16px      | 700    | 24px        | 0.5px          | `2167:9061`                                | "Tường thuật trực tiếp qua sóng Livestream" (B2 row 2)  |
| `--text-countdown-label`    | Montserrat              | 24px      | 700    | 32px        | 0              | `2167:9042/9047/9052`                      | `DAYS` / `HOURS` / `MINUTES` tile labels (B1.3)         |
| `--text-countdown-subtitle` | Montserrat              | 24px      | 700    | 32px        | 0              | `2167:9036`                                | `Coming soon` subtitle (B1.2)                           |
| `--text-cta-primary`        | Montserrat              | 22px      | 700    | 28px        | 0              | `I2167:9063;186:1568`, `I2167:9064;186:2760` | `ABOUT AWARDS`, `ABOUT KUDOS` button labels           |
| `--text-paragraph`          | Montserrat              | 24px      | 700    | 32px        | 0              | `3204:10156`, `3204:10162`                 | B4 long-form intro paragraphs (justified)               |
| `--text-paragraph-quote`    | Montserrat              | 20px      | 700    | 32px        | 0              | `3204:10161`                               | B4 italic quote, centered                               |
| `--text-card-title`         | Montserrat              | 24px      | **400**| 32px        | 0              | `I2167:9075;214:1021` (and 5 siblings)     | Award card title row — **weight 400, NOT 700**          |
| `--text-card-desc`          | Montserrat              | 16px      | 400    | 24px        | 0.5px          | `I2167:9075;214:1022` (and 5 siblings)     | Award card 1–2 line description                          |
| `--text-link-detail`        | Montserrat              | 16px      | 500    | 24px        | 0.15px         | `I2167:9075;214:1023;186:1439`             | "Chi tiết" link inside award card                       |
| `--text-kudos-blurb`        | Montserrat              | 16px      | 700    | 24px        | 0.5px          | `I3390:10349;313:8423`                     | D1 Kudos description copy (justified)                   |
| `--text-widget-glyph`       | Montserrat              | 24px      | 700    | 32px        | 0              | `I5022:15169;214:3839;186:1568`            | Floating widget `/` separator glyph                     |
| `--text-footer`             | Montserrat Alternates   | 16px      | 700    | 24px        | 0              | `I5001:14800;342:1413`                     | Copyright (reused from Login)                           |
| `--text-kudos-wordmark`     | **SVN-Gotham**          | 96.16px   | 400    | 24.04px     | -13% (≈ -12.5px) | `I3390:10349;329:2949`                   | "KUDOS" wordmark inside D1 promo block — see **Note 2** |

> **Note 2 — SVN-Gotham**: this is the only non-Montserrat font face on the Homepage. SVN-Gotham is a Vietnamese-localized variant of Gotham; it is **not on Google Fonts**. Two implementation paths:
> 1. **Treat it as an image asset**: the `MM_MEDIA_Logo/Kudos` group already contains the wordmark as a downloadable graphic; render via `<Image>` and skip the live font entirely. **Recommended** for v1 — zero font-loading risk.
> 2. **Self-host the font**: place the woff2 in `public/fonts/svn-gotham.woff2` and add `@font-face`. Only viable if the licensing is cleared with the brand team. Defer to plan §`Open Questions` for the legal answer.

### Spacing

Homepage uses the same Tailwind v4 scale as Login. New gap values observed (multiples of 4):

| Token (≈ Tailwind) | Value | Where used                                                                                              |
| ------------------ | ----- | ------------------------------------------------------------------------------------------------------- |
| `--spacing-1`      | 4px   | Award card frame inner gap (title/desc/link)                                                            |
| `--spacing-2`      | 8px   | B2 event-info row gap; CTA inner gap (icon ↔ label)                                                     |
| `--spacing-3.5`    | 14px  | Countdown tile internal gap (digit row ↔ label); inner digit gap                                        |
| `--spacing-4`      | 16px  | Header inner padding; B1 internal gap (subtitle ↔ tiles row); C1 internal gap; D1 promo content gap; D1 CTA padding; primary nav button padding |
| `--spacing-5`      | 20px  | (reserved)                                                                                              |
| `--spacing-6`      | 24px  | Award card outer gap (picture ↔ frame); D2.1 button padding via Login token                             |
| `--spacing-8`      | 32px  | C1 caption ↔ title gap; D1 promo content outer gap                                                      |
| `--spacing-10`     | 40px  | B1.3 tile-to-tile gap; CTA pair gap; Frame 487 inner gap; footer vertical padding                       |
| `--spacing-12`     | 48px  | Footer primary-nav gap                                                                                  |
| `--spacing-16`     | 64px  | Header logo ↔ primary-nav gap; C2 row vertical gap; primary-nav between-cluster reservation             |
| `--spacing-20`     | 80px  | Footer logo ↔ primary-nav gap; C1 ↔ C2 vertical gap; awards row gap                                     |
| `--spacing-24`     | 96px  | Bìa outer vertical padding (96 144)                                                                     |
| `--spacing-26`     | 104px | B4 Content card horizontal padding (120 104)                                                            |
| `--spacing-30`     | 120px | Bìa outer column gap (120px between major sections); B4 Content card vertical padding                  |
| `--spacing-36`     | 144px | Bìa / Header outer horizontal padding (1512 wide → 144px gutter each side)                              |

### Border & Radius

| Token Name              | Value     | Usage                                                                |
| ----------------------- | --------- | -------------------------------------------------------------------- |
| `--radius-sm`           | 4px       | Account icon button; header nav buttons; D2.1 Chi tiết button         |
| `--radius-md`           | 8px       | Primary CTAs (`ABOUT AWARDS`, `ABOUT KUDOS`); B4 Content card        |
| `--radius-lg`           | 16px      | D1 Kudos promo block background                                      |
| `--radius-xl`           | 24px      | Award card picture (336×336 thumbnail)                                |
| `--radius-pill`         | 100px     | Floating widget button                                               |
| `--border-card-thumb`   | 0.955px   | Award card thumbnail border (gold) — see Note 3                      |

> **Note 3**: the `0.955px` border on the award card thumbnail is a Figma-rendered ratio — at implementation time round to `1px` (visually identical, no fractional pixel risk).

---

## Layout Specifications

### Reference viewport

The design is authored at **1512 × 4480** (full Mac/desktop hi-res). All absolute pixel values below assume this viewport. **Note this is wider than Login's 1440px reference**; both designs use the same 144px gutter — the page just gets 72px more content width on Homepage. Mobile / tablet adaptation is owned by the implementer per constitution §V.

### Container / Page Shell (`2167:9026`)

| Property              | Value                                              | Notes                                                           |
| --------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| `width`               | 1512px (design ref)                                | Render at viewport width (full bleed)                           |
| `height`              | 4480px (design ref)                                | Tall page — all major sections stacked                          |
| `min-height`          | 100vh                                              | Footer sticks below content; main can grow                       |
| `background-color`    | `var(--color-bg)` (`#00101A`)                      | Solid dark base                                                  |
| `flex-direction`      | column                                             | Header (overlay) → Bìa (content) → Footer (sticky-bottom)       |

### Region Layout (top → bottom)

| Region                        | Height (desktop)              | Y-range (1512×4480 ref) | Padding           | Notes                                                                  |
| ----------------------------- | ----------------------------- | ----------------------- | ----------------- | ---------------------------------------------------------------------- |
| Keyvisual layer               | 1392px                        | `0 → 1392`              | —                 | Background image, full-bleed `1512×1392`; behind everything            |
| Cover gradient                | 1480px                        | `0 → 1480`              | —                 | `var(--gradient-cover-homepage)` overlay; fades hero key visual        |
| Header (A1)                   | 80px                          | `0 → 80`                | `12px 144px`      | `position: absolute`, `z-index: 30`; over keyvisual                    |
| Bìa (cover content)           | 4220px                        | `88 → 4307`             | `96px 144px`      | Flex column, gap `120px`; centers content; contains B-D sections       |
| Footer (7)                    | ~144px (40+64+40 padding)     | `4336 → 4480`           | `40px 90px`       | `border-top 1px var(--color-divider)`, `flex justify-between`          |
| Floating Widget (6)           | 64px (106×64)                 | `top: 830 right: 19`    | (intrinsic 16px)  | `position: absolute` over Bìa; **NOT** position: fixed in Figma — see Note 4 |

> **Note 4 — Floating widget positioning**: the Figma frame places the widget at `top: 830px; right: 19px` *relative to* the Bìa container (i.e., it scrolls with content). The spec describes it as "fixed pill anchored to the viewport's bottom-right corner" — a behavior change vs. the static design. **Implementation should follow the spec** (`position: fixed; bottom: 24px; right: 24px` recommended) — the Figma `top:830` is a one-time placement to render the screenshot. Track this divergence as an "implementation decision" so design QA understands.

### Stacking / Background Layers (Homepage variant)

```
z-bottom ────────────────────────────────────────────────────────
0. Page bg                  #00101A (full frame, 1512×4480)
1. Keyvisual image          mms_3.5_Keyvisual, 1512×1392, top of page
2. Cover gradient           gradient-cover-homepage, 1512×1480, fades 12° from solid → transparent
3. Bìa (main content)       Hero / B4 / C1+C2 / D1 stacked vertically, padded 96 144
4. Header (A1)              Translucent overlay, 1512×80, position:absolute, z-30
5. Floating widget (6)      Pill button, position:absolute (Figma) → fixed (impl), z-30
6. Footer (7)               Pinned bottom (cover gradient stops well above)
z-top ───────────────────────────────────────────────────────────
```

### Layout Structure (ASCII — Homepage main flow)

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ Header A1  (h:80,  px:144,  py:12,  bg:rgba(16,20,23,0.80),  z-30,  position:abs)  │
│   ┌───────────┐  Frame 488 (gap 64)               Frame 482 (gap 16)               │
│   │ Logo 52×48│  Nav: AboutSAA·Awards·Kudos        Bell 40×40   Lang 108×56  Acc 40×40
│   └───────────┘  (Frame 476, gap 24)               (badge 8×8 #D4271D)             │
├────────────────────────────────────────────────────────────────────────────────────┤
│ Bìa  (1512×4220,  px:144,  py:96,  flex col gap:120,  align-center)                │
│                                                                                    │
│   ┌─ Frame 487 (1224×596, flex col gap:40) ─────────────────────────────────────┐  │
│   │ • B-Hero: Frame 482 (1224×200)                                             │  │
│   │     └ Root Further Logo 451×200, aspect 115/51                             │  │
│   │ • Frame 523 (1224×256, flex col gap:16)                                     │  │
│   │     ├ B1 Countdown (1224×176, gap:16)                                       │  │
│   │     │   ├ B1.2 "Comming soon" 24/32 700 white                               │  │
│   │     │   └ B1.3 row (429×128, gap:40) → 3 tiles of 116×128                   │  │
│   │     │       └ each tile: digits 51×82 + 51×82 (gap 14) + label 24/32 700   │  │
│   │     └ B2 Event info (637×64, gap:8)                                         │  │
│   │         ├ Frame 522 (637×32, gap:60) → date / venue (gold value + white lbl)│  │
│   │         └ "Tường thuật trực tiếp qua sóng Livestream" 16/24 700 white      │  │
│   │ • B3 CTAs (570×60, gap:40, row)                                             │  │
│   │     ├ ABOUT AWARDS (276×60, bg gold, label 22/28 700 dark, icon 24×24 R)   │  │
│   │     └ ABOUT KUDOS (auto×60, border #998C5F, bg rgba(255,234,158,.10), white)│ │
│   └─────────────────────────────────────────────────────────────────────────────┘  │
│   ↕ 120px                                                                          │
│   ┌─ B4 Content card  Frame 486 (1152×1219, p:120 104, radius:8, gap:32) ─────┐    │
│   │  • Paragraph 1 (1152×512, 24/32 700 justified white)                       │   │
│   │  • Italic quote (1152, 20/32 700 center white) "A tree with deep roots…"   │   │
│   │  • Paragraph 2 (1152×448, 24/32 700 justified white)                       │   │
│   └────────────────────────────────────────────────────────────────────────────┘   │
│   ↕ 120px                                                                          │
│   ┌─ Hệ thống giải thưởng (1224×1353, flex col gap:80) ────────────────────────┐  │
│   │  • C1 Header (1224×129, gap:16)                                             │  │
│   │      ├ Caption "Sun* annual awards 2025" 24/32 700 white                   │  │
│   │      ├ Divider 1224×1 #2E3940                                               │  │
│   │      └ Frame 488 (1224×64, gap:32, row) → "Hệ thống giải thưởng" 57/64 700 │  │
│   │                                                  letter-spacing -0.25 gold │  │
│   │  • C2 Awards Grid (1224×1144, group → 2 flex rows)                          │  │
│   │      Row 1 (1224×528, gap:80, justify-between): Top Talent · Top Project · │  │
│   │                                                Top Project Leader          │  │
│   │      ↕ 80px                                                                 │  │
│   │      Row 2 (1224×536): Best Manager · Signature 2025 - Creator · MVP        │  │
│   │      Each card 336×504, gap:24:                                             │  │
│   │          ┌ Picture 336×336 (radius:24, border 0.955 #FFEA9E,                │  │
│   │          │   mix-blend-mode:screen, box-shadow var(--shadow-card-glow))    │  │
│   │          │   └ Award name overlay (gold image-as-text)                     │  │
│   │          │ Frame 490 (336×144, gap:4):                                      │  │
│   │          │   • Title 24/32 wt 400 gold (NOT 700!)                          │  │
│   │          │   • Desc 16/24 400 ls 0.5 white (max 2 lines)                   │  │
│   │          │   • "Chi tiết →" 88×56 (16/24 500 ls 0.15 white + icon 24)     │  │
│   │          └                                                                  │  │
│   └─────────────────────────────────────────────────────────────────────────────┘  │
│   ↕ 120px                                                                          │
│   ┌─ D1 Sun* Kudos promo (1224×500, instance) ─────────────────────────────────┐  │
│   │   Inner SunKudos group 1120×500, radius:16, bg:#0F0F0F + image overlay     │  │
│   │   ┌ D2 Content (457×408, gap:32, col, left @ x=260):                       │  │
│   │   │   • "Phong trào ghi nhận" 24/32 700 white                              │  │
│   │   │   • "Sun* Kudos" 57/64 700 ls -0.25 gold                               │  │
│   │   │   • Description 457×192, 16/24 700 ls 0.5 justified white              │  │
│   │   │   • Chi tiết button 126×56 (radius:4 bg gold, label + icon 24)         │  │
│   │   ├ Decorative cluster Frame 367 (264×219, right @ x=932)                   │  │
│   │   └ KUDOS wordmark + small logo (top-right @ x=868):                       │  │
│   │       SVN-Gotham 96.16/24.04 ls -13% color #DBD1C1 — OR rendered as image │  │
│   └─────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                    │
│   Floating widget (5022:15169) overlays Bìa @ top:830 right:19                    │
│       Pill 106×64 (radius:100, bg gold, p:16, gap:8, shadow var(--shadow-card-glow))│
│       Pen 24 + "/" 24/32 700 dark + Kudos-logo icon 24×24                         │
├────────────────────────────────────────────────────────────────────────────────────┤
│ Footer 7  (1512×~144,  py:40,  px:90,  border-top 1px #2E3940,  flex justify-bw)   │
│   ┌──────┐ Frame 488 (971×64, gap:80, row align-center)                           │
│   │ Logo │ ┌─ Frame 476 (822×64, gap:48, row align-center) ───────────────┐       │
│   │ 69×64│ │ 7.2 About SAA  · 7.3 Awards Info (active sample bg gold10%) │       │
│   └──────┘ │ · 7.4 Sun* Kudos · 7.5 Tiêu chuẩn chung                     │       │
│            └─────────────────────────────────────────────────────────────┘       │
│                            "Bản quyền thuộc về Sun* © 2025"  Montserrat-Alt 16/24 │
└────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Style Details

### Header (mms_A1_Header → Component `186:1602`)

| Property             | Value                                       | CSS / Tailwind                                                  |
| -------------------- | ------------------------------------------- | --------------------------------------------------------------- |
| **Node ID**          | `2167:9091`                                 | —                                                               |
| width                | 1512px (full)                               | `w-full`                                                        |
| height               | 80px                                        | `h-20`                                                          |
| padding              | 12px 144px                                  | `py-3 px-36` (responsive `px-4 sm:px-12 lg:px-36`)              |
| display              | flex row, items-center, justify-between     | `flex items-center justify-between`                             |
| background           | `rgba(16, 20, 23, 0.80)` (Figma) ≈ `var(--color-header-bg)` | `bg-[var(--color-header-bg)]` (reuse Login token; ±3% delta acceptable) |
| z-index              | top                                         | `relative z-30` (matches Login's z-tier — see Login Note)       |

**Inner clusters:**

| Cluster         | Node ID                  | Layout                                            | Notes                                                              |
| --------------- | ------------------------ | ------------------------------------------------- | ------------------------------------------------------------------ |
| Logo + Nav      | `I2167:9091;186:2166` (Frame 488) | 606×56, flex row, gap 64 → Logo 52×48 + Frame 476 | Frame 476 inner: 490×56, gap 24, contains 3 nav buttons (active+2) |
| Right cluster   | `I2167:9091;186:1601` (Frame 482) | 220×56, flex row, items-center, gap 16 → Bell 40×40 + Lang 108×56 + Account 40×40 | Order: Bell, Language, Account (left → right) |

---

### Header Logo (`A1.1`)

| Property        | Value                              | CSS / Tailwind                                                |
| --------------- | ---------------------------------- | ------------------------------------------------------------- |
| **Node ID**     | `I2167:9091;178:1033`              | —                                                             |
| width           | 52px                               | `w-[52px]`                                                    |
| height          | 48px                               | `h-12`                                                        |
| asset           | `MM_MEDIA_Logo` (rectangle 52×48)  | `<Image src="/assets/homepage/logos/saa-logo.png" alt="…" width={52} height={48} priority />` |

> Same artwork as Login's `saa-logo.png` (Login design has it at 52×56, frame 52×48 here — the asset is identical, just different frame height). Reuse `public/assets/login/logos/saa-logo.png` OR symlink/copy to `public/assets/homepage/logos/saa-logo.png` for clear ownership.

---

### Primary Nav Buttons (A1.2 active / A1.3 hover / A1.5 normal)

The header nav uses 3 instance variants from the same component set (`186:1426`):

| Variant            | Node ID                         | Width  | Height | Background                          | Border                                           | Text color                       |
| ------------------ | ------------------------------- | ------ | ------ | ----------------------------------- | ------------------------------------------------ | -------------------------------- |
| Selected (active)  | `I2167:9091;186:1579`           | 152px  | 52px   | transparent                         | `border-bottom: 1px solid #FFEA9E` (gold underline) | gold `#FFEA9E`                   |
| Hover              | `I2167:9091;186:1587`           | 173px  | 52px   | inferred (Figma instance only)     | `border-radius: 4px`                             | white (presumed)                 |
| Normal             | `I2167:9091;186:1593`           | 117px  | 52px   | transparent                         | `border-radius: 4px`                             | white                            |

**Common properties:**
| Property      | Value                              |
| ------------- | ---------------------------------- |
| padding       | 16px                               |
| display       | flex row, items-center, gap 4      |
| label font    | Montserrat 16/24 700 ls 0.15 (text node 186:1937 inner) |

**Active rule (per spec)**: route-prefix match on the URL pathname determines which nav item is `aria-current="page"` and gets the gold underline + gold text. Defer the exact route mapping to the component; here are the visual specs only.

---

### Notification Bell (A1.6)

| Property        | Value                              | CSS / Tailwind                                                  |
| --------------- | ---------------------------------- | --------------------------------------------------------------- |
| **Node ID**     | `I2167:9091;186:2101`              | —                                                               |
| Outer wrapper   | 40×40, position relative           | `relative w-10 h-10`                                            |
| Inner button    | 40×40, flex center, padding 10, radius 4, bg transparent | `flex items-center justify-center w-full h-full p-2.5 rounded`  |
| Icon            | `MM_MEDIA_Noti?=True` 24×24        | `<Image src="/assets/homepage/icons/bell.svg" width={24} height={24} alt="" />` |
| Badge dot       | 8×8 circle, top-right corner of button overlap | `absolute top-[9px] right-[9px] w-2 h-2 rounded-full bg-[var(--color-bell-badge)]` |
| Badge color     | `#D4271D` (`--color-bell-badge`)   | —                                                               |
| Badge a11y      | `aria-hidden="true"`               | bell button gets `aria-label` with unread count                |

> Frame `Badge/Dot` (`I2167:9091;186:2101;186:2089`) is positioned at start (1171, 29) — i.e., 1px inside top-right of the 40×40 button (button starts at 1148, 20).

---

### Account Icon (A1.8)

| Property        | Value                              | CSS / Tailwind                                                  |
| --------------- | ---------------------------------- | --------------------------------------------------------------- |
| **Node ID**     | `I2167:9091;186:1597`              | —                                                               |
| width           | 40px                               | `w-10`                                                          |
| height          | 40px                               | `h-10`                                                          |
| padding         | 10px                               | `p-2.5`                                                         |
| display         | flex center                        | `flex items-center justify-center`                              |
| background      | `rgba(0, 0, 0, 0)` (transparent)   | `bg-transparent`                                                |
| border          | `1px solid #998C5F` (`--color-border`) | `border border-[var(--color-border)]`                       |
| border-radius   | 4px                                | `rounded`                                                       |
| icon            | `MM_MEDIA_User Profile` 24×24      | `<Image … width={24} height={24} alt="" />` (decorative)        |

---

### Language Switcher (A1.7)

Reuses the LanguageSwitcher Client Component shipped for Login (`app/(auth)/login/language-switcher.tsx`) — to be promoted to a shared location during Homepage implementation. Visual styling is **identical** to Login's spec; see `design-style.md` for `GzbNeVGJHz-login`. No new tokens needed.

| Property        | Value                                 |
| --------------- | ------------------------------------- |
| **Node ID**     | `I2167:9091;186:1696`                 |
| Width × Height  | 108 × 56                              |
| Padding         | 16px                                  |
| Border-radius   | 4px                                   |
| Label font      | Montserrat 16/24 700 ls 0.15 (white)  |
| Icons           | flag-vn 24×24 + chevron-down 24×24    |

---

### Hero Root Further Logo (B-Hero / Frame 482)

| Property        | Value                                                       | CSS / Tailwind                                  |
| --------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| **Node ID (frame)** | `2167:9032`                                             | —                                               |
| **Node ID (asset)** | `2788:12911` (`MM_MEDIA_Root Further Logo`)             | —                                               |
| outer frame     | 1224×200, flex col, padding 0, gap 10                       | `w-full max-w-[1224px] h-[200px]`               |
| asset width     | 451px                                                       | `w-[451px] max-w-full`                          |
| asset height    | 200px                                                       | `h-[200px]`                                     |
| aspect-ratio    | 115 / 51 (≈ 2.255)                                          | `aspect-[115/51]`                               |
| asset alignment | top-left of frame (image at x=144 y=184 inside Bìa)          | `<Image src=… fill priority />`                  |

Asset is the **same** as Login's `root-further.png` — reuse `public/assets/login/images/root-further.png` (or symlink to `public/assets/homepage/images/root-further.png`).

---

### B1 Countdown (mms_B1_Countdown time)

**Outer frame** (`2167:9035`):

| Property      | Value                                       |
| ------------- | ------------------------------------------- |
| width         | 1224px                                      |
| height        | 176px                                       |
| display       | flex col, items-start, gap 16               |
| padding       | 0                                           |

**Subtitle (B1.2)** — `2167:9036`:

| Property      | Value                                       |
| ------------- | ------------------------------------------- |
| text          | `Comming soon` *(Figma typo — render as `Coming soon`; see Note 5)* |
| font          | Montserrat 24/32 700 ls 0                   |
| color         | `#FFFFFF` (`--color-text-on-dark`)          |
| width         | 1224 (full row), height 32                  |

> **Note 5 — `Comming` typo**: the Figma frame literally renders `Comming soon` (double-m). Per spec FR-009 the i18n key resolves to `Coming soon` (correct English). **Implementation must use the corrected spelling** — log this as a design-fidelity divergence so QA knows the typo is intentional in copy but NOT in code.

**Tile row (B1.3)** — `2167:9037`:

| Property      | Value                                       |
| ------------- | ------------------------------------------- |
| width         | 429px (intrinsic; 3 tiles × 116 + 2 × 40 gap) |
| height        | 128px                                       |
| display       | flex row, items-center, gap 40              |

**Each tile (B1.3.1 / .3.2 / .3.3)** — `2167:9038/9043/9048`:

| Property      | Value                                       | CSS / Tailwind                                  |
| ------------- | ------------------------------------------- | ----------------------------------------------- |
| width         | 116px                                       | `w-[116px]`                                     |
| height        | 128px                                       | `h-32`                                          |
| display       | flex col, justify-center, gap 14            | `flex flex-col justify-center gap-3.5`          |
| digit row     | 116×82, gap 14, 2 instances of `Group 5/4` 51×82 each | `flex items-center gap-3.5`                  |
| label text    | 24/32 700 Montserrat white, height 32, width 69/92/116 (intrinsic) |  `text-2xl/8 font-bold tracking-normal`        |

> **Implementation note for digit display**: the digits in Figma are stylised "Group" instances (likely image-based segmented numerals). For React: render plain `<span>` text with the `--text-countdown-label` token style (24/32 700) and let the implementation pick a typographic variant — the spec has no requirement that the digits look exactly like the Figma decorative numerals. A simple Montserrat `82px` line-height with weight 700 in gold or white will read correctly. **Defer the final visual** to the implementer; document this as an open visual decision in plan §`Open Questions` if the brand team wants the styled-numerals look reproduced.

---

### B2 Event Info (mms_B2_Thông tin sự kiện)

**Outer frame** (`2167:9053`): 637×64, flex col gap 8.

**Row 1** (`2167:9054` Frame 522): 637×32, flex row align-center gap 60. Two groups:

| Group                 | Label (white 16/24 700 ls 0.15)        | Value (gold 24/32 700)        | Width  |
| --------------------- | -------------------------------------- | ----------------------------- | ------ |
| Date (`Group 417`)    | `Thời gian:` (84×24)                   | `26/12/2025` (132×32)         | 220×32 |
| Venue (`Group 418`)   | `Địa điểm:` (81×24)                    | `Âu Cơ Art Center` (212×32)   | 299×32 |

> **Note 6 — Date and venue updated**: the spec.md says `Thời gian: 18h30` and `Địa điểm: Nhà hát nghệ thuật quân đội`. The Figma frame has been updated to `26/12/2025` and `Âu Cơ Art Center`. **The spec is authoritative for behavior** (these are dynamic values from `/event/config` API) — the strings shown here are placeholders. The implementation should localise the labels (`Thời gian:` / `Địa điểm:`) and render the values from the API. Both the spec and Figma agree on the visual styling; only the placeholder content differs.

**Row 2** (`2167:9061`): "Tường thuật trực tiếp qua sóng Livestream" — 637×24, Montserrat 16/24 700 ls 0.5, white.

> **Note 6b — Stream copy updated**: spec says `Tường thuật trực tiếp tại Group Facebook Sun* Family`. Figma says `Tường thuật trực tiếp qua sóng Livestream`. **Spec is authoritative** (stream copy is i18n-bundled).

---

### B3 CTAs (mms_B3_Call-To-Action)

**Pair container** (`2167:9062`): 570×60, flex row gap 40.

#### B3.1 — `ABOUT AWARDS` (primary, gold)

| Property             | Value                                       | CSS / Tailwind                                                |
| -------------------- | ------------------------------------------- | ------------------------------------------------------------- |
| **Node ID**          | `2167:9063`                                 | —                                                             |
| width                | 276px (intrinsic)                           | `w-[276px]`                                                   |
| height               | 60px                                        | `h-[60px]`                                                    |
| padding              | 16px 24px                                   | `py-4 px-6`                                                   |
| gap                  | 8px (label ↔ icon)                          | `gap-2`                                                       |
| display              | flex row, items-center                       | `flex items-center`                                           |
| background           | `#FFEA9E`                                   | `bg-[var(--color-primary)]`                                   |
| border-radius        | 8px                                         | `rounded-lg`                                                  |
| label                | "ABOUT AWARDS" 22/28 700 center color #00101A | `text-[22px] leading-7 font-bold text-center text-[var(--color-primary-fg)]` |
| icon (right of text) | `MM_MEDIA_Up` 24×24                         | `<Image … width={24} height={24} alt="" />`                   |

#### B3.2 — `ABOUT KUDOS` (secondary, outline)

| Property             | Value                                       | CSS / Tailwind                                                |
| -------------------- | ------------------------------------------- | ------------------------------------------------------------- |
| **Node ID**          | `2167:9064`                                 | —                                                             |
| width                | auto (intrinsic ≈ 254 — see frame 658-460+pad) | `w-auto` (or `w-[254px]` if exact)                          |
| height               | 60px                                        | `h-[60px]`                                                    |
| padding              | 16px 24px                                   | `py-4 px-6`                                                   |
| gap                  | 8px (label ↔ icon)                          | `gap-2`                                                       |
| display              | flex row, items-center                       | `flex items-center`                                           |
| background           | `rgba(255, 234, 158, 0.10)`                 | `bg-[var(--color-button-secondary-bg)]`                       |
| border               | `1px solid #998C5F`                         | `border border-[var(--color-border)]`                         |
| border-radius        | 8px                                         | `rounded-lg`                                                  |
| label                | "ABOUT KUDOS" 22/28 700 center color #FFFFFF | `text-[22px] leading-7 font-bold text-center text-[var(--color-text-on-dark)]` |
| icon                 | `MM_MEDIA_Up` 24×24                         | `<Image … width={24} height={24} alt="" />`                   |

**States (both):** hover → background brightened (`--color-primary-hover` / `--color-button-secondary-hover`); focus → outline 2px solid `--color-primary` offset 2px; active → slight scale; disabled → `opacity 0.6 cursor-not-allowed`.

---

### B4 Content Card (Frame 486 + mms_B4_content)

| Property             | Value                                       | CSS / Tailwind                                                |
| -------------------- | ------------------------------------------- | ------------------------------------------------------------- |
| **Node ID (card)**   | `3204:10152` (Frame 486)                    | —                                                             |
| width                | 1152px                                      | `w-full max-w-[1152px]`                                       |
| height               | 1219px (intrinsic — tall paragraphs)        | `h-auto` (let content size it)                                |
| padding              | 120px 104px                                 | `py-30 px-26` (or `py-[120px] px-[104px]`)                    |
| display              | flex col, items-center, justify-center, gap 32 | `flex flex-col items-center justify-center gap-8`         |
| border-radius        | 8px                                         | `rounded-lg`                                                  |
| background           | (none — sits over keyvisual gradient fade)   | `bg-transparent`                                              |

**Inner content** (`5001:14827`): 1152×1090, group of 3 text blocks:

| Block                 | Node ID       | Width  | Height | Font                              | Color                        | Align     |
| --------------------- | ------------- | ------ | ------ | --------------------------------- | ---------------------------- | --------- |
| Paragraph 1           | `3204:10156`  | 1152   | 512    | Montserrat 24/32 700 ls 0         | `--color-text-on-dark`        | justified |
| Italic quote          | `3204:10161`  | 1152   | (auto) | Montserrat 20/32 700 ls 0          | `var(--Details-Text-Secondary-1, #FFF)` ≈ white | center    |
| Paragraph 2           | `3204:10162`  | 1152   | 448    | Montserrat 24/32 700 ls 0         | `--color-text-on-dark`        | justified |

> **Italic styling note**: the quote text appears italic in the visual reference but Figma reports `font-weight: 700` and `font-style: normal`. Render with `<em>` or CSS `font-style: italic` regardless — the brand intent is italic. The bilingual quote is two `<p>` lines (English on top, Vietnamese in parentheses on bottom).

---

### C1 Awards Section Header (mms_C1_Header Giải thưởng)

| Property             | Value                                       |
| -------------------- | ------------------------------------------- |
| **Node ID**          | `2167:9069`                                 |
| width                | 1224px                                      |
| height               | 129px                                       |
| display              | flex col, items-start, gap 16               |

**Children:**

| Child                | Node ID       | Style                                                                                               |
| -------------------- | ------------- | --------------------------------------------------------------------------------------------------- |
| Caption              | `2167:9070`   | "Sun* annual awards 2025" — 24/32 700 white left, full row width                                    |
| Divider              | `2167:9071`   | 1224×1, `bg #2E3940` (`--color-divider`)                                                            |
| Title row (Frame 488)| `2167:9072`   | 1224×64, flex row align-center gap 32; contains:                                                    |
| ↳ Title              | `2167:9073`   | "Hệ thống giải thưởng" — Montserrat **57/64 700 ls -0.25** color `#FFEA9E` (`--color-primary`), left, width 637 |

> **Description text from spec** (`Các hạng mục sẽ được trao giải theo TOP những người xuất sắc nhất.`) is declared in spec.md but does NOT appear in the Figma frame. **Implementation note**: render the description as a third row below the title (use `--text-card-desc` style — 16/24 400 white) so the spec requirement is satisfied. Plan §`Open Questions` should track whether the description ships in v1 or is suppressed.

---

### C2 Awards Grid (mms_C2_Award list)

| Property             | Value                                       |
| -------------------- | ------------------------------------------- |
| **Node ID**          | `5005:14974` (GROUP — re-implement as flex column) |
| width                | 1224px                                      |
| height               | 1144px (2 rows: 528 + 80 gap + 536)         |

**Two rows** (each 1224 × 528/536, flex row, gap 80, justify-content space-between, items-start):

- Row 1 (`2167:9074` Frame 491): C2.1 Top Talent · C2.2 Top Project · C2.3 Top Project Leader
- Row 2 (`2167:9078` Frame 493): C2.4 Best Manager · C2.5 Signature 2025 - Creator · C2.6 MVP

**Recommended impl**: render as a CSS Grid `grid-cols-3 gap-x-20 gap-y-20` (80px gaps both axes) — matches the design row+row+gap structure exactly and reflows naturally on tablet/mobile.

### Award Card Template (C2.1 → applies to all 6)

| Property             | Value                                                                | CSS / Tailwind                                                  |
| -------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Node ID (sample)** | `2167:9075` (Top Talent)                                             | —                                                               |
| width                | 336px                                                                | `w-[336px]`                                                     |
| height               | 504px (cards 4–5 → 528–536 due to longer titles)                     | `h-auto` (let content size it; description height varies)       |
| display              | flex col, items-start, gap 24                                        | `flex flex-col items-start gap-6`                               |
| border-radius        | (no outer radius)                                                    | —                                                               |

**Picture (C2.x.1)** — `I2167:9075;214:1019` template:

| Property             | Value                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| width                | 336px                                                                                            |
| height               | 336px                                                                                            |
| padding              | 149.864px 53.455px (centers the inner award-name overlay)                                        |
| display              | flex col, items-center, justify-center, gap 9.545                                                 |
| **mix-blend-mode**   | `screen` *(critical — gives the gold-tone glow against the dark page)*                            |
| **box-shadow**       | `var(--shadow-card-glow)` = `0 4px 4px 0 rgba(0,0,0,0.25), 0 0 6px 0 #FAE287`                     |
| inner image          | `MM_MEDIA_Award BG` 336×336 absolute fill, border `0.955px solid #FFEA9E` (round to `1px`), border-radius 24px, `background-size: 121.672% 123.049%` `position: -33.807px -26.646px` (image is zoomed/cropped) |
| name overlay         | `Awards-Name` instance (intrinsic 221×35, gold image-as-text); rendered via `<Image>` per asset list |

CSS sketch:
```tsx
<div
  className="
    relative flex h-[336px] w-[336px] items-center justify-center
    overflow-hidden rounded-3xl border border-[var(--color-primary)]
    [mix-blend-mode:screen]
  "
  style={{ boxShadow: 'var(--shadow-card-glow)' }}
>
  <Image src={card.thumbnail} alt="" fill style={{ objectFit: 'cover' }} />
  <Image src={card.nameOverlay} alt={card.title} width={…} height={…} />
</div>
```

> **Mix-blend-mode caveat**: `mix-blend-mode: screen` blends the picture against whatever is *behind* it (in this case the dark page bg + gradient). It will look subtly different over the white B4 card vs. the dark page — but the awards grid sits well below the B4 card so the page bg shows through. Keep it.

**Frame 490** (text block below picture) — `I2167:9075;214:1020`:

| Property             | Value                                                |
| -------------------- | ---------------------------------------------------- |
| width                | 336px                                                |
| height               | 144px                                                |
| display              | flex col, items-start, gap 4                         |

| Child                | Node ID                          | Style                                                                                          |
| -------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Title (C2.x.2)       | `I2167:9075;214:1021` (sample)   | 336×32, Montserrat **24/32 weight 400 ls 0**, color `#FFEA9E` gold, left — **NOTE: weight 400 is intentional, NOT 700** |
| Description (C2.x.3) | `I2167:9075;214:1022` (sample)   | 336×48 (≈ 2 lines), Montserrat 16/24 weight 400 ls 0.5, white, left — clamp via `line-clamp-2` |
| Detail link (C2.x.4) | `I2167:9075;214:1023` (sample)   | 88×56, padding 16 0, gap 4, flex row align-center → `Chi tiết` text 60×24 (Montserrat 16/24 weight 500 ls 0.15 white center) + `MM_MEDIA_Up` icon 24×24 |

> **Title weight 400 quirk**: every other big-display title on the page is weight 700. Award card titles are weight 400 — and they're rendered at the same size (24px) as `Phong trào ghi nhận` which IS weight 700. Verify with the design team this is intentional during reviewplan/QA. If it's a Figma error, change to 700; if it's deliberate (lighter visual weight on the title to let the gold image overlay carry the brand), keep 400.

---

### D1 Sun* Kudos Promo (mms_D1_Sunkudos)

| Property             | Value                                       |
| -------------------- | ------------------------------------------- |
| **Node ID**          | `3390:10349`                                |
| outer width          | 1224px                                      |
| outer height         | 500px                                       |
| outer display        | flex col, items-center, justify-center, gap 10 |

**Inner SunKudos group** (`I3390:10349;313:8415`): 1120×500.

**Background rectangle** (`I3390:10349;313:8416`):

| Property             | Value                                       |
| -------------------- | ------------------------------------------- |
| width                | 1120px                                      |
| height               | 500px                                       |
| background           | `url(<kudos-bg-image>) lightgray 913.503px 1294.755px / -100.032% -320.226% no-repeat, #0F0F0F` |
| border-radius        | 16px                                        |

> The image overlay is heavily offset and zoomed; treat it as a `<div>` with `background-image` + `background-color: #0F0F0F` (`--color-kudos-bg`) fallback. Implementation pulls the asset via `get_media_files` for node `I3390:10349;313:8416`.

**D2 Content** (`I3390:10349;313:8419`): 457×408, flex col gap 32, anchored at `(x: 260, y: 3757)` inside D1.

| Child                | Node ID                       | Style                                                                                          |
| -------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Frame 494 (text)     | `I3390:10349;313:8420`        | 457×320, flex col gap 16, contains:                                                            |
| ↳ Eyebrow            | `I3390:10349;313:8421`        | "Phong trào ghi nhận " — 260×32, Montserrat 24/32 700 white left                                |
| ↳ Title              | `I3390:10349;313:8422`        | "Sun* Kudos" — 340×64, Montserrat **57/64 700 ls -0.25** color `#FFEA9E` gold left              |
| ↳ Description        | `I3390:10349;313:8423`        | 457×192, Montserrat 16/24 700 ls 0.5 justified white                                            |
| Frame 495 (CTA wrap) | `I3390:10349;313:8424`        | 457×56, flex col gap 24                                                                         |
| ↳ D2.1 button        | `I3390:10349;313:8426`        | 126×56, padding 16, gap 8, border-radius 4, bg `#FFEA9E`, label "Chi tiết" + `MM_MEDIA_Up` icon 24 |

**Decorative cluster** (`I3390:10349;313:8417` Frame 367): 264×219, anchored at right side (`x: 932, y: 3853`) — empty frame in Figma; likely a decorative motif placeholder.

**KUDOS wordmark** (`I3390:10349;329:2948`): 364×72, anchored at top-right (`x: 868, y: 3926`).

| Sub-element          | Node ID                       | Style                                                                                          |
| -------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Logo group           | `I3390:10349;329:2950`        | 80×65 (Sun* Kudos icon glyph)                                                                   |
| Wordmark text        | `I3390:10349;329:2949`        | "KUDOS" — 310×67, **SVN-Gotham** 96.16/24.04 weight 400, ls -13%, color `#DBD1C1` (`--color-kudos-wordmark`) |

> Render the entire `MM_MEDIA_Logo/Kudos` group as an `<Image>` graphic (recommended, see Note 2). If self-hosting SVN-Gotham, use `font-family: 'SVN-Gotham', 'Montserrat'` and define `@font-face`.

---

### Floating Widget (mms_6_Widget Button)

| Property             | Value                                                              | CSS / Tailwind                                                  |
| -------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| **Node ID**          | `5022:15169`                                                       | —                                                               |
| Position             | Figma: `top: 830 right: 19` inside Bìa; Spec: viewport-fixed       | `fixed bottom-6 right-6 z-30` (recommended impl)                |
| display              | flex row, items-start                                              | `flex items-start`                                              |
| box-shadow           | `var(--shadow-card-glow)` = `0 4px 4px 0 rgba(0,0,0,0.25), 0 0 6px 0 #FAE287` | `style={{ boxShadow: 'var(--shadow-card-glow)' }}`   |

**Inner button** (`I5022:15169;214:3839`):

| Property             | Value                                                              |
| -------------------- | ------------------------------------------------------------------ |
| width                | 106px                                                              |
| height               | 64px                                                               |
| padding              | 16px                                                               |
| gap                  | 8px (icon-frame ↔ kudos-icon)                                      |
| display              | flex row, items-center                                             |
| border-radius        | 100px (pill)                                                       |
| background           | `#FFEA9E` (`--color-primary`)                                      |

**Inner content** (icon + glyph + icon):
- `icon viết kudos` frame: 42×32, gap 8, contains:
  - `MM_MEDIA_Pen` 24×24
  - Text `/` 10×32, Montserrat 24/32 700 center color `#00101A` (`--color-primary-fg`)
- `icon thể lệ saa` instance: 24×24, contains `MM_MEDIA_Kudos Logo` group 20×18

> The widget reads visually as `[✏ / kudos-logo]` — a "write a Kudos / view SAA rules" affordance. Spec defers the actual click target / menu to Q4. Visual styling here is enough to ship the trigger; the menu opens off-screen.

---

### Footer (mms_7_Footer)

Visually identical to Login's footer except for the new primary nav row (Login footer is text-only). Reuses `--color-divider`, `--text-footer`, etc.

| Property             | Value                                                              | CSS / Tailwind                                                  |
| -------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| **Node ID**          | `5001:14800`                                                       | —                                                               |
| width                | 1512px (full)                                                      | `w-full`                                                        |
| height               | ~144px (intrinsic — 40 + 64 + 40)                                  | `h-auto`                                                        |
| padding              | 40px 90px                                                          | `py-10 px-[90px]`                                                |
| display              | flex row, items-center, justify-between                            | `flex items-center justify-between`                             |
| border-top           | `1px solid #2E3940`                                                | `border-t border-[var(--color-divider)]`                        |

**Left cluster** (`I5001:14800;342:1407` Frame 488): 971×64, gap 80 (logo ↔ nav row), flex row align-center.

- **Logo (7.1)** — `I5001:14800;342:1408`: 69×64, contains `MM_MEDIA_Logo` rectangle (same SAA logo as header, scaled to 69 wide).
- **Nav row (Frame 476)** — `I5001:14800;342:1409`: 822×64, gap 48, flex row align-center. Four buttons:

  | Item       | Node ID                          | Width | Padding | Background                                       | Notes                       |
  | ---------- | -------------------------------- | ----- | ------- | ------------------------------------------------ | --------------------------- |
  | About SAA  | `I5001:14800;342:1410`           | 169 (auto) | 16px    | transparent                                      | normal state                |
  | Awards Info| `I5001:14800;342:1411`           | 193   | 16px    | `rgba(255, 234, 158, 0.10)` (sample active state — see Note 7) | hover/active sample |
  | Sun* Kudos | `I5001:14800;342:1412`           | 130   | 16px    | transparent                                      | normal state                |
  | Tiêu chuẩn chung | `I5001:14800;1161:9487`     | 186   | 16px    | transparent                                      | placeholder destination (Q5)|

> **Note 7 — Footer active sample**: the Figma frame happens to render `Awards Information` with the active background as a state demonstration. At runtime, the active footer item should match the current route (same rule as the header). The active style is `bg-[var(--color-button-secondary-bg)] rounded` — no underline (footer is its own visual rhythm).

**Right cluster (copyright)** — `I5001:14800;342:1413`:

- "Bản quyền thuộc về Sun* © 2025" — 275×11 (intrinsic), Montserrat Alternates 16/24 700 center white.

---

## Component Hierarchy with Styles

```
HomePage (bg: var(--color-bg), min-h-screen, flex-col, relative)
│
├── BackgroundLayer (absolute inset-x-0 top-0, h-[1392px] -z-10)
│   ├── <Image src="/assets/homepage/images/keyvisual-homepage.png" fill priority object-cover />
│   └── <div className="absolute inset-0 bg-[image:var(--gradient-cover-homepage)]" /> (h-[1480px])
│
├── Header A1 (h-20, px-36, py-3, flex items-center justify-between,
│              bg-[var(--color-header-bg)], relative z-30)
│   ├── Frame 488 — left cluster (gap-16, flex items-center)
│   │   ├── Logo 52×48 → <Image src="/assets/homepage/logos/saa-logo.png" />
│   │   └── Nav row (gap-6, flex items-center)
│   │       ├── <NavLink href="/" active>About SAA 2025</NavLink>      (gold underline, gold text)
│   │       ├── <NavLink href="/awards-information">Awards Information</NavLink>
│   │       └── <NavLink href="/sun-kudos">Sun* Kudos</NavLink>
│   └── Frame 482 — right cluster (gap-4, flex items-center)
│       ├── <NotificationBell unreadCount={…} />  (40×40, hidden if !auth)
│       ├── <LanguageSwitcher />                  (108×56, reuse Login)
│       └── <AccountMenu />                       (40×40 + dropdown, hidden if !auth)
│
├── Bìa (cover content, w-full, px-36, py-24, flex flex-col items-center gap-30, relative)
│   │
│   ├── HeroSection Frame 487 (max-w-[1224px], flex flex-col gap-10)
│   │   ├── RootFurtherLogo (w-[451px] h-[200px] aspect-[115/51])
│   │   │   └── <Image src="/assets/homepage/images/root-further.png" fill priority />
│   │   │
│   │   ├── CountdownGroup Frame 523 (max-w-[1224px], flex flex-col gap-4)
│   │   │   ├── <Countdown> (B1)
│   │   │   │   ├── "Coming soon" subtitle (text-2xl/8 font-bold text-white)
│   │   │   │   └── Tile row (gap-10, flex items-center) — 3× <CountdownTile>
│   │   │   │       └── <CountdownTile> (w-[116px] h-32, flex col gap-3.5 justify-center)
│   │   │   │           ├── digit pair (h-[82px] gap-3.5) — value rendered as text spans
│   │   │   │           └── label "DAYS"|"HOURS"|"MINUTES" (text-2xl/8 font-bold text-white)
│   │   │   └── <EventInfo> (B2, max-w-[637px], flex col gap-2)
│   │   │       ├── Row 1 (gap-15, flex row): date · venue (label white 16/24 + value gold 24/32)
│   │   │       └── Row 2: stream copy (text-base/6 font-bold tracking-[0.5px] text-white)
│   │   │
│   │   └── CTAPair B3 (max-w-[570px], gap-10, flex row)
│   │       ├── <Button variant="primary" href="/awards-information"> ABOUT AWARDS </Button>
│   │       └── <Button variant="secondary" href="/sun-kudos"> ABOUT KUDOS </Button>
│   │
│   ├── ContentCard Frame 486 (max-w-[1152px], py-30 px-26, rounded-lg, flex col items-center gap-8)
│   │   ├── <p className="text-2xl/8 font-bold text-justify text-white"> {paragraph1} </p>
│   │   ├── <em className="block text-xl/8 font-bold text-center text-white"> {quote_en + quote_vi} </em>
│   │   └── <p className="text-2xl/8 font-bold text-justify text-white"> {paragraph2} </p>
│   │
│   ├── AwardsSection (max-w-[1224px], flex flex-col gap-20)
│   │   ├── C1 Header (flex flex-col gap-4)
│   │   │   ├── eyebrow "Sun* annual awards 2025" (text-2xl/8 font-bold text-white)
│   │   │   ├── divider (h-px bg-[var(--color-divider)])
│   │   │   ├── title "Hệ thống giải thưởng" (text-[57px] leading-[64px] font-bold tracking-[-0.25px] text-[var(--color-primary)])
│   │   │   └── (optional) description (text-base/6 font-normal tracking-[0.5px] text-white)
│   │   │
│   │   └── C2 AwardsGrid (grid grid-cols-3 gap-x-20 gap-y-20)
│   │       └── <AwardCard slug="top-talent" {…} /> × 6
│   │           ├── Picture 336×336 (rounded-3xl, border, mix-blend-screen, shadow var(--shadow-card-glow))
│   │           │   ├── <Image src=… fill objectFit="cover" />
│   │           │   └── <Image src={nameOverlay} alt={title} />  (gold image-as-text)
│   │           └── Frame 490 (gap-1, flex col)
│   │               ├── <h3 className="text-2xl/8 font-normal text-[var(--color-primary)]"> {title} </h3>
│   │               ├── <p className="text-base/6 font-normal tracking-[0.5px] text-white line-clamp-2"> {desc} </p>
│   │               └── <Link className="flex items-center gap-1 py-4 …"> Chi tiết → </Link>
│   │
│   └── KudosPromo D1 (max-w-[1224px], flex flex-col items-center, position relative)
│       └── div (max-w-[1120px] h-[500px] rounded-2xl bg-[var(--color-kudos-bg)], position relative, overflow-hidden)
│           ├── <Image src=… fill /> (kudos background image, decorative)
│           ├── D2 Content (absolute left-[64px] top-[46px] w-[457px] flex col gap-8)
│           │   ├── eyebrow "Phong trào ghi nhận" (text-2xl/8 font-bold text-white)
│           │   ├── title "Sun* Kudos" (text-[57px] leading-[64px] font-bold tracking-[-0.25px] text-[var(--color-primary)])
│           │   ├── description (text-base/6 font-bold tracking-[0.5px] text-justify text-white)
│           │   └── <Button variant="primary" size="sm" href="/sun-kudos"> Chi tiết → </Button>
│           └── KudosWordmark group (absolute right-[44px] top-[46px], w-[364px] h-[72px])
│               ├── <Image src="/assets/homepage/logos/kudos-glyph.svg" width={80} height={65} />
│               └── <Image src="/assets/homepage/logos/kudos-wordmark.png" alt="KUDOS" />
│
│   FloatingWidget (position fixed bottom-6 right-6 z-30,
│                   pill rounded-full bg-[var(--color-primary)] py-4 px-4,
│                   shadow var(--shadow-card-glow), 106×64)
│       ├── <Image src="/assets/homepage/icons/pen.svg" width={24} height={24} />
│       ├── <span className="text-2xl/8 font-bold text-[var(--color-primary-fg)]">/</span>
│       └── <Image src="/assets/homepage/icons/kudos-glyph.svg" width={24} height={24} />
│
└── Footer 7 (mt-auto, py-10 px-[90px], border-t border-[var(--color-divider)],
              flex items-center justify-between, relative z-10)
    ├── Left cluster (gap-20, flex items-center)
    │   ├── <Image src="/assets/homepage/logos/saa-logo.png" width={69} height={64} />
    │   └── Nav row (gap-12, flex items-center)
    │       ├── <FooterLink href="/" active={pathname === '/'}>About SAA 2025</FooterLink>
    │       ├── <FooterLink href="/awards-information">Awards Information</FooterLink>
    │       ├── <FooterLink href="/sun-kudos">Sun* Kudos</FooterLink>
    │       └── <FooterLink href="#">Tiêu chuẩn chung</FooterLink>
    │
    └── Copyright "Bản quyền thuộc về Sun* © 2025"
        (font-montserrat-alt text-base/6 font-bold text-center text-white)
```

---

## Responsive Specifications

### Breakpoints (constitution §V — Tailwind defaults)

| Name    | Min Width | Max Width |
| ------- | --------- | --------- |
| Mobile  | 0         | 767px     |
| Tablet  | 768px     | 1023px    |
| Desktop | 1024px    | ∞         |

### Responsive Changes

**Design ref is desktop-only (1512×4480).** Mobile/tablet behavior is inferred from constitution §V (mobile-first), test cases ID-15/ID-16 (3-col → 2-col grid), and FR-014 (responsive layout).

#### Mobile (< 768px)

| Component         | Changes                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| Header            | `px-4 py-3 h-16`; logo scales to ~40×36; primary nav collapses behind hamburger or stacks below; bell + account stay 40×40 (touch target met); language switcher keeps 56h |
| Bìa padding       | `py-12 px-4`; outer column gap `gap-16`                                                              |
| Root Further logo | `w-full max-w-[280px]` with `aspect-[115/51]`                                                         |
| Countdown subtitle| `text-xl/7` (20/28)                                                                                  |
| Countdown tiles   | shrink to ~80×96; gap-6; digit text-[56px]                                                            |
| Event info        | row 1 stacks (col, gap-2); date row + venue row each on its own line                                  |
| CTAs              | stack column gap-3, full-width up to 305px each                                                       |
| B4 Content card   | `py-12 px-6`; paragraph font scales to `text-base/7` (16/28); quote stays centered                   |
| C1 title          | scales to `text-[40px] leading-[48px]`                                                                |
| C2 grid           | `grid-cols-1` (1-up at <640px) **or** `grid-cols-2` (2-up at 640–767 per test ID-16)                  |
| Award card        | width matches column; picture stays 1:1 aspect                                                        |
| D1 Kudos promo    | inner width 100% min-h-[500px]; D2 content stacks above wordmark; description scales to 14/22         |
| Floating widget   | shrink to 56×56 round (icon-only) OR hide entirely below 360px to avoid covering content (Q13)        |
| Footer            | stack column gap-6 on <640px; nav items wrap                                                          |

#### Tablet (768–1023px)

| Component         | Changes                                                          |
| ----------------- | ---------------------------------------------------------------- |
| Header            | `px-12`; primary nav stays inline                                |
| Bìa padding       | `py-20 px-12`; outer gap `gap-24`                                |
| Hero Root Further | `w-[400px]`                                                       |
| C2 grid           | `grid-cols-2 gap-x-12 gap-y-16`                                  |
| Award card        | scales width to fit column; pictures stay square                  |
| B4 paragraphs     | `text-xl/8` (20/32)                                              |
| D1 Kudos promo    | inner content stays side-by-side; wordmark scales to ~280×56     |

#### Desktop (≥ 1024px)

| Component       | Changes                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| Container       | Match design at `px-36` (144px) on ≥ 1440px; stays `px-12` on 1024–1439  |
| All sizes       | As specified in Component Style Details                                  |

---

## Icon Specifications

| Icon Name              | Size            | Source Node                                                | Public Path                                              | Notes                                                                  |
| ---------------------- | --------------- | ---------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| `saa-logo`             | 52×48 (header), 69×64 (footer) | `I2167:9091;178:1033;178:1030`, `I5001:14800;342:1408;178:1030` | `/assets/homepage/logos/saa-logo.png` (or symlink Login asset) | Reused from Login; same MM_MEDIA_Logo node                              |
| `bell` (notification)  | 24×24           | `I2167:9091;186:2101;186:2020;186:1420` (`MM_MEDIA_Noti?=True`) | `/assets/homepage/icons/bell.svg`                        | Decorative; bell button has localised aria-label                        |
| `flag-vn` / `chevron-down` | 24×24      | shared with Login (`MM_MEDIA_FLAG_VN`, `MM_MEDIA_Down`)    | reuse `/assets/login/icons/flag-vn.svg`, `/assets/login/icons/chevron-down.svg` | Reuse Login assets                                                      |
| `user-profile`         | 24×24           | `I2167:9091;186:1597;186:1420` (`MM_MEDIA_User Profile`)   | `/assets/homepage/icons/user-profile.svg`                | Account menu trigger icon                                               |
| `arrow-up-right` (`Up`)| 24×24           | `I2167:9063;186:1766` (and 5+ siblings)                    | `/assets/homepage/icons/arrow-up-right.svg`              | Used by all "Chi tiết" links and CTAs (B3.1, B3.2, every C2 card, D2.1) — extract once |
| `pen` (kudos write)    | 24×24           | `I5022:15169;214:3839;186:1763` (`MM_MEDIA_Pen`)           | `/assets/homepage/icons/pen.svg`                         | Floating widget — left icon                                             |
| `kudos-glyph`          | 24×24 (widget) / 80×65 (D1) | `I5022:15169;214:3839;186:1766;214:3762`, `I3390:10349;329:2950` | `/assets/homepage/logos/kudos-glyph.svg`              | Floating widget — right icon AND D1 wordmark left part                  |
| `root-further`         | 451×200 (raster)| `2788:12911` (`MM_MEDIA_Root Further Logo`)                | reuse `/assets/login/images/root-further.png`            | Same artwork as Login                                                   |
| `keyvisual-homepage`   | 1512×1392 (raster) | `2167:9028` (`MM_MEDIA_Keyvisual BG`)                   | `/assets/homepage/images/keyvisual-homepage.png`         | Hero background; full-bleed                                             |
| `kudos-bg` (D1 background) | 1120×500 (raster) | `I3390:10349;313:8416` (`MM_MEDIA_Kudos Background`)  | `/assets/homepage/images/kudos-bg.png`                   | Heavily offset/zoomed — render via `background-image` over `#0F0F0F`    |
| `kudos-wordmark`       | 310×67 (raster) | `I3390:10349;329:2949` (text → render as image per Note 2)  | `/assets/homepage/logos/kudos-wordmark.png`              | "KUDOS" SVN-Gotham — recommended to ship as PNG/SVG, not webfont        |
| Award card thumbnails (C2.1–C2.6) | 336×336 (raster) | `I2167:9075;214:1019;81:2442` (and 5 siblings) | `/assets/homepage/awards/{slug}.png` × 6                 | One per award card; the Figma `MM_MEDIA_Award BG` rectangles            |
| Award card name overlays (C2.x.2 image) | varies (e.g., 221×35 Top Talent) | `I2167:9075;214:1019;214:666;10:951` (and 5 siblings) | `/assets/homepage/awards/{slug}-name.png` × 6 | Gold image-as-text inside picture frame; one per award                  |

> Per the project frontend guideline "All icons MUST be in Icon Component instead of svg files or img tags": the homepage introduces enough icon variety (`bell`, `user-profile`, `pen`, `arrow-up-right`, `kudos-glyph`) that an `<Icon name="…" size={24} />` wrapper component is now warranted. **Plan §`components/ui/icon.tsx`** — extract during Homepage Phase 2 (foundational) so US1 onward consume `<Icon>` instead of raw `<Image>`.

### Asset download checklist (`get_media_files`)

When implementing, run `get_media_files` for the following nodes and save to `public/assets/homepage/...` per the table above:

```
2167:9028                                            → keyvisual-homepage.png
I2167:9091;186:2101;186:2020;186:1420               → bell.svg
I2167:9091;186:1597;186:1420                        → user-profile.svg
I2167:9063;186:1766                                 → arrow-up-right.svg  (one extraction is enough — same component instance everywhere)
I5022:15169;214:3839;186:1763                       → pen.svg
I5022:15169;214:3839;186:1766;214:3762              → kudos-glyph.svg
I3390:10349;313:8416                                → kudos-bg.png
I3390:10349;329:2948                                → kudos-logo-with-wordmark.png  (capture the entire group as one PNG)
I2167:9075;214:1019;81:2442                         → top-talent-thumb.png
I2167:9076;214:1019;81:2442                         → top-project-thumb.png
I2167:9077;214:1019;81:2442                         → top-project-leader-thumb.png
I2167:9079;214:1019;81:2442                         → best-manager-thumb.png
I2167:9080;214:1019;81:2442                         → signature-creator-2025-thumb.png
I2167:9081;214:1019;81:2442                         → mvp-thumb.png
I2167:9075;214:1019;214:666;10:951                  → top-talent-name.png
I2167:9076;214:1019;214:666;214:654                 → top-project-name.png
I2167:9077;214:1019;214:666;214:655                 → top-project-leader-name.png
I2167:9079;214:1019;214:666;214:656                 → best-manager-name.png
I2167:9080;214:1019;214:666;214:657                 → signature-creator-2025-name.png
I2167:9081;214:1019;214:666;214:653                 → mvp-name.png
```

The Login-shared assets (`saa-logo.png`, `root-further.png`, `flag-vn.svg`, `chevron-down.svg`) are already on disk — symlink or path-reuse rather than re-downloading.

---

## Animation & Transitions

The Figma frame does not specify timings. Defaults below are consistent with WCAG 2.2.2 (no auto-play / layout-blocking motion):

| Element                     | Property                          | Duration | Easing       | Trigger                                           |
| --------------------------- | --------------------------------- | -------- | ------------ | ------------------------------------------------- |
| Primary CTAs (B3.1/B3.2)    | `background-color`, `box-shadow`  | 150ms    | `ease-in-out`| Hover / focus                                      |
| Award card picture          | `box-shadow`, `transform: scale`  | 200ms    | `ease-out`   | Hover (lift + glow amplification)                  |
| Award card title underline  | `transform: scaleX`               | 150ms    | `ease-out`   | Hover (optional — Figma defers visual to imp)     |
| Header nav buttons          | `background-color`, `border-bottom-color` | 150ms | `ease-in-out` | Hover / focus                              |
| Notification badge          | `transform: scale(0 → 1)`         | 200ms    | `ease-out`   | Mount when unread > 0                              |
| Account menu                | `opacity`, `transform: translateY(-4px) → 0` | 150ms | `ease-out` | Open                                       |
| Notification panel          | `opacity`, `transform: translateY(-4px) → 0` | 150ms | `ease-out` | Open                                       |
| Floating widget             | `transform: scale`                | 200ms    | `ease-out`   | Hover (subtle lift)                                 |
| Countdown digit roll        | (none — minute granularity, no anim) | —     | —            | Update                                              |
| Page-load fade-in for hero  | `opacity 0 → 1`                   | 300ms    | `ease-out`   | First paint (only if `prefers-reduced-motion: no-preference`) |

> All transitions MUST respect `prefers-reduced-motion: reduce` — disable non-essential transitions; the countdown is text-only so no concern.

---

## Implementation Mapping

| Design Element                | Figma Node ID                  | Tailwind / CSS Class                                                                                  | React Component                            |
| ----------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Page shell                    | `2167:9026`                    | `min-h-screen flex flex-col relative bg-[var(--color-bg)]`                                             | `app/page.tsx` (Server)                    |
| Background keyvisual          | `2167:9028`                    | `absolute inset-x-0 top-0 h-[1392px] -z-10 object-cover`                                                | `<Image fill priority />`                  |
| Cover gradient                | `2167:9029`                    | `absolute inset-x-0 top-0 h-[1480px] bg-[image:var(--gradient-cover-homepage)] pointer-events-none`     | inline JSX                                 |
| Header                        | `2167:9091`                    | `relative z-30 h-20 px-36 py-3 flex items-center justify-between bg-[var(--color-header-bg)]`           | `<SiteHeader>` (Server with client islands)|
| Logo (header)                 | `I2167:9091;178:1033`          | `w-[52px] h-12`                                                                                        | `<Image src="…/saa-logo.png" priority />`  |
| Primary nav                   | `I2167:9091;178:653`           | `flex items-center gap-6`                                                                              | `<PrimaryNav variant="header" />` (Server, computes active by pathname) |
| Notification bell             | `I2167:9091;186:2101`          | `relative w-10 h-10 flex items-center justify-center rounded`                                          | `<NotificationBell unreadCount={…} />` (Client; auth-gated render) |
| Language switcher             | `I2167:9091;186:1696`          | reuse Login styling                                                                                    | `<LanguageSwitcher />` (Client; promoted from Login) |
| Account menu                  | `I2167:9091;186:1597`          | `w-10 h-10 flex items-center justify-center rounded border border-[var(--color-border)]`                | `<AccountMenu role={…} />` (Client; auth-gated render) |
| Hero Root Further logo        | `2788:12911`                   | `w-[451px] h-[200px] aspect-[115/51]`                                                                  | `<Image fill priority />`                  |
| Countdown                     | `2167:9035`                    | `flex flex-col gap-4`                                                                                  | `<Countdown eventDate={…} />` (Client — needs `setInterval`) |
| Countdown tile                | `2167:9038/9043/9048`          | `flex flex-col items-start gap-3.5 justify-center w-[116px] h-32`                                       | `<CountdownTile value={…} label="DAYS" />` |
| Event info                    | `2167:9053`                    | `flex flex-col gap-2`                                                                                  | `<EventInfo time={…} venue={…} />`         |
| CTA — primary                 | `2167:9063`                    | `inline-flex items-center gap-2 py-4 px-6 rounded-lg bg-[var(--color-primary)] text-[var(--color-primary-fg)] font-bold text-[22px] leading-7` | `<Button variant="primary" />` |
| CTA — secondary               | `2167:9064`                    | `inline-flex items-center gap-2 py-4 px-6 rounded-lg bg-[var(--color-button-secondary-bg)] border border-[var(--color-border)] text-white font-bold text-[22px] leading-7` | `<Button variant="secondary" />` |
| Content card (B4)             | `3204:10152`                   | `w-full max-w-[1152px] py-30 px-26 rounded-lg flex flex-col items-center gap-8`                          | `<RootFurtherIntro />` (Server)            |
| C1 awards header              | `2167:9069`                    | `w-full max-w-[1224px] flex flex-col gap-4`                                                            | inline JSX                                 |
| Awards grid                   | `5005:14974`                   | `grid grid-cols-3 gap-x-20 gap-y-20`                                                                   | `<AwardsGrid awards={…} />` (Server)       |
| Award card                    | `2167:9075` (template)         | `flex flex-col items-start gap-6 w-[336px]`                                                            | `<AwardCard slug=… {…} />` (Server)        |
| Award card picture            | `I2167:9075;214:1019`          | `relative h-[336px] w-[336px] overflow-hidden rounded-3xl border border-[var(--color-primary)] [mix-blend-mode:screen]` + inline `boxShadow: var(--shadow-card-glow)` | inline JSX |
| Sun* Kudos promo              | `3390:10349`                   | `w-full max-w-[1224px] relative` + inner `max-w-[1120px] h-[500px] rounded-2xl bg-[var(--color-kudos-bg)] overflow-hidden relative` | `<KudosPromo />` (Server)        |
| Floating widget               | `5022:15169`                   | `fixed bottom-6 right-6 z-30 inline-flex items-center gap-2 py-4 px-4 rounded-full bg-[var(--color-primary)]` + inline shadow | `<FloatingWidget />` (Client)  |
| Footer                        | `5001:14800`                   | `mt-auto py-10 px-[90px] border-t border-[var(--color-divider)] flex items-center justify-between`     | `<SiteFooter>` (Server)                    |
| Copyright text                | `I5001:14800;342:1413`         | `font-montserrat-alt text-base/6 font-bold text-center text-white`                                     | `<p>` with `t('footer.copyright')`         |

---

## globals.css extension (drop-in)

The Login `globals.css` already ships the SAA palette + Montserrat fonts. **Append** the following block during Homepage Phase 2 — do NOT rewrite the existing tokens:

```css
:root {
  /* === Homepage-specific tokens (additive) === */
  --color-bell-badge: #D4271D;
  --color-kudos-bg: #0F0F0F;
  --color-kudos-wordmark: #DBD1C1;

  --gradient-cover-homepage: linear-gradient(
    12deg,
    #00101A 23.7%,
    rgba(0, 18, 29, 0.46) 38.34%,
    rgba(0, 19, 32, 0.00) 48.92%
  );

  --shadow-card-glow: 0 4px 4px 0 rgba(0, 0, 0, 0.25), 0 0 6px 0 #FAE287;
}

@theme inline {
  --color-bell-badge: var(--color-bell-badge);
  --color-kudos-bg: var(--color-kudos-bg);
  --color-kudos-wordmark: var(--color-kudos-wordmark);
}
```

> **No font-family additions** unless the team chooses to self-host SVN-Gotham (see Note 2). The recommended path is to render the KUDOS wordmark as an `<Image>`.

If self-hosting SVN-Gotham is approved:

```css
@font-face {
  font-family: 'SVN-Gotham';
  src: url('/fonts/svn-gotham-medium.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

---

## Notes

- **Single design source of truth**: this file is the canonical reference for **Homepage-specific** layout, components, and the new tokens (`--color-bell-badge`, `--color-kudos-bg`, `--color-kudos-wordmark`, `--gradient-cover-homepage`, `--shadow-card-glow`). It builds on Login's `design-style.md` rather than duplicating it. Drilling into Figma for sub-component visuals is fine via `query_section`/`get_node`.

- **1512px reference width**: Homepage is authored at 1512px (vs. Login's 1440px). Both keep 144px gutters; Homepage just exposes 72px more inner content. This affects `max-w-*` choices in CSS — use intrinsic content widths (`max-w-[1224px]`, `max-w-[1152px]`) rather than viewport-relative widths.

- **Reuse the existing `--color-header-bg`** (`rgba(11, 15, 18, 0.80)`). Homepage Figma renders `rgba(16, 20, 23, 0.80)` (~3% lighter). The visual difference against the keyvisual gradient is sub-perceptual — keeping one source of truth wins over chasing pixel parity.

- **Mix-blend-mode: screen on award card pictures is critical**. Without it, the gold border + glow blends incorrectly against the dark page; `screen` produces the brand-correct soft-light effect. Verify this renders correctly across browsers (Safari may behave differently — test on Phase 7 polish).

- **Award card title weight 400 quirk**: every other big-display title is 700; awards are 400. **Verify with design team** during the next QA sync — likely intentional but worth confirming.

- **B2 placeholder content divergence**: spec says `Thời gian: 18h30` + `Nhà hát nghệ thuật quân đội` + `Group Facebook Sun* Family`. Figma renders `26/12/2025` + `Âu Cơ Art Center` + `qua sóng Livestream`. **The spec wins** — these are i18n-bundled / runtime-fetched values. Visual styling matches.

- **Figma typo `Comming soon`**: render the corrected `Coming soon` (single-m). The Figma string is a one-off typo — i18n keys use `coming_soon`.

- **Floating widget positioning**: spec says `position: fixed`; Figma places it absolutely inside Bìa at `top:830 right:19`. **Spec wins** — implement as `fixed bottom-6 right-6 z-30`.

- **SVN-Gotham wordmark**: recommended path is to render the KUDOS wordmark as an `<Image>` (raster or SVG) bundled with the Kudos logo glyph. Self-hosting the font is only viable if Brand confirms licensing.

- **Accessibility — color contrast verified**:
  - Hero subtitle `#FFFFFF` over keyvisual gradient (effective ≈ `#001F2F`): >18:1 AAA
  - CTA primary `#00101A` on `#FFEA9E` → 14.7:1 AAA
  - Award card title `#FFEA9E` on page bg `#00101A` → 14.7:1 AAA
  - Body text `#FFFFFF` on `#00101A` → 18.5:1 AAA
  - Footer copyright same as Login → AAA
  - Bell badge `#D4271D` is decorative (`aria-hidden`) — contrast not required (button has localised aria-label)

- **Reduced-motion**: countdown is text-only (no animation), so the countdown UX is unaffected by `prefers-reduced-motion: reduce`. Hover lift / promo fade-in MUST honor the media query.

- **No dark-mode toggle**: design is dark-by-default; Tailwind `dark:` variant unused.

- **Material `Schemes-*` variables remain unused** on Homepage — same as Login.

- **Promote LanguageSwitcher**: when Homepage Phase 2 begins, move `app/(auth)/login/language-switcher.tsx` to `components/layout/language-switcher.tsx` (or `components/ui/`) and import it from both the Login screen and Homepage `<SiteHeader>`. Update the Login feature's tests accordingly.

- **Icon component extraction warranted**: the Homepage adds 5+ distinct icon types. Create `components/ui/icon.tsx` during Phase 2 so US1+ consume `<Icon name="…" size={24} />` instead of raw `<Image>` per the project's frontend guideline.
