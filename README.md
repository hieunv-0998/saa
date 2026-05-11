# SAA — Sun Annual Awards 2025

Next.js 16 App Router + Supabase Auth (Google OAuth, single provider). The
project lives behind a Sun*-domain email allowlist; everything outside the
public marketing surface requires sign-in.

## Quick start

```bash
# Use Node 22 (the project pins it via nvm)
nvm use 22
npm ci

# Bring up the local Supabase stack (Postgres + Auth + Studio)
supabase start

# Apply migrations
supabase migration up   # or: docker exec -i supabase_db_<project> psql -U postgres -d postgres < supabase/migrations/<file>.sql

# Run the dev server
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Routes

### Public

| Path             | Purpose                                                                 | Owned by                                                 |
| ---------------- | ----------------------------------------------------------------------- | -------------------------------------------------------- |
| `/`              | Homepage SAA — hero + countdown + awards grid + Kudos promo + widget    | [app/page.tsx](app/page.tsx)                              |
| `/login`         | OAuth landing with Google sign-in                                       | [app/(auth)/login/page.tsx](<app/(auth)/login/page.tsx>)  |
| `/auth/callback` | OAuth callback — exchanges code, allowlists email, UPSERTs `profiles`   | [app/auth/callback/route.ts](app/auth/callback/route.ts)  |

### Authenticated (middleware-enforced)

| Path        | Purpose                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------- |
| `/profile`  | Stub. Real profile UX TBD.                                                                |
| `/admin`    | Stub. Additionally checks `profiles.role = 'admin'`; redirects others to `/`.             |

### API (JSON, auth-gated by handler)

| Path                              | Method | Purpose                                                                       |
| --------------------------------- | ------ | ----------------------------------------------------------------------------- |
| `/api/notifications`              | GET    | Cursor-paginated list for the authed user. Query: `?cursor=&limit=`.          |
| `/api/notifications/unread-count` | GET    | `{ unreadCount: number }` for the authed user. Drives the header bell badge.  |

Middleware skips `/api/*` so handlers return JSON 401 to fetch callers
instead of HTML redirects to `/login`.

## Environment

Copy [.env.example](.env.example) to `.env.local` and fill in:

| Variable                          | Notes                                                                                           |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`        | Supabase API origin (`http://127.0.0.1:54321` for the local CLI stack).                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | Publishable anon key.                                                                            |
| `SUPABASE_SERVICE_ROLE_KEY`       | Server-only — never exposed to the client bundle. Used by privileged server operations.          |
| `NEXT_PUBLIC_SITE_URL`            | OAuth `redirectTo` origin (`http://localhost:3000` in dev).                                      |
| `ALLOWED_EMAIL_DOMAINS`           | Comma-separated email-domain allowlist. `/auth/callback` signs out users outside this list.       |
| `NEXT_PUBLIC_EVENT_STARTS_AT`     | ISO-8601 with timezone offset. Drives the Homepage countdown.                                    |

## Scripts

```bash
npm run dev         # next dev (Turbopack)
npm run build       # production build
npm run start       # serve the production build
npm run lint        # ESLint
npm test            # Vitest + RTL + jsdom
npm run typecheck   # tsc --noEmit
```

## Database

Schema lives in [.momorph/contexts/database-schema.sql](.momorph/contexts/database-schema.sql)
(canonical reference) and is applied via Supabase migrations in
[supabase/migrations/](supabase/migrations/). See
[.momorph/contexts/DATABASE_ANALYSIS.md](.momorph/contexts/DATABASE_ANALYSIS.md)
for the per-screen entity mapping + RLS policy summary, and
[.momorph/contexts/DATABASE_DESIGN.mmd](.momorph/contexts/DATABASE_DESIGN.mmd)
for the ERD.

Tables:
- `profiles` — extends `auth.users` 1:1 with `role` (regular/admin) + Google metadata.
- `notifications` — per-user inbox feeding the bell + panel.

Both tables have RLS enabled AND forced.

## Architecture notes

- **Server Components by default**; `'use client'` only for browser-API needs (countdown clock, popovers, language switcher).
- **Auth state flows top-down**: `app/page.tsx` calls `getUser()` once + `Promise.all([getProfileRole(), getUnreadCount()])`, and passes props to `<SiteHeader>`. Auth-only islands (bell + account menu) don't render in HTML for unauthenticated visitors (FR-010).
- **i18n** via `next-intl` with a `saa_locale` cookie. Default `vi`; supported `vi` / `en`.
- **Tailwind v4** with `@theme inline` tokens in [app/globals.css](app/globals.css). No raw color/spacing/font literals in components.
- **Test-first** per [.momorph/constitution.md](.momorph/constitution.md) §III. Unit/integration via Vitest + RTL + jsdom; E2E (TBD) via Playwright + axe-playwright.
