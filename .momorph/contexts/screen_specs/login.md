# Screen: Login

## Screen Info

| Property | Value |
|----------|-------|
| **Figma Frame ID** | GzbNeVGJHz (node 662:14387) |
| **Figma Link** | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=662-14387 |
| **Screen Group** | Authentication |
| **Status** | discovered |
| **Discovered At** | 2026-05-06 |
| **Last Updated** | 2026-05-06 |

---

## Description

Public landing/authentication entry point for SAA 2025 (Sun* Awards). Presents a branded key visual, a localized welcome message ("Bắt đầu hành trình của bạn cùng SAA 2025. Đăng nhập để khám phá!"), and a single primary call-to-action that initiates Google OAuth sign-in. The header exposes the SAA logo and a language switcher; the footer carries the Sun* © 2025 copyright. There is no email/password form — authentication is delegated entirely to Google.

---

## Navigation Analysis

### Incoming Navigations (From)

| Source Screen | Trigger | Condition |
|---------------|---------|-----------|
| App launch | Auto | User is unauthenticated |
| Any protected route | Auto redirect | Auth guard rejects request |
| Logout (any screen) | User action | Session cleared |

### Outgoing Navigations (To)

| Target Screen | Trigger Element | Node ID | Confidence | Notes |
|---------------|-----------------|---------|------------|-------|
| Google OAuth (external) | Button: "LOGIN With Google" | 662:14426 | High | Component name + visible label + Google icon (`MM_MEDIA_Google`, node `I662:14426;186:1766`) |
| Home / Dashboard (post-login) | OAuth callback success | n/a | Medium | Target screen not yet in scope; assumed default landing after successful auth |
| Login (self) | Language switcher | I662:14391;186:1696 | Medium | Switching locale re-renders Login with translated copy |

### Navigation Rules
- **Back behavior**: N/A (entry screen)
- **Deep link support**: Yes — `/login`
- **Auth required**: No (public)
- **If already authenticated**: Should auto-redirect to Home / Dashboard

---

## Component Schema

### Layout Structure

```
┌──────────────────────────────────────────────┐
│ HEADER (mms_A_Header)                        │
│ [Logo]                       [Language ▾]    │
├──────────────────────────────────────────────┤
│                                              │
│ KEY VISUAL (mms_C_Keyvisual / Cover)         │
│                                              │
│   ┌────────────────────────────────────┐     │
│   │ mms_B_Bìa                          │     │
│   │   [Root Further Logo]              │     │
│   │   "Bắt đầu hành trình của bạn      │     │
│   │    cùng SAA 2025. Đăng nhập        │     │
│   │    để khám phá!"                   │     │
│   │                                    │     │
│   │   [ LOGIN With Google  (G) ]       │     │
│   └────────────────────────────────────┘     │
│                                              │
├──────────────────────────────────────────────┤
│ FOOTER (mms_D_Footer)                        │
│        Bản quyền thuộc về Sun* © 2025        │
└──────────────────────────────────────────────┘
```

### Component Hierarchy

```
Login (FRAME)
├── mms_C_Keyvisual (Group)            # Background image / hero
│   └── image 1
├── mms_A_Header (Organism)            # Component instance 186:1602
│   ├── mms_A.1_Logo (Molecule)
│   │   └── LOGO (Atom)
│   └── mms_A.2_Language (Molecule)    # Language switcher
│       └── Language Button
├── mms_B_Bìa (Organism)               # Login content card
│   └── Frame 487
│       ├── mms_B.1_Key Visual         # Root Further (event) logo
│       └── Frame 550
│           ├── mms_B.2_content (Atom) # Welcome / CTA copy
│           └── mms_B.3_Login (Molecule)
│               └── Button-IC About    # "LOGIN With Google" button
│                   ├── Label: "LOGIN With Google"
│                   └── MM_MEDIA_Google (Atom)
└── mms_D_Footer (Organism)            # Component instance 342:1427
    └── Copyright text
```

### Main Components

| Component | Type | Node ID | Description | Reusable |
|-----------|------|---------|-------------|----------|
| Header | Organism | 662:14391 | Global header (logo + language switcher) | Yes |
| LanguageSwitcher | Molecule | I662:14391;186:1696 | Dropdown / button to change locale | Yes |
| KeyVisual | Atom/Group | 662:14388 | Hero background image | Yes (theme-level) |
| LoginCard | Organism | 662:14393 | Welcome copy + primary CTA container | No |
| WelcomeText | Atom | 662:14753 | Localized welcome / CTA copy | No |
| GoogleLoginButton | Molecule | 662:14426 | Primary CTA — initiates Google OAuth | Yes |
| Footer | Organism | 662:14447 | Global footer with copyright | Yes |

---

## Form Fields (If Applicable)

