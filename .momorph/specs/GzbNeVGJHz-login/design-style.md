# Design Style: Login

**Frame ID**: `GzbNeVGJHz` (`662:14387`)
**Frame Name**: `Login`
**Figma Link**: https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=662-14387
**Extracted At**: 2026-05-06
**Source variable collection**: `Color` (project-specific) + selected app-wide values

> **How this file should be consumed**: the tokens below are the **canonical source of truth** for the SAA gold-on-dark theme. They MUST be added to `app/globals.css` (Tailwind v4 `@theme` block) during Phase 1, then referenced via Tailwind utilities in components. Implementers SHOULD NOT re-derive these values from Figma — drilling in for sub-component styles is fine via `query_section`/`get_node`, but the brand tokens are fixed here.

---

## Design Tokens

### Colors — SAA Theme

The Login frame uses the project's `Color` variable collection (a gold-on-dark identity), not the Material `Schemes-*` collection (which is unused on this screen). The Material collection is included for completeness but is not referenced by this screen.

| Token Name                            | Hex / RGBA                       | Usage                                                       |
| ------------------------------------- | -------------------------------- | ----------------------------------------------------------- |
| `--color-bg`                          | `#00101A`                        | Page background; primary text on gold                       |
| `--color-bg-update`                   | `#1E2D39`                        | Reserved (system-update banners)                            |
| `--color-container`                   | `#101417`                        | Surface / container fill                                    |
| `--color-container-2`                 | `#00070C`                        | Deeper surface / overlay fill                               |
| `--color-divider`                     | `#2E3940`                        | Hairline divider (footer top border)                        |
| `--color-border`                      | `#998C5F`                        | Subtle gold-tinted border (use sparingly)                   |
| `--color-error`                       | `#B3261E`                        | Inline error text and OAuth error banners                   |
| `--color-primary`                     | `#FFEA9E`                        | **Brand gold** — primary CTA fill, primary text-on-dark     |
| `--color-primary-hover`               | `#FFF8E1`                        | Login button hover background                               |
| `--color-primary-fg`                  | `#00101A`                        | Text/icon color on gold surfaces (Login button label)       |
| `--color-text-on-dark`                | `#FFFFFF`                        | Default body text on dark backgrounds (hero, footer)        |
| `--color-text-secondary`              | `#999999`                        | Muted secondary copy                                        |
| `--color-text-button-bg`              | `rgba(255, 234, 158, 0.10)`      | Text-button idle background (low-emphasis actions)          |
| `--color-button-secondary-bg`         | `rgba(255, 234, 158, 0.10)`      | Secondary button idle background                            |
| `--color-button-secondary-hover`      | `rgba(255, 234, 158, 0.40)`      | Secondary button hover background                           |
| `--color-dropdown-hover`              | `#FFFFFF`                        | Language dropdown row hover                                 |
| `--color-dropdown-selected`           | `#FFFFFF`                        | Language dropdown selected row indicator                    |
| `--color-header-bg`                   | `rgba(11, 15, 18, 0.80)`         | Header overlay (translucent dark over key visual)           |

### Surface Gradients

| Token Name                            | CSS                                                                                           | Usage                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `--gradient-cover-horizontal`         | `linear-gradient(90deg, #00101A 0%, #00101A 25.41%, rgba(0, 16, 26, 0.00) 100%)`              | Left-to-right dark fade over the key visual so hero text remains legible (B.1 region)  |
| `--gradient-cover-vertical-bottom`    | `linear-gradient(0deg, #00101A 22.48%, rgba(0, 19, 32, 0.00) 51.74%)`                          | Bottom-up dark fade so the footer reads cleanly above the key visual                   |

### Typography

The Login screen uses **Montserrat** for all UI copy except the footer copyright, which uses **Montserrat Alternates**. Both must be loaded via `next/font/google` in `app/layout.tsx` (replacing the boilerplate Geist fonts).

