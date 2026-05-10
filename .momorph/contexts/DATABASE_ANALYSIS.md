# Database Analysis

**Project**: Sun Annual Awards 2025 (SAA)
**Auth**: Supabase Auth (Google OAuth, single provider)
**Identity**: every signed-in user is anchored on `auth.users` (built-in).
This document defines the **app-owned** tables that live in the `public`
schema and extend the auth identity.

---

## Source screens analysed

| Screen ID | Screen Name | Spec | Drives |
| --------- | ----------- | ---- | ------ |
| `GzbNeVGJHz` | Login SAA | [`spec.md`](../specs/GzbNeVGJHz-login/spec.md) | profile auto-provisioning on first sign-in |
| `i87tDx10uM` | Homepage SAA | [`spec.md`](../specs/i87tDx10uM-homepage-saa/spec.md) | role-gated header items (US5), notifications panel (US4) |

Award categories (US2) and event datetime (US1) are **static** per plan
defaults Q3 + Q2 — they are NOT modelled in the database. Awards live in
[`lib/content/awards.ts`](../../lib/content/awards.ts) (i18n keys for
copy); the gala datetime lives in `NEXT_PUBLIC_EVENT_STARTS_AT`. If a
later plan flips Q3 to a CMS-backed awards table, append the entity here.

---

## Entities Identified

### 1. `profiles` (extends `auth.users`)

Why: Supabase's `auth.users` is opaque; we cannot add columns to it. To
attach app-specific metadata (display name, role) we maintain a 1:1
companion table keyed by `auth.users.id`.

**Drives**:
- Login `US3` — display name + avatar shown after OAuth (post-callback redirect).
- Homepage `US5` — admin-vs-regular role gate on the account menu's `Admin Dashboard` link, and on the `/admin` route's server-side check.
- Homepage `FR-013` — `getProfileRole(userId)` server helper called from `app/page.tsx` to compute `isAdmin` before passing to `<SiteHeader>`.

**Fields**:
| Column        | Type          | Constraints                                  | Source / Use                                                   |
| ------------- | ------------- | -------------------------------------------- | -------------------------------------------------------------- |
| `id`          | UUID          | PK; FK → `auth.users(id)` ON DELETE CASCADE  | Mirror of the auth user's ID.                                   |
| `email`       | VARCHAR       | NOT NULL                                     | Cached from `auth.users.email` for query convenience + audit.    |
| `full_name`   | VARCHAR       | NULL                                         | From Google `user_metadata.full_name`.                           |
| `avatar_url`  | VARCHAR       | NULL                                         | From Google `user_metadata.avatar_url`.                          |
| `role`        | VARCHAR       | NOT NULL, CHECK ∈ {`regular`,`admin`}, default `regular` | Drives Homepage US5 admin gating.       |
| `created_at`  | TIMESTAMPTZ   | NOT NULL, default `NOW()`                    | Audit.                                                           |
| `updated_at`  | TIMESTAMPTZ   | NOT NULL, default `NOW()`                    | Bumped by app code on edits (constitution §II — no triggers).    |

**Provisioning**: a row is INSERTed when a user first signs in via the
`/auth/callback` route handler (Login US2). Not on registration — Google
OAuth has no separate registration step.

### 2. `notifications`

Why: Homepage US4 (P2 auth-only) shows a bell with an unread badge that
opens a panel listing per-user items. Spec FR-011 (badge), FR-012 (panel),
FR-021 (graceful failure UX).

**Drives**:
- Bell badge — unread count derived from rows where `read_at IS NULL`.
- Panel content — cursor-paginated list ordered by `(created_at DESC, id DESC)` per plan Q20 (default `limit=20`).
- Aria-label freshness — `getUnreadCount(userId)` server-prefetched in `app/page.tsx`.

**Fields**:
| Column        | Type          | Constraints                                                          | Use                                                              |
| ------------- | ------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `id`          | BIGSERIAL     | PK                                                                   | Stable cursor key; smaller than UUID for index scans.             |
| `user_id`     | UUID          | NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE                    | Target user; RLS scopes by this column.                           |
| `type`        | VARCHAR       | NOT NULL, CHECK ∈ {`award_announcement`,`kudos_received`,`system`}   | Drives panel icon + grouping.                                     |
| `title`       | TEXT          | NOT NULL                                                             | Single-line headline rendered in the panel.                       |
| `body`        | TEXT          | NULL                                                                 | Optional longer message.                                          |
| `link_url`    | VARCHAR       | NULL                                                                 | Optional deep link the panel turns into a `<Link>`.               |
| `read_at`     | TIMESTAMPTZ   | NULL                                                                 | NULL ⇒ unread. UPDATE'd to `NOW()` when the user opens the panel. |
| `created_at`  | TIMESTAMPTZ   | NOT NULL, default `NOW()`                                            | Sort key (DESC).                                                  |

**Insertion**: outside the scope of this feature. Insert paths will be
added when admin tooling (announcement composer) and the Kudos pipeline
ship. For now `momorph.database` provisions the table + RLS so the
read-path UI can ship; INSERTs go via `service_role` (Supabase Studio
or a back-office cron).

---

## Entity Mapping

