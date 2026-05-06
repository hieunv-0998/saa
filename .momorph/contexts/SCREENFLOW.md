# Screen Flow Overview

## Project Info
- **Project Name**: SAA 2025 (Sun* Awards)
- **Figma File Key**: 9ypp4enmFmdK3YAFJLIu6C
- **Figma URL**: https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C
- **Created**: 2026-05-06
- **Last Updated**: 2026-05-06

---

## Discovery Progress

| Metric | Count |
|--------|-------|
| Total Screens | 1 (in scope so far) |
| Discovered | 1 |
| Remaining | TBD |
| Completion | In progress |

---

## Screens

| # | Screen Name | Frame ID | Figma Link | Status | Detail File | Predicted APIs | Navigations To |
|---|-------------|----------|------------|--------|-------------|----------------|----------------|
| 1 | Login | GzbNeVGJHz | https://www.figma.com/design/9ypp4enmFmdK3YAFJLIu6C?node-id=662-14387 | discovered | screen_specs/login.md | `GET /auth/google`, `GET /auth/google/callback`, `GET /users/me` | Dashboard / Home (post-login), Google OAuth (external) |

---

## Navigation Graph

```mermaid
flowchart TD
    subgraph Auth["Authentication Flow"]
        Login[Login]
    end

    subgraph External["External"]
        Google[Google OAuth]
    end

    subgraph Main["Main Application"]
        Home[Home / Dashboard - TBD]
    end

    Login -->|Click 'LOGIN With Google'| Google
    Google -->|OAuth callback success| Home
    Login -.->|Language switch| Login
```

---

## Screen Groups

### Group: Authentication
| Screen | Purpose | Entry Points |
|--------|---------|--------------|
| Login | Single sign-on via Google for SAA 2025 | App launch, unauthenticated route guard, logout redirect |

---

## API Endpoints Summary

| Endpoint | Method | Screens Using | Purpose |
|----------|--------|---------------|---------|
| /auth/google | GET | Login | Initiate Google OAuth flow (redirect to Google) |
| /auth/google/callback | GET | Login | Handle OAuth callback, exchange code for session/JWT |
| /users/me | GET | Login (post-auth), others (TBD) | Fetch authenticated user profile |
| /i18n/locales | GET (optional) | Login | Load language resources for the language switcher |

---

## Data Flow

```mermaid
flowchart LR
    subgraph Client["Frontend"]
        Login[Login Screen]
    end

    subgraph API["Backend API"]
        AuthAPI[Auth Service]
        UserAPI[User Service]
    end

    subgraph IdP["Identity Provider"]
        Google[(Google OAuth)]
    end

    Login -->|GET /auth/google| AuthAPI
    AuthAPI -->|302 Redirect| Google
    Google -->|code -> /auth/google/callback| AuthAPI
    AuthAPI -->|Session / JWT| Login
    Login -->|GET /users/me| UserAPI
```

---

## Technical Notes

### Authentication Flow
- Google OAuth 2.0 single sign-on (no email/password form on this screen)
- Session or JWT issued by backend after callback
- Token storage strategy TBD (httpOnly cookie recommended)

### Internationalization
- Language switcher present in header (default appears to be Vietnamese based on copy)
- Supported locales TBD (at least Vietnamese; English likely)

### State Management
- Global auth store TBD (Zustand / Redux / Context)
- Language preference persisted (localStorage / cookie)

### Routing
- `/login` is a public route
- All other routes protected behind auth guard that redirects to `/login`

---

## Discovery Log

| Date | Action | Screens | Notes |
|------|--------|---------|-------|
| 2026-05-06 | Initial discovery | Login | Google SSO only; Vietnamese copy; key visual + footer |

---

## Next Steps

- [ ] Discover remaining screens (post-login Home / Dashboard, etc.)
- [ ] Confirm OAuth callback contract with backend team
- [ ] Confirm supported locales for language switcher
- [ ] Verify navigation target after successful login