Not applicable — this screen has **no form fields**. Authentication is via Google OAuth only.

---

## API Mapping

### On Screen Load

| API | Method | Purpose | Response Usage |
|-----|--------|---------|----------------|
| /users/me (optional) | GET | Detect existing session and skip Login | If 200, redirect to Home; if 401, stay on Login |
| /i18n/locales (optional) | GET | Provide list of supported languages | Populate language switcher |

### On User Action

| Action | API | Method | Request Body | Response |
|--------|-----|--------|--------------|----------|
| Click "LOGIN With Google" | /auth/google | GET (redirect) | n/a | 302 redirect to Google consent screen |
| OAuth provider callback | /auth/google/callback | GET | `?code=...&state=...` | `{ token, user }` (or session cookie) → redirect to Home |
| Change language | (client-only) | n/a | Selected locale | Re-render screen in chosen locale; persist preference |

### Error Handling

| Error Code | Message | UI Action |
|------------|---------|-----------|
| OAuth canceled / `access_denied` | "Login was canceled." | Return to Login, show non-blocking notice |
| 401 from /auth/google/callback | "Invalid OAuth response." | Show error toast, allow retry |
| 403 (unauthorized email domain) | "Your account is not allowed to sign in." | Show error toast, do not redirect |
| 5xx | "Something went wrong. Please try again." | Show error toast with retry |
| Network error | "Connection problem." | Inline retry on button |

---

## State Management

### Local State

| State | Type | Initial | Purpose |
|-------|------|---------|---------|
| isSubmitting | boolean | false | Disable button while OAuth redirect is in flight |
| oauthError | string \| null | null | Display error from `?error=` callback param |
| currentLocale | string | "vi" (suspected) | Drives language switcher and copy |

### Global State (If Applicable)

| State | Store | Read/Write | Purpose |
|-------|-------|------------|---------|
| user | authStore | Write (after callback) | Save authenticated user |
| token / session | authStore | Write (after callback) | Persist auth credential |
| locale | i18nStore | Read/Write | App-wide language preference |

---

## UI States

### Loading State
- Button shows spinner / disabled while redirecting to Google
- Optional full-page loader during `/auth/google/callback` exchange

### Error State
- Inline error banner above or below the CTA when OAuth fails or backend returns an error
- Toast for transient network errors

### Success State
- Brief loading indicator, then redirect to Home / Dashboard
- Auth token / session stored before navigation

### Empty State
- N/A — this screen has no data list

---

## Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Focus management | Focus the Google login button on mount |
| Keyboard navigation | Tab order: Logo → Language → Login button |
| Screen reader | Button must announce "Login with Google" in current locale |
| Error announcement | Live region for OAuth error messages |
| Color contrast | Ensure button label on yellow background meets WCAG AA |
| Localization | All visible strings must come from i18n bundles |

---

## Responsive Behavior

| Breakpoint | Layout Changes |
|------------|----------------|
| Mobile (<768px) | Stacked layout; key visual scales down; CTA spans content width |
| Tablet (768–1024px) | Centered card over hero; CTA fixed width |
| Desktop (>1024px) | Full hero with overlaid login card on the left/lower area |

---

## Analytics Events (Optional)

| Event | Trigger | Properties |
|-------|---------|------------|
| screen_view | On mount | `{ screen: "login" }` |
| login_attempt | Click Google button | `{ method: "google" }` |
| login_success | Callback success | `{ user_id, method: "google" }` |
| login_error | Callback failure | `{ error_code, method: "google" }` |
| language_changed | Switcher action | `{ from, to }` |

---

## Implementation Notes

### Dependencies
- OAuth client (server-driven redirect; no client OAuth library strictly required)
- HTTP client for `/users/me` session probe
- i18n library (e.g., react-i18next / next-intl)

### Special Considerations
- Vietnamese is the apparent default locale; ensure all copy is keyed for translation
- Single CTA — keep the click target large and unambiguous
- Handle the case where the user is already authenticated (skip Login automatically)
- OAuth state/nonce must be validated on callback to prevent CSRF
- "Root Further" event logo (`mms_B.1_Key Visual`) is event-branded — confirm asset source before implementation

---

## Analysis Metadata

| Property | Value |
|----------|-------|
| Analyzed By | Screen Flow Discovery (momorph.screenflow) |
| Analysis Date | 2026-05-06 |
| Needs Deep Analysis | No (single-CTA screen) |
| Confidence Score | High |

### Next Steps
- [ ] Confirm post-login destination screen
- [ ] Confirm OAuth callback contract (cookie vs JWT)
- [ ] Confirm supported locales and default locale
- [ ] Get detailed design items via list_design_items during specs phase
- [ ] Extract styles via list_frame_styles during implementation phase