| Screen           | User stories               | Tables touched         | Operations                           |
| ---------------- | -------------------------- | ---------------------- | ------------------------------------ |
| Login SAA        | US2 (callback)             | `profiles`             | UPSERT on first sign-in              |
| Login SAA        | US3 (language)             | —                      | Locale persists in `saa_locale` cookie (no DB) |
| Homepage SAA     | US1 (countdown)            | —                      | Static env var; no DB                 |
| Homepage SAA     | US2 (awards grid)          | —                      | Static `lib/content/awards.ts`; no DB |
| Homepage SAA     | US3 (locale switch)        | —                      | Cookie; no DB                          |
| Homepage SAA     | US4 (notifications panel)  | `notifications`         | SELECT (cursor list) + UPDATE (mark read) |
| Homepage SAA     | US5 (account menu)         | `profiles`              | SELECT `role` for admin gating         |
| Homepage SAA     | US6 (Kudos cross-promo)    | —                      | Static; no DB                         |
| Homepage SAA     | US7 (floating widget)      | —                      | TBD per Q4                             |

---

## Data Flow

```
Google OAuth ──► auth.users ◄──┬── (1:1) ──► profiles
                               │              ├ id (PK + FK)
                               │              ├ email cached from auth.users
                               │              ├ full_name / avatar_url (Google metadata)
                               │              └ role  ──► Homepage US5 admin gating
                               │
                               └── (1:N) ──► notifications
                                              ├ user_id (FK)
                                              ├ type / title / body / link_url
                                              ├ read_at  (NULL = unread)
                                              └ created_at  ──► cursor pagination
```

**Read paths** (Homepage Server Component → server-side Supabase SSR client):

1. `app/page.tsx` calls `supabase.auth.getUser()` (Supabase) → `User | null`.
2. If authed: `getProfileRole(user.id)` queries `profiles.role` → drives `<AccountMenu role>`.
3. If authed: `getUnreadCount(user.id)` queries `notifications` → drives `<NotificationBell unreadCount>`.
4. Header renders Client islands with these props; bell panel re-fetches `/api/notifications` on first open.

**Write paths**:

- `/auth/callback` route handler UPSERTs `profiles` from Google OAuth claims (idempotent — keyed on `auth.users.id`).
- Account menu's `Sign out` calls `signOutAction` — clears Supabase session, no DB write.
- Bell panel's "mark all read" action UPDATEs `notifications.read_at` for rows where `user_id = auth.uid() AND read_at IS NULL` (RLS-scoped).
- Notification creation (admin announcements / Kudos pipeline) is **out of scope** for the Homepage feature; service_role only.

---

## RLS Policy Summary

Both tables have RLS enabled (constitution §II). Users access only their
own data via `auth.uid()` checks; the `service_role` bypasses RLS for
backend writes. The `is_admin()` SECURITY DEFINER function avoids
recursive RLS when checking admin status.

| Table          | SELECT                                                  | INSERT                       | UPDATE                                  | DELETE             |
| -------------- | ------------------------------------------------------- | ---------------------------- | --------------------------------------- | ------------------ |
| `profiles`     | own row OR `is_admin(auth.uid())`                       | only on `id = auth.uid()`    | only on `id = auth.uid()` (and not `role`) | service_role only |
| `notifications` | only `user_id = auth.uid()` OR `is_admin(auth.uid())`  | service_role / admin only    | only `user_id = auth.uid()` (read flag)  | service_role only |

`profiles.role` MUST NOT be self-mutable — the schema enforces this via
a row-level UPDATE policy that excludes role changes (`OLD.role = NEW.role`).

---

## Indexes

| Table          | Index                                              | Why                                                              |
| -------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| `profiles`     | `(email)`                                          | Audit/diagnostic lookups by email.                                |
| `profiles`     | `(role) WHERE role = 'admin'`                      | Cheap admin-list query for the (eventual) admin dashboard.        |
| `notifications` | `(user_id, created_at DESC, id DESC)`             | Cursor pagination on `(created_at, id)` per plan Q20.             |
| `notifications` | `(user_id) WHERE read_at IS NULL`                 | Cheap unread-count for the bell badge.                            |

PK indexes (`profiles.id`, `notifications.id`) are automatic. FK
columns are covered by the composite indexes above.

---

## Anti-patterns avoided

- ❌ No `is_deleted` boolean — `profiles` users get hard-deleted via `auth.users` cascade; `notifications` are append-only and stale rows are pruned by an out-of-scope cron, not a soft-delete flag.
- ❌ No `VARCHAR(n)` length limits — emails, names, URLs are unbounded.
- ❌ No `updated_at` triggers — app code bumps it on UPDATE (constitution §II).
- ❌ No session table — Supabase Auth owns it.
- ❌ No avatar binary storage — `avatar_url` points to Google CDN.

---

## Migration

Implementation lands in `supabase/migrations/<timestamp>_homepage_profiles_notifications.sql`.
Run with `supabase db reset` (dev) or `supabase migration up` (CI/prod).
The schema in [`database-schema.sql`](database-schema.sql) is the
canonical reference; the migration file is a verbatim copy plus the
metadata header Supabase requires.