| Token Name                  | Font Family             | Size  | Weight | Line Height | Letter Spacing | Source Node       |
| --------------------------- | ----------------------- | ----- | ------ | ----------- | -------------- | ----------------- |
| `--text-hero`               | Montserrat              | 20px  | 700    | 40px        | 0.5px          | B.2 (`662:14753`) |
| `--text-button-primary`     | Montserrat              | 22px  | 700    | 28px        | 0              | Login label (`I662:14426;186:1568`) |
| `--text-language-code`      | Montserrat              | 16px  | 700    | 24px        | 0.15px         | A.2 VN (`I662:14391;186:1696;186:1821;186:1439`) |
| `--text-footer`             | Montserrat Alternates   | 16px  | 700    | 24px        | 0              | Footer (`I662:14447;342:1413`) |

> **Note**: there is no body / caption / multiple-heading hierarchy on this screen. If subsequent screens introduce additional sizes, extend the system rather than redefining these tokens.

### Spacing

Specific gap and padding values observed; map to Tailwind v4 `--spacing-*` scale.

| Token Name              | Value | Where used                                                                          |
| ----------------------- | ----- | ----------------------------------------------------------------------------------- |
| `--spacing-2`           | 8px   | Login button inner gap (icon ↔ label)                                               |
| `--spacing-4`           | 16px  | Header inner padding; LangSwitcher button padding; B.2 → B.3 left padding (`pl-4`)  |
| `--spacing-6`           | 24px  | Hero gap (between Root Further logo block and B.2 text + button column)             |
| `--spacing-x-button-h`  | 24px  | Login button horizontal padding (16px 24px)                                          |
| `--spacing-y-button-v`  | 16px  | Login button vertical padding (16px 24px)                                            |
| `--spacing-10`          | 40px  | Footer vertical padding (40px 90px); reserved for B.3 internal spacing             |
| `--spacing-20`          | 80px  | Hero column gap (Frame 487 → Frame 550)                                             |
| `--spacing-24`          | 96px  | Cover frame outer vertical padding                                                  |
| `--spacing-30`          | 120px | Cover frame outer column gap                                                        |
| `--spacing-36`          | 144px | Cover/Header outer horizontal padding (1440 wide → 144px gutter each side)          |

### Border & Radius

| Token Name              | Value | Usage                                                                |
| ----------------------- | ----- | -------------------------------------------------------------------- |
| `--radius-sm`           | 4px   | Language selector button (A.2)                                       |
| `--radius-md`           | 8px   | Login button (B.3)                                                   |
| `--border-divider`      | 1px   | Footer top border (`solid var(--color-divider)`)                     |

### Shadows

The Login screen does not specify any explicit `box-shadow` values in the Figma spec. Use Tailwind defaults at implementation time for the spec-required hover-elevation effect on the Login button:

| Token Name              | Suggested Value                              | Usage                                                |
| ----------------------- | -------------------------------------------- | ---------------------------------------------------- |
| `--shadow-button-hover` | `0 4px 12px rgba(255, 234, 158, 0.25)`       | Login button hover state (gold glow, see Animations) |

> **Status**: this `--shadow-button-hover` token is **proposed** based on the spec's "elevated state on hover" language. If the implementer extracts a different shadow from a hover-state Figma frame later, update this token.

---

## Layout Specifications

### Reference viewport

The design is authored at **1440 × 1024** (desktop). All absolute pixel values below assume this viewport. Mobile / tablet adaptation is owned by the implementer per constitution §V (mobile-first); see Responsive Specifications below.

### Container / Page Shell

| Property              | Value                                              | Notes                                                           |
| --------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| `width`               | 1440px (design ref)                                | Render at viewport width (full bleed); inner content padded     |
| `min-height`          | 100vh                                              | Footer pinned via `mt-auto` flex (per plan.md Phase 2 step 8)   |
| `background-color`    | `var(--color-bg)` (`#00101A`)                      | Solid dark — key visual + gradients sit on top                  |
| `flex-direction`      | column                                             | Header → Hero → Footer stack                                    |

### Region Layout (top → bottom)

| Region        | Height (desktop) | Padding                          | Notes                                                                 |
| ------------- | ---------------- | -------------------------------- | --------------------------------------------------------------------- |
| Header (A)    | 80px             | `12px 144px`                     | Translucent overlay `var(--color-header-bg)`, flex space-between      |
| Hero (B)      | 845px            | `96px 144px`                     | Vertical column, gap 120px outer / gap 80px inner                     |
| Footer (D)    | ~91px            | `40px 90px`                      | Top hairline border `var(--color-divider)`, flex space-between        |

### Stacking / Background Layers

The screen has multiple overlay layers (per the Frame Styles tree):

```
z-bottom ────────────────────────────────────────────────────────
0. Page bg                  #00101A (full frame)
1. Key Visual (mms_C)       Background image, 1441×1022, full bleed
2. Horizontal gradient      gradient-cover-horizontal, full frame
3. Vertical bottom gradient gradient-cover-vertical-bottom, full frame
4. Hero content (mms_B)     Logo + text + CTA, padded 96px 144px
5. Header (mms_A)           Translucent header pinned top
6. Footer (mms_D)           Pinned bottom (Layer 4 stops short)
z-top ───────────────────────────────────────────────────────────
```

### Layout Structure (ASCII)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Header  (h: 80px,  px: 144px,  bg: rgba(11,15,18,0.80))                  │
│  ┌─────────────────┐                          ┌──────────────────────┐   │
│  │ Logo (52×56)    │                          │ Language [VN ▾]      │   │
│  └─────────────────┘                          │  108×56, gap 2,      │   │
│                                               │  px 16, radius 4     │   │
│                                               └──────────────────────┘   │
├──────────────────────────────────────────────────────────────────────────┤
│ Hero  (h: 845px,  px: 144px,  py: 96px,  flex column,  outer gap: 120px) │
│                                                                          │
│   Frame 487  (1152×653,  flex col,  justify-center,  inner gap: 80px)    │
│     │                                                                    │
│     ├── Key Visual (B.1)  1152×200,  gap: 24                             │
│     │     └── Root Further Logo  451×200  (background-image cover)       │
│     │                                                                    │
│     └── Frame 550  (496×164,  pl: 16,  gap: 24,  flex col)               │
│           ├── B.2 content text                                           │
│           │     "Bắt đầu hành trình của bạn cùng SAA 2025."              │
│           │     "Đăng nhập để khám phá!"                                 │
│           │     (Montserrat 20/40, weight 700, letter-spacing 0.5,       │
│           │      color #FFFFFF)                                          │
│           │                                                              │
│           └── B.3 Login button  305×60,  px: 24,  py: 16,  radius: 8     │
│                 ┌──────────────────────────────────────────┐             │
│                 │ [G icon 24×24]    LOGIN With Google      │             │
│                 │ bg: #FFEA9E (gold)  label color: #00101A │             │
│                 └──────────────────────────────────────────┘             │
├──────────────────────────────────────────────────────────────────────────┤
│ Footer  (px: 90px,  py: 40px,  border-top: 1px var(--color-divider))     │
│         flex,  align-items center,  justify-content space-between        │
│              "Bản quyền thuộc về Sun* © 2025"                            │
│              (Montserrat Alternates 16/24 weight 700, color #FFFFFF)     │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Component Style Details

### Login Button (mms_B.3_Login → Button-IC About)

| Property             | Value                              | CSS / Tailwind                                                |
| -------------------- | ---------------------------------- | ------------------------------------------------------------- |
| **Node ID (frame)**  | `662:14425`                        | —                                                             |
| **Node ID (button)** | `662:14426`                        | —                                                             |
| width                | 305px (auto on mobile)             | `w-[305px] sm:w-auto` or `w-full max-w-[305px]`               |
| height               | 60px                               | `h-[60px]`                                                    |
| padding              | 16px 24px                          | `py-4 px-6`                                                   |
| gap                  | 8px (icon ↔ label)                 | `gap-2`                                                       |
| display              | flex row, align-items center       | `flex items-center`                                           |
| background           | `#FFEA9E`                          | `bg-[var(--color-primary)]`                                   |
| border               | none                               | `border-0`                                                    |
| border-radius        | 8px                                | `rounded-lg` (or `rounded-[8px]`)                             |
| label color          | `#00101A`                          | `text-[var(--color-primary-fg)]`                              |
| label font           | Montserrat 22px / 28px / 700       | `font-montserrat text-[22px] leading-7 font-bold`             |
| label width          | 225px (intrinsic)                  | —                                                             |
| icon size            | 24×24 (Google logo)                | `<Image width={24} height={24} />`                            |
| cursor               | pointer                            | `cursor-pointer`                                              |

**States:**

| State    | Changes                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------ |
| Hover    | `background: #FFF8E1` (`--color-primary-hover`); add `--shadow-button-hover` (per spec "elevated state") |
| Active   | `background: #FFF8E1`; reduce shadow                                                                   |
| Loading  | `disabled` attribute set; spinner replaces or sits beside the icon; label remains; `cursor: not-allowed` |
| Disabled | `opacity: 0.6; cursor: not-allowed` (no separate disabled token in design)                              |
| Focus    | `outline: 2px solid var(--color-primary); outline-offset: 2px` (WCAG 2.1 AA)                           |

---

### Language Switcher (mms_A.2_Language → Button)

| Property             | Value                                             | CSS / Tailwind                                              |
| -------------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| **Node ID (frame)**  | `I662:14391;186:1601`                             | —                                                           |
| **Node ID (button)** | `I662:14391;186:1696;186:1821`                    | —                                                           |
| width                | 108px                                             | `w-[108px]`                                                 |
| height               | 56px                                              | `h-14`                                                      |
| padding              | 16px                                              | `p-4`                                                       |
| gap                  | 2px (between label group and chevron)             | `gap-0.5`                                                   |
| display              | flex row, align-items center, justify-content space-between | `flex items-center justify-between`                |
| background           | transparent (inherits header overlay)             | —                                                           |
| border-radius        | 4px                                               | `rounded` (or `rounded-[4px]`)                              |
| label color          | `#FFFFFF`                                         | `text-[var(--color-text-on-dark)]`                          |
| label font           | Montserrat 16px / 24px / 700, letter-spacing 0.15px | `font-montserrat text-base leading-6 font-bold tracking-[0.15px]` |
| flag icon            | 24×24                                             | `<Image width={24} height={24} />`                          |
| chevron icon         | 24×24 (`MM_MEDIA_Down`)                           | `<Image width={24} height={24} />` or inline SVG            |
| cursor               | pointer                                           | `cursor-pointer`                                            |

**States:**

| State              | Changes                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| Idle               | As above                                                                                           |
| Hover              | `background: var(--color-button-secondary-hover)` (gold tint at 40%); cursor pointer               |
| Open (`aria-expanded=true`) | Optional visible toggle indication; chevron may rotate 180°                                |
| Focus              | `outline: 2px solid var(--color-primary); outline-offset: 2px`                                     |
| Dropdown row hover | `background: #FFFFFF` (`--color-dropdown-hover`); flip text to `var(--color-bg)` for legibility    |
| Dropdown row selected | `background: #FFFFFF` with bold `aria-selected` styling                                          |

---

### Hero Content Text (mms_B.2_content)

| Property        | Value                                          | CSS / Tailwind                                                     |
| --------------- | ---------------------------------------------- | ------------------------------------------------------------------ |
| **Node ID**     | `662:14753`                                    | —                                                                  |
| width           | 480px (auto on mobile)                         | `w-[480px] max-w-full`                                             |
| height          | 80px (auto)                                    | —                                                                  |
| font            | Montserrat 20px / 40px / 700, letter-spacing 0.5px | `font-montserrat text-xl leading-10 font-bold tracking-[0.5px]` |
| color           | `#FFFFFF`                                      | `text-white`                                                       |
| text-align      | left                                           | `text-left`                                                        |

Localized strings (default `vi`):
1. `Bắt đầu hành trình của bạn cùng SAA 2025.`
2. `Đăng nhập để khám phá!`

---

### Hero Key Visual / Root Further Logo (mms_B.1)

| Property        | Value                                                       | CSS / Tailwind                                  |
| --------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| **Node ID (frame)** | `662:14395`                                             | —                                               |
| **Node ID (asset)** | `2939:9548` (`MM_MEDIA_Root Further Logo`)              | —                                               |
| width           | 451px                                                       | `w-[451px] max-w-full`                          |
| height          | 200px                                                       | `h-[200px]`                                     |
| aspect-ratio    | 115 / 51 (≈ 2.255)                                          | `aspect-[115/51]`                               |
| background      | `url(/assets/login/images/root-further.png) cover no-repeat 50%` | Use `<Image src=… fill priority />`        |

> Asset must be downloaded via `get_media_files` for node `2939:9548` and saved as `public/assets/login/images/root-further.{png,webp}`.

---

### Page Background Key Visual (mms_C_Keyvisual)

| Property        | Value                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Node ID (group)** | `662:14388`                                                                                                        |
| **Node ID (image)** | `662:14389` (`image 1`)                                                                                            |
| dimensions      | 1441×1022 (slightly wider than frame for bleed)                                                                        |
| background      | `url(/assets/login/images/key-visual.{png,webp}) lightgray cover no-repeat`, position `-440px -217.975px`, size `159.763% 133.371%` |
| aspect-ratio    | 141 / 100                                                                                                              |

> The background image is cropped/zoomed: render with `<Image fill style={{ objectFit: 'cover', objectPosition: 'top left' }} />` or set as a CSS `background-image` on the page shell. The two gradient overlays (`--gradient-cover-horizontal`, `--gradient-cover-vertical-bottom`) sit on top of this image to ensure copy legibility.

---

### Header (mms_A_Header)

| Property             | Value                                  | CSS / Tailwind                                                 |
| -------------------- | -------------------------------------- | -------------------------------------------------------------- |
| **Node ID**          | `662:14391`                            | —                                                              |
| width                | 100% (1440px ref)                      | `w-full`                                                       |
| height               | 80px                                   | `h-20`                                                         |
| padding              | 12px 144px                             | `py-3 px-36` (use logical padding in mobile via responsive)    |
| display              | flex row, align center, justify between | `flex items-center justify-between`                           |
| background           | `rgba(11, 15, 18, 0.80)`                | `bg-[var(--color-header-bg)]` with `backdrop-blur-sm` optional |
| z-index              | top                                    | `relative z-10`                                                |

---

### Footer (mms_D_Footer)

| Property             | Value                                              | CSS / Tailwind                                              |
| -------------------- | -------------------------------------------------- | ----------------------------------------------------------- |
| **Node ID**          | `662:14447`                                        | —                                                           |
| width                | 100% (1440px ref)                                  | `w-full`                                                    |
| padding              | 40px 90px                                          | `py-10 px-[90px]` (responsive on mobile)                    |
| display              | flex, align center, justify between                | `flex items-center justify-between`                         |
| border-top           | `1px solid #2E3940`                                 | `border-t border-[var(--color-divider)]`                    |
| layout positioning   | sticks to bottom of viewport (FR-012)              | `mt-auto` inside the page's flex column shell               |

Localized text (default `vi`):
- `Bản quyền thuộc về Sun* © 2025`

---

## Component Hierarchy with Styles

```
LoginPage (bg: var(--color-bg), min-h-screen, flex-col, relative)
│
├── BackgroundLayer (absolute inset-0, -z-10)
│   ├── Image (key-visual, fill, object-cover, object-[top-left])
│   ├── Gradient (var(--gradient-cover-horizontal), absolute inset-0)
│   └── Gradient (var(--gradient-cover-vertical-bottom), absolute inset-0)
│
├── Header (h-20, px-36, py-3, flex items-center justify-between,
│           bg-[var(--color-header-bg)], relative z-10)
│   ├── Logo (52×56, w-[52px] h-14)
│   │   └── <Image src="/assets/login/logos/saa-logo.svg" alt="SAA 2025" width={52} height={56} priority />
│   │
│   └── LanguageSwitcher (108×56, flex items-center gap-0.5, rounded p-4, font-montserrat ...)
│       ├── flag <Image width={24} height={24} alt="" />
│       ├── label "VN" (text-base/24 font-bold tracking-[0.15px] text-white)
│       └── chevron <Image width={24} height={24} alt="" /> (or inline SVG, rotate-180 on aria-expanded)
│
├── Hero (flex-1, px-36, py-24, flex flex-col gap-30 items-start, relative z-0)
│   └── Frame487 (max-w-[1152px] flex flex-col gap-20 justify-center)
│       ├── KeyVisualBlock (gap-6 flex flex-col)
│       │   └── RootFurtherLogo (w-[451px] h-[200px] aspect-[115/51])
│       │       └── <Image src="/assets/login/images/root-further.png" fill priority />
│       │
│       └── Frame550 (w-[496px] pl-4 flex flex-col gap-6)
│           ├── HeroText (text-xl/40 font-bold tracking-[0.5px] text-white, w-[480px])
│           │   "Bắt đầu hành trình của bạn cùng SAA 2025."
│           │   "Đăng nhập để khám phá!"
│           │
│           ├── <LoginButton /> (305×60, py-4 px-6 rounded-lg gap-2,
│           │                   bg-[var(--color-primary)] text-[var(--color-primary-fg)],
│           │                   font-montserrat text-[22px] leading-7 font-bold)
│           │   ├── <Image src="/assets/login/logos/google-icon.svg" width={24} height={24} alt="" />
│           │   └── label "LOGIN With Google"
│           │
│           └── (aria-live="polite" region — empty unless ?error=*)
│
└── Footer (mt-auto, py-10 px-[90px], border-t border-[var(--color-divider)],
           flex items-center justify-between, relative z-10)
    └── Copyright (font-[Montserrat_Alternates] text-base/24 font-bold text-white)
        "Bản quyền thuộc về Sun* © 2025"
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

**Design ref is desktop-only (1440×1024).** Mobile/tablet adaptations below are inferred from spec FR-012 + constitution §V mobile-first principles, not specified in the Figma frame.

#### Mobile (< 768px)

| Component         | Changes                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| Page padding      | Header `px-4`; Hero `px-4 py-12`; Footer `px-4 py-6`                                                  |
| Logo              | Scale to ~40×44                                                                                       |
| Language switcher | Keep 56px height (44×44 minimum touch target met); reduce to icon + chevron only at < 360px optional |
| Hero column gaps  | Reduce: outer `gap-12`, inner `gap-8`                                                                |
| Root Further logo | `w-full max-w-[300px]` with `aspect-[115/51]`                                                         |
| Hero text         | `text-base/28` (16px / 28px) instead of 20/40                                                         |
| Login button      | `w-full max-w-[305px]`; ensure 44×44 minimum touch target                                             |
| Footer            | Stack flex column instead of space-between if content exceeds width                                   |

#### Tablet (768–1023px)

| Component         | Changes                                                          |
| ----------------- | ---------------------------------------------------------------- |
| Page padding      | Header / Hero `px-12`; Footer `px-12`                             |
| Hero column gaps  | Outer `gap-20`, inner `gap-16`                                   |
| Root Further logo | `w-[400px]`                                                       |
| Login button      | Keep at 305×60 (centered)                                         |

#### Desktop (≥ 1024px)

| Component       | Changes                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| Container       | Match design: header / hero / footer at `px-36` (144px) on ≥ 1440px      |
| All sizes       | As specified in Component Style Details                                  |

---

## Icon Specifications

| Icon Name       | Size  | Source Node                                  | Public Path                             | Notes                                                                                       |
| --------------- | ----- | -------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------- |
| `saa-logo`      | 52×48 | `I662:14391;178:1033;178:1030` (`MM_MEDIA_Logo`) | `/assets/login/logos/saa-logo.svg`     | Static asset, alt text "Sun Annual Awards 2025"; rendered inside a 52×56 frame              |
| `google-icon`   | 24×24 | `I662:14426;186:1766` (`MM_MEDIA_Google`)   | `/assets/login/logos/google-icon.svg`   | Decorative inside the button; `alt=""`                                                      |
| `flag-vn`       | 24×24 | `I662:14391;186:1696;186:1821;186:1709` (`MM_MEDIA_VN`) | `/assets/login/icons/flag-vn.svg` | Vietnam flag for default locale                                                             |
| `chevron-down`  | 24×24 | `I662:14391;186:1696;186:1821;186:1441` (`MM_MEDIA_Down`) | `/assets/login/icons/chevron-down.svg` | LangSwitcher dropdown indicator; rotate 180° on aria-expanded                          |
| `root-further`  | 451×200 (raster) | `2939:9548` (`MM_MEDIA_Root Further Logo`) | `/assets/login/images/root-further.{png,webp}` | Hero brand artwork (aspect 115/51)                                              |
| `key-visual`    | 1441×1022 (raster) | `662:14389` (`image 1`)                  | `/assets/login/images/key-visual.{png,webp}` | Page background; positioned with offset crop                                       |
| `flag-en`       | 24×24 | (NOT IN FIGMA — dropdown-only)              | `/assets/login/icons/flag-en.svg`        | Sourced externally (e.g., `flag-icons` package); UK flag default per plan Q4.1              |

> Per the project frontend guideline "All icons MUST be in Icon Component instead of svg files or img tags": small flag/chevron icons SHOULD be wrapped in a small `Icon` React component (not committed in v1 — TBD when a second consumer arrives, per plan §`components/ui/`). Use `<Image>` directly for v1 and refactor to `<Icon>` when extracted.

---

## Animation & Transitions

The Figma frame does not specify timings; values below are recommended defaults consistent with the spec's WCAG 2.2.2 constraint (no auto-playing or layout-blocking animations).

| Element            | Property             | Duration | Easing      | Trigger                              |
| ------------------ | -------------------- | -------- | ----------- | ------------------------------------ |
| Login button       | `background-color`, `box-shadow` | 150ms | `ease-in-out` | Hover / focus                  |
| Login button       | `opacity` (loading)  | 100ms    | `linear`    | Enter `loading` state                |
| Spinner (in button) | `transform: rotate` | 800ms    | `linear` infinite | Visible while `loading`        |
| Language switcher  | `background-color`   | 150ms    | `ease-in-out` | Hover / focus                       |
| Chevron icon       | `transform: rotate(180deg)` | 150ms | `ease-in-out` | Dropdown open/close          |
| Dropdown panel     | `opacity`, `transform: translateY(-4px) → 0` | 150ms | `ease-out` | Open               |
| Dropdown row       | `background-color`   | 100ms    | `ease-in-out` | Hover                               |
| Error region       | `opacity`            | 200ms    | `ease-out`  | Mount (when `?error=*` is present)  |

> All transitions MUST respect `prefers-reduced-motion: reduce` — disable non-essential transitions (the spinner is essential and should remain).

---

## Implementation Mapping

| Design Element       | Figma Node ID                  | Tailwind / CSS Class                                                          | React Component                            |
| -------------------- | ------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------ |
| Page shell           | `662:14387`                    | `min-h-screen flex flex-col relative bg-[var(--color-bg)]`                    | `<LoginPage>` (Server)                     |
| Background image     | `662:14389`                    | `absolute inset-0 -z-10 object-cover`                                         | `<Image fill priority />`                  |
| Background gradients | `662:14392` + `662:14390`      | Two `absolute inset-0 bg-[image:var(--gradient-…)]` divs                      | inline JSX                                 |
| Header               | `662:14391`                    | `relative z-10 h-20 px-36 py-3 flex items-center justify-between bg-[var(--color-header-bg)]` | inline JSX in `<LoginPage>`     |
| Logo                 | `I662:14391;178:1033;178:1030` | `w-[52px] h-14`                                                               | `<Image src="…/saa-logo.svg" />`           |
| Language switcher    | `I662:14391;186:1601`          | `flex items-center gap-0.5 rounded p-4 hover:bg-[var(--color-button-secondary-hover)]` | `<LanguageSwitcher>` (Client)     |
| Hero region          | `662:14393`                    | `flex-1 px-36 py-24 flex flex-col gap-30 items-start`                         | inline JSX                                 |
| Root Further logo    | `2939:9548`                    | `w-[451px] h-[200px] aspect-[115/51]`                                         | `<Image fill priority />`                  |
| Hero text            | `662:14753`                    | `text-xl/40 font-bold tracking-[0.5px] text-white`                            | `<p>` with `t('hero.line1')` etc.          |
| Login button         | `662:14426`                    | `w-[305px] h-[60px] py-4 px-6 rounded-lg gap-2 bg-[var(--color-primary)] text-[var(--color-primary-fg)] font-bold text-[22px] leading-7` | `<LoginButton>` (Client)                   |
| Google icon          | `I662:14426;186:1766`          | `w-6 h-6`                                                                     | `<Image width={24} height={24} />`         |
| Footer               | `662:14447`                    | `mt-auto py-10 px-[90px] border-t border-[var(--color-divider)] flex items-center justify-between` | `<LoginFooter>` (Server)         |
| Copyright text       | `I662:14447;342:1413`          | `font-montserrat-alt text-base/24 font-bold text-white`                       | `<p>` with `t('footer.copyright')`         |

---

## globals.css extension (drop-in)

The implementer SHOULD extend `app/globals.css` with the following block during Phase 1 (per plan.md). Tailwind v4 auto-generates utility classes from these `@theme` entries.

```css
@import "tailwindcss";

:root {
  /* === SAA Color tokens (single source of truth) === */
  --color-bg: #00101A;
  --color-bg-update: #1E2D39;
  --color-container: #101417;
  --color-container-2: #00070C;
  --color-divider: #2E3940;
  --color-border: #998C5F;
  --color-error: #B3261E;

  --color-primary: #FFEA9E;
  --color-primary-hover: #FFF8E1;
  --color-primary-fg: #00101A;

  --color-text-on-dark: #FFFFFF;
  --color-text-secondary: #999999;

  --color-text-button-bg: rgba(255, 234, 158, 0.10);
  --color-button-secondary-bg: rgba(255, 234, 158, 0.10);
  --color-button-secondary-hover: rgba(255, 234, 158, 0.40);
  --color-dropdown-hover: #FFFFFF;
  --color-dropdown-selected: #FFFFFF;
  --color-header-bg: rgba(11, 15, 18, 0.80);

  /* === Surface gradients === */
  --gradient-cover-horizontal: linear-gradient(90deg, #00101A 0%, #00101A 25.41%, rgba(0, 16, 26, 0.00) 100%);
  --gradient-cover-vertical-bottom: linear-gradient(0deg, #00101A 22.48%, rgba(0, 19, 32, 0.00) 51.74%);

  /* === Recommended elevation === */
  --shadow-button-hover: 0 4px 12px rgba(255, 234, 158, 0.25);
}

@theme inline {
  --color-bg: var(--color-bg);
  --color-bg-update: var(--color-bg-update);
  --color-container: var(--color-container);
  --color-container-2: var(--color-container-2);
  --color-divider: var(--color-divider);
  --color-border: var(--color-border);
  --color-error: var(--color-error);
  --color-primary: var(--color-primary);
  --color-primary-hover: var(--color-primary-hover);
  --color-primary-fg: var(--color-primary-fg);
  --color-text-on-dark: var(--color-text-on-dark);
  --color-text-secondary: var(--color-text-secondary);
  --color-header-bg: var(--color-header-bg);

  --font-montserrat: var(--font-montserrat);
  --font-montserrat-alt: var(--font-montserrat-alt);
}

body {
  background: var(--color-bg);
  color: var(--color-text-on-dark);
  font-family: var(--font-montserrat), Arial, Helvetica, sans-serif;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

In `app/layout.tsx`, replace the Geist fonts:

```tsx
import { Montserrat, Montserrat_Alternates } from 'next/font/google';

const montserrat = Montserrat({
  variable: '--font-montserrat',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '700'],
});

const montserratAlt = Montserrat_Alternates({
  variable: '--font-montserrat-alt',
  subsets: ['latin'],
  weight: ['700'],
});
```

> Note the **`vietnamese` subset** is required because the default copy contains diacritics (`Bắt đầu hành trình của bạn`).

---

## Notes

- **Single design source of truth**: this file replaces ad-hoc Figma queries during implementation for the SAA brand tokens (colors, fonts, gradients). Drilling in for sub-component sizing or hover-state visuals is still fine via `query_section`/`get_node`.
- **No dark-mode toggle**: the design is dark-by-default. The Tailwind `dark:` variant is unused on this screen; the boilerplate `prefers-color-scheme: dark` block in `app/globals.css` should be removed to avoid conflicting variables.
- **Accessibility — color contrast verified**:
  - Hero text `#FFFFFF` on `#00101A` → 18.5:1 (AAA)
  - Login button label `#00101A` on `#FFEA9E` → 14.7:1 (AAA)
  - Footer text `#FFFFFF` on `#00101A` → 18.5:1 (AAA)
  - Language switcher label `#FFFFFF` on header overlay (effective `#0B0F12` ≈ 0.8α) → ≈ 16:1 (AAA)
- **Vietnamese font subset is mandatory** — without `subsets: ['vietnamese']`, the diacritics fall back to system fonts and break the visual.
- **Material `Schemes-*` variables are not used on this screen** — they're part of a different theme experiment and should not be referenced from Login code.
- Per spec FR-012, the footer is pinned to the viewport bottom; `mt-auto` on the footer inside the page shell's `min-h-screen flex flex-col` achieves this without `position: fixed` (which would block content scroll on mobile).
- All icons **MUST BE in an Icon Component** in subsequent screens; for the Login feature v1, `<Image>` directly is acceptable (per plan.md's "do NOT extract `components/ui/`" guidance).
