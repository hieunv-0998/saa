# Implementation Plan: Sun* Kudos — Live Board

**Frame**: `MaZUn5xHXZ-sun-kudos-live-board`
**Date**: 2026-05-12
**Spec**: [`spec.md`](./spec.md)

---

## Summary

Ship the Sun\* Kudos Live Board (Figma frame `MaZUn5xHXZ`) at the existing canonical route **`/sun-kudos`** under `app/(authenticated)/`. The screen surfaces 4 major regions (hero with dual CTA, Highlight Kudos carousel + Spotlight board, All Kudos paginated feed, sidebar with stats + leaderboard) backed by a new Postgres schema for kudos / likes / hashtags / departments / images / secret-boxes / special-days.

**Primary requirement** (per spec): authenticated Sunners can browse highlight + all Kudos, send Kudos via a dialog, like other Kudos (with special-day +2 bookkeeping), search/navigate to profiles, explore the Spotlight name-cloud, view personal stats, and open Secret Boxes.

**Technical approach**: build the screen as a Server Component that prefetches all initial data (Highlight, **first batch** of feed, Spotlight nodes, activity ticker, stats, leaderboard), hydrate that into **TanStack Query v5** on the client to enable `refetchOnWindowFocus` revalidation (per resolved Q8) and optimistic like updates (FR-013). Filters drive URL search-params (`?hashtag=&department=`). The **All Kudos feed uses a manual `Load more` button** (revamped Q7 resolution, 2026-05-12) — the accumulator is held in client state and is NOT serialised to the URL. No real-time / WebSocket / SSE channels.

> **Route alignment**: the spec uses `/kudos` colloquially; the canonical path **already wired into Homepage SAA + Awards Information via `ROUTES.sunKudos`** is `/sun-kudos` (see [`lib/routes.ts:6`](../../../lib/routes.ts#L6) and 5 referencing call sites). Plan locks `/sun-kudos`; spec callouts to `/kudos` are read as the same surface.

---

## Technical Context

| Concern              | Decision                                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language/Framework   | TypeScript 5 (strict) · Next.js 16 App Router · React 19                                                                                                                                                                                                |
| Primary deps         | Existing: `@supabase/ssr 0.10.2`, `@supabase/supabase-js 2.105.3`, `next-intl 4.11.0`, `zod 4.4.3`, `tailwindcss 4`. **New**: `@tanstack/react-query ^5` (justified below).                                                                                |
| Database             | Supabase Postgres. New migration creates 7 tables (`kudos`, `kudos_hashtags`, `hashtags`, `departments`, `likes`, `kudos_images`, `secret_boxes`, `special_days`) with RLS.                                                                              |
| Testing              | Vitest 4 + Testing Library (already installed; 25 colocated `*.test.tsx` files passing). `playwright 1.59` installed but **no Playwright project configured** — see Risks.                                                                                |
| State management     | TanStack Query v5 for server cache (Highlight, feed, Spotlight, stats, leaderboard, activity). URL search-params for filter/page deep-link. Component state for carousel index, pan/zoom transform, overlay/lightbox open. No global store added.        |
| API style            | Next.js Route Handlers under `app/api/...` thin-wrapping `lib/kudos/*` server-only service modules.                                                                                                                                                      |
| Auth                 | Middleware-gated globally; `/sun-kudos` sits under `(authenticated)/` per the established pattern. No per-action gates inside the page (resolved Q1).                                                                                                    |
| Styling              | Tailwind 4 utility classes consuming the `@theme inline` CSS variables in [`app/globals.css`](../../../app/globals.css). Tokens new to this feature (`--color-kudos-*`) added under the same convention.                                                  |
| i18n                 | `next-intl` flat dot-keys in [`lib/i18n/messages/{vi,en}.json`](../../../lib/i18n/messages). New namespace `kudosBoard.*` (extending existing `kudos.*` used by `KudosPromo`).                                                                              |
| Server module guard  | Use `import 'server-only'` (already installed) in `lib/kudos/*` service modules per the Homepage / Awards convention.                                                                                                                                    |

---

## Constitution Compliance Check

*GATE: Must pass before implementation can begin.*

| Constitution rule (§)                                  | Plan compliance                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §I file ≤300 lines, single responsibility               | The page is large; split aggressively. Hero/CTA, Filter, Carousel, Spotlight, Feed, Sidebar, Pagination, Kudos Card, etc. are separate files under `components/kudos/`. No file expected >250 lines.                                                                                                       |
| §I PascalCase components / kebab-case files             | `components/kudos/highlight-carousel.tsx` exports `HighlightCarousel`; matches Awards Information convention.                                                                                                                                                                                              |
| §I camelCase identifiers / SCREAMING_SNAKE constants    | Followed (e.g., `KUDOS_PAGE_SIZE = 20`).                                                                                                                                                                                                                                                                  |
| §II Server Components default                           | `app/(authenticated)/sun-kudos/page.tsx` is an async Server Component. `'use client'` is opt-in for: heart toggle, carousel arrows, pan/zoom, search overlay, filter dropdown, image lightbox, **All Kudos `Load more` accumulator**. Initial fetch happens server-side; subsequent batches go through `GET /api/kudos`.                                  |
| §II `@supabase/ssr` server client                       | All `lib/kudos/*` queries use `createClient()` from [`lib/supabase/server.ts`](../../../lib/supabase/server.ts).                                                                                                                                                                                          |
| §II thin route handlers                                 | `app/api/kudos/route.ts`, `app/api/kudos/:id/like/route.ts`, `app/api/users/search/route.ts` are <40 LOC each — they do Zod input, auth check, delegate to `lib/kudos/*`, return JSON.                                                                                                                     |
| §II RLS enabled on user-facing tables                   | Migration enables RLS on all 7 new tables; policies authored alongside (see Architecture → Backend → DB).                                                                                                                                                                                                |
| §II generated types committed                           | After the migration lands, regenerate [`types/database.types.ts`](../../../types/database.types.ts) (currently a placeholder) in the same PR.                                                                                                                                                            |
| §II Zod at boundaries                                   | Every Route Handler validates input via Zod schemas in `lib/kudos/validation.ts` and `lib/users/validation.ts`. (No Server Actions on this feature — see Architecture decision.)                                                                                                                          |
| §II Tailwind only, design tokens via CSS vars           | New tokens added to `app/globals.css` under `@theme inline`. No inline `style=`.                                                                                                                                                                                                                          |
| §III tests-first (Red → Green → Refactor)               | Each task in `tasks.md` will start with the test. Vitest covers components, hooks, services. Playwright deferred (see Risks).                                                                                                                                                                            |
| §III 80% unit/integration; E2E for P1                   | Vitest target ≥80% across `components/kudos/` + `lib/kudos/`. P1 user stories (US1 / US2 / US3 / US4 / US6 / US9) get Playwright coverage **after** the Playwright project is set up — tracked as a follow-up.                                                                                            |
| §IV OWASP                                                | RLS on every Kudos table; sender-cannot-like-own enforced both at DB (`CHECK`) and service layer; one-like-per-user via unique constraint; `XSS` mitigated by React's escape + DOMPurify on Kudos message render if HTML is ever permitted (default: plain-text); CSRF via Supabase Auth + same-origin checks. |
| §V Responsive WCAG AA                                   | Mobile-first; two-column at `lg+`, stack below. Touch targets ≥44×44. Heading order, combobox patterns, `aria-pressed` heart, ticker `aria-live="polite"` (per spec a11y section). Layout validated at 360 / 768 / 1280 px before merge (constitution §V checklist).                                       |
| §II Next `<Image>`, `<Link>`, `<Script>`                | Avatar + KV background + Kudos image gallery thumbnails + decorative Spotlight backplate MUST use `next/image` with explicit `width`/`height` or `fill`. All in-app navigation (Kudos detail, profile, header, footer, hashtag chip when it sets URL params) MUST use `next/link`. No raw `<img>` / `<a>`. |
| §I explicit exports, no default-export barrels          | Every new file uses **named exports** (e.g., `export function HighlightCarousel(...)`). The single `index.ts` barrels permitted are in `components/ui/` and `lib/kudos/` to keep import paths short, but they MUST re-export by name (no `export { default } from …`).                                       |
| §IV CORS explicit                                       | Route handlers under `app/api/...` are same-origin only (Next 16 default; no CORS headers added). Any future cross-origin caller would have to be explicitly allowlisted in middleware.                                                                                                                       |
| §IV Error handling — no stack-trace leakage             | Route handlers return generic `{ error: { code, message } }` payloads with 4xx/5xx codes. Stack traces are logged server-side via `console.error` only. Production error responses MUST go through a small `lib/api/respond.ts` helper that strips internals.                                                |
| §IV `npm audit` in CI                                   | Phase 1 step 1 + Phase 4 step 23 both run `npm audit`. CI gate: high/critical CVEs block merge.                                                                                                                                                                                                              |

### Violations / new dependencies justified

| Violation / Δ                                      | Justification                                                                                                                                                                                                                                                                                                                                                            | Alternative rejected                                                                                                                                                                                       |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **NEW dep**: `@tanstack/react-query` ^5            | The board has ≥7 independent client-side data queries that must (a) revalidate on tab focus (resolved Q8), (b) support optimistic mutations (heart toggle, send Kudos), (c) invalidate keyed by filter / page. Hand-rolling this on top of Server Components alone would be substantial bespoke code and re-invents `useQuery` / `useMutation`.                              | Pure RSC with Server-Action revalidation: requires a full route revalidation to surface tab-focus changes — too coarse for the heart toggle + ticker UX. SWR considered but team has zero existing fixture. |
| Carousel + Lightbox + Pan-Zoom: build vs. library  | **Build in-house** — adopt no third-party UI library. We need a tight Tailwind 4 footprint + pixel-accurate Figma compliance + custom `aria-pressed` semantics. A library pull (`embla-carousel`, `react-zoom-pan-pinch`) would be ~30 KB of bundle for behaviours we can implement in ~200 LOC each.                                                                          | Pulling `embla-carousel` was considered; the team's current pattern is to build primitives in `components/ui/`.                                                                                              |

---

## Architecture Decisions

### Frontend approach

- **Component pattern**: feature-based. Page-specific organism components live under `components/kudos/`; reusable primitives (Button, Card, Input, Avatar, Dialog, Combobox, Pagination, Toast, Tooltip, Lightbox) live under `components/ui/`.
- **Styling**: Tailwind 4 utilities + CSS-variable design tokens (new `--color-kudos-card`, `--color-kudos-bg`, `--color-kudos-heart-active`, etc., per the conventions already in [`app/globals.css`](../../../app/globals.css)).
- **Data fetching**:
  - Server: initial data fetched in the page's RSC via `lib/kudos/*` service functions. Hydrated into the QueryClient via `HydrationBoundary`.
  - Client: `useQuery` keyed by query name + filter params; `useMutation` for heart toggle (optimistic) and send Kudos. `refetchOnWindowFocus: true` (default) on every query.
- **URL state**: `/sun-kudos?hashtag=<id>&department=<id>&page=<n>` is the canonical deep-link. Filter changes reset `page=1`.
- **Forms / validation**: Zod for client + server. The send-Kudos dialog is out-of-scope this plan but the input field (`A.1`) is the trigger; we expose a stub component that opens a placeholder dialog until the dialog spec lands.

### Backend approach

- **DB schema** (new migration `20260512<HHMMSS>_kudos_board.sql`):
  - `departments(id, name, slug, display_order)` — admin-seeded for v1; small reference table.
  - `hashtags(id, name, slug, created_at)` — seeded list; growth allowed via admin pipeline (future).
  - `kudos(id, sender_id, recipient_id, message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000), created_at, like_count INT NOT NULL DEFAULT 0, has_attachments BOOL NOT NULL DEFAULT false)` — denormalised `like_count` for ranking, refreshed by `trg_kudos_like_count`. Message length 1-2000 chars (TBD with product if 2000 needs to change; matches Slack-style soft cap).
  - `kudos_hashtags(kudos_id, hashtag_id)` — many-to-many.
  - `kudos_images(id, kudos_id, storage_path, position)` — max 5 per kudos enforced via Postgres `CHECK`.
  - `likes(id, kudos_id, user_id, credit_amount, created_at)` — `credit_amount` is 1 or 2 (special-day); `UNIQUE(kudos_id, user_id)`; `CHECK (user_id != (SELECT sender_id FROM kudos WHERE id = kudos_id))` enforced at insert via trigger.
  - `secret_boxes(id, owner_id, opened_at, reward_payload jsonb)` — per spec; `opened_at IS NULL` means unopened.
  - `special_days(id, starts_at, ends_at, like_credit_amount)` — admin-managed; consulted on every like.
  - Indices on `(recipient_id, created_at DESC)`, `(sender_id, created_at DESC)`, `(like_count DESC, created_at DESC)` for the Highlight rank query, `(user_id)` on `likes` for the per-user "did I like?" check.
- **RLS** (constitution §IV):
  - `kudos`: SELECT for any authenticated user; INSERT requires `sender_id = auth.uid()` and `sender_id != recipient_id` (no thanking yourself); UPDATE/DELETE forbidden for normal users (admin path uses `service_role`).
  - `likes`: SELECT for any authenticated user (needed to render heart state); INSERT requires `user_id = auth.uid()` and `user_id != kudos.sender_id` (DB-side guard); DELETE requires `user_id = auth.uid()`; no UPDATE.
  - `secret_boxes`: SELECT/UPDATE only when `owner_id = auth.uid()`.
  - `special_days`, `departments`, `hashtags`: SELECT to all authenticated; write restricted to `service_role`.
- **Supabase Storage**: a new private bucket `kudos-images` is provisioned alongside the migration. RLS on `storage.objects` for that bucket:
  - SELECT: any authenticated user (Kudos cards expose images publicly within the org).
  - INSERT: authenticated; the uploader path MUST start with `${auth.uid()}/` (per-user prefix) so users cannot overwrite each other's uploads.
  - UPDATE / DELETE: forbidden for normal users (`service_role` only for admin moderation).
  - `kudos_images.storage_path` stores the bucket-relative path (e.g., `${auth.uid()}/${kudosId}/${uuid}.webp`).
  - The send-Kudos dialog spec will detail the upload UX; this plan only provisions the bucket + policies so the column constraint is honoured from day one.
- **Like-count trigger** (`trg_kudos_like_count`):
  ```sql
  CREATE FUNCTION fn_kudos_like_count() RETURNS trigger AS $$
  BEGIN
    IF TG_OP = 'INSERT' THEN
      UPDATE kudos SET like_count = like_count + 1 WHERE id = NEW.kudos_id;
      RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
      UPDATE kudos SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.kudos_id;
      RETURN OLD;
    END IF;
    RETURN NULL;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER;

  CREATE TRIGGER trg_kudos_like_count
    AFTER INSERT OR DELETE ON likes
    FOR EACH ROW EXECUTE FUNCTION fn_kudos_like_count();
  ```
  `SECURITY DEFINER` is required because the executing role (`authenticated`) cannot UPDATE `kudos` directly (RLS forbids it). A second trigger `trg_kudos_no_self_like` runs `BEFORE INSERT ON likes` and rejects rows where `NEW.user_id = (SELECT sender_id FROM kudos WHERE id = NEW.kudos_id)`.
- **Service layer** (`lib/kudos/`):
  - `lib/kudos/queries.ts` — typed reads (`getHighlight`, `getAllKudosPage`, `getSpotlight`, `getActivityTicker`, `getMyStats`, `getGiftLeaderboard`, optional `getRankUpLeaderboard` per Q13). **Note**: `getRankUpLeaderboard` has **no obvious source column** in the current schema — the rank-up concept needs either (a) a derived `recent_rank_ups` view that tracks `kudos_received_count` threshold crossings, or (b) a new `profile_rank_changes(user_id, new_star_level, changed_at)` audit table. **Pending Q13**; if "in scope", a follow-up plan addendum specs the source. If "out of scope" (default), this function is not implemented.
  - `lib/kudos/mutations.ts` — `toggleLike(kudosId)`, `sendKudos(payload)` (out-of-scope stub), `openNextSecretBox()`.
  - `lib/kudos/validation.ts` — Zod schemas.
  - `lib/users/search.ts` — backs `A.2` overlay (Q14 keeps this server-side only).
- **API routes** (thin wrappers per §II — Route Handlers, NOT Server Actions, so the Kudos board's data path is uniform and observable via DevTools network panel):
  - `GET /api/kudos` — batched feed (`?page=N&limit=20&hashtag=…&department=…`). Response: `{ items, page, limit, total, totalPages }`. Called on screen mount (page=1) AND on every `Load more` click (page=N+1).
  - `POST /api/kudos` — create new Kudos (called by the send-Kudos dialog stub). Body validated by Zod (recipient_id, message, hashtags[], image paths[]).
  - `GET /api/kudos/highlight` — top-5 Kudos by `like_count` (filter-aware).
  - `GET /api/kudos/spotlight` — recipient nodes + total `<N> KUDOS` (filter-aware).
  - `GET /api/kudos/activity` — recent activity rows for the ticker.
  - `GET /api/kudos/me/stats` — D.1 stats for the viewer.
  - `GET /api/kudos/leaderboard/gifts` — D.3 top-10 gift recipients (+ optional `/rank-ups` per Q13, behind flag).
  - `POST /api/kudos/:id/like` and `DELETE /api/kudos/:id/like` — like / unlike. POST response returns the new `like_count` and the `credit_amount` applied so the client can refund correctly (FR-015).
  - `GET /api/hashtags` — directory for the Hashtag filter dropdown. Static / long-cached; revalidate on mount.
  - `GET /api/departments` — directory for the Phòng ban filter dropdown. Same caching.
  - `GET /api/users/search?q=` — Sunner directory (`A.2` overlay only; `B.7.3` is client-side, no API).
  - `GET /api/users/:id/spotlight-detail` — lazy-loaded per-node detail (latest Kudos preview, time received) for the Spotlight hover tooltip (per TR-004 eager-vs-lazy split).
  - `POST /api/secret-boxes/next` — opens the next unopened Secret Box for the viewer.

  > **Server Action vs Route Handler**: this plan deliberately picks **Route Handlers** for every write path so the client (which already runs TanStack Query for reads) uses a single, uniform interaction model. The constitution §II permits both; consistency wins.
- **Trigger / consistency invariants**:
  - `kudos.like_count` is a **count of like rows** (number of distinct users who liked this Kudos). Trigger increments by **1** per insert / decrements by **1** per delete — NEVER by `credit_amount`. This is the number displayed on the heart chip on a Kudos card (e.g., "10").
  - **`hearts_received`** for a sender (shown in D.1.4 "Số tim bạn nhận được") is the **`SUM(credit_amount)`** across all likes on their Kudos. It can exceed `like_count` because special-day likes contribute 2. This metric is **derived on demand** by `getMyStats()` (`SELECT SUM(credit_amount) FROM likes l JOIN kudos k ON l.kudos_id = k.id WHERE k.sender_id = $userId`) — NOT denormalised. If perf becomes an issue we can add a materialised view; default is plain aggregate query with indexed JOIN.
  - SC-004 enforces both invariants — integration tests assert them after every mutation path (like, unlike, special-day-like, special-day-unlike).

### Integration points

- **Existing services**: reuse `createClient()` server/browser helpers, `middleware.ts` auth gate, `KudosPromo` (now lives at `components/promotions/kudos-promo.tsx` — already links to `ROUTES.sunKudos`).
- **Shared components**: `SiteHeader` + `SiteFooter` from `components/layout/` (active nav for `sun-kudos` already wired — verify `site-header.tsx:69` and `mobile-nav-toggle.tsx:87`).
- **API contracts**: predicted in spec §API Dependencies; concrete shapes in this plan's `lib/kudos/queries.ts` types.

---

## Project Structure

### Documentation (this feature)

```text
.momorph/specs/MaZUn5xHXZ-sun-kudos-live-board/
├── spec.md              # Existing — feature specification (resolved Q1/Q7/Q8/Q12/Q14)
├── plan.md              # This file
├── tasks.md             # Next: /momorph.tasks
└── (research.md)        # Not authored separately — research integrated into this plan
```

### Source code — new files (proposed)

```text
app/
├── (authenticated)/
│   └── sun-kudos/
│       ├── page.tsx                    # Server Component: prefetch all initial data, render Hydration boundary
│       ├── kudos-board-client.tsx      # 'use client' — HydrationBoundary + section layout, consumes prefetched queries
│       ├── loading.tsx                 # Skeleton state during initial fetch
│       └── error.tsx                   # Route-level error boundary (Next.js convention)
└── api/
    ├── kudos/
    │   ├── route.ts                    # GET (paginated feed) + POST (create kudos)
    │   ├── highlight/route.ts          # GET top-5
    │   ├── spotlight/route.ts          # GET nodes + total
    │   ├── activity/route.ts           # GET ticker rows
    │   ├── leaderboard/
    │   │   ├── gifts/route.ts          # GET D.3 top-10 gift recipients
    │   │   └── (rank-ups/route.ts)     # GET top-10 rank-ups — Conditional on Q13 (feature-flagged)
    │   ├── me/stats/route.ts           # GET D.1 stats for viewer
    │   └── [id]/like/route.ts          # POST + DELETE — toggle like
    ├── hashtags/route.ts               # GET directory for Hashtag filter dropdown
    ├── departments/route.ts            # GET directory for Phòng ban filter dropdown
    ├── users/
    │   ├── search/route.ts             # GET ?q= — directory search (A.2 overlay)
    │   └── [id]/spotlight-detail/route.ts # GET — lazy detail for Spotlight hover (TR-004)
    └── secret-boxes/next/route.ts      # POST — open next unopened box for viewer

components/
├── ui/                                 # NEW primitives (each with .test.tsx)
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── avatar.tsx
│   ├── badge.tsx                       # star-count badge
│   ├── tooltip.tsx
│   ├── dialog.tsx                      # primitive used by send-Kudos dialog later
│   ├── combobox.tsx                    # used by filter dropdowns + user-search overlay
│   ├── pagination.tsx
│   ├── lightbox.tsx                    # image gallery zoom
│   └── toast.tsx                       # + ToastProvider
└── kudos/
    ├── hero.tsx                        # A_KV Kudos banner
    ├── compose-cta.tsx                 # A.1 pill input (opens send-Kudos dialog)
    ├── search-sunner-cta.tsx           # A.2 pill (opens user-search overlay)
    ├── user-search-overlay.tsx         # Overlay listing /api/users/search results
    ├── filter-bar.tsx                  # B.1.1 + B.1.2
    ├── hashtag-dropdown.tsx
    ├── department-dropdown.tsx
    ├── highlight-carousel.tsx          # B.2 + B.5 (arrows + indicator)
    ├── highlight-card.tsx              # B.3 card layout
    ├── spotlight-board.tsx             # B.7 canvas
    ├── spotlight-search.tsx            # B.7.3 in-place filter (no API)
    ├── spotlight-pan-zoom.tsx          # B.7.2 toggle
    ├── activity-ticker.tsx             # Inside B.7
    ├── all-kudos-feed.tsx              # C.2 list + manual `Load more` button (accumulator client state)
    ├── kudos-card.tsx                  # C.3 / C.5–C.7
    ├── kudos-card-image-strip.tsx      # C.3.6
    ├── kudos-card-actions.tsx          # C.4 heart + copy-link
    ├── sidebar.tsx                     # D wrapper (independent scroll)
    ├── stats-block.tsx                 # D.1
    ├── secret-box-button.tsx           # D.1.8 ("Mở quà")
    └── leaderboard.tsx                 # D.3 (and D.2 if Q13 says yes)

lib/
├── kudos/
│   ├── queries.ts                      # server-only typed reads (getHighlight, getAllKudosPage, getSpotlight, getActivity, getMyStats, getGiftLeaderboard, getRankUpLeaderboard*)
│   ├── mutations.ts                    # server-only typed writes (toggleLike, sendKudos, openNextSecretBox)
│   ├── validation.ts                   # Zod schemas for inputs (kudosCreate, likeToggle, paginationParams, filterParams)
│   ├── ranking.ts                      # Highlight rank helpers (top-N by like_count tie-broken by recency)
│   ├── star-levels.ts                  # Pure helper: 1★ ≥10, 2★ ≥20, 3★ ≥50 (per spec FR-019); >3 tier deferred per Q5
│   ├── format.ts                       # formatKudosTimestamp(date) → 'HH:mm - MM/DD/YYYY'; formatTickerTimestamp(date) → 'HH:MMPM'
│   ├── query-keys.ts                   # TanStack Query key registry — single source for invalidation patterns
│   └── use-pan-zoom.ts                 # NEW (Spotlight) — co-located with the feature it serves; pattern after lib/awards/use-scroll-spy.ts
├── users/
│   ├── search.ts                       # server-only directory search backing /api/users/search
│   └── validation.ts                   # Zod schemas (q: 1..100 chars)
├── secret-boxes/
│   └── service.ts                      # server-only open-next
└── kudos-board/
    ├── url-state.ts                    # parse/serialize ?hashtag=&department=&page=; resetPage on filter change. Single-filter changes preserve the other filter's URL param.
    └── query-client.tsx                # 'use client' — QueryClientProvider factory consumed by app/layout.tsx

hooks/                                  # NEW directory — root-level per constitution §I (first feature to need cross-cutting hooks)
├── use-clipboard.ts                    # NEW — wraps navigator.clipboard.writeText, returns { copy, supported }
├── use-debounce.ts                     # NEW — value debouncer for search inputs (used by A.2 overlay)
├── use-focus-trap.ts                   # NEW — overlay + dialog focus management
└── use-window-key.ts                   # NEW — Esc-to-close helper (also handles arrow keys for combobox)

# Note: lib/kudos/use-pan-zoom.ts (Spotlight-specific) is co-located under lib/kudos/ (not hooks/),
# matching the existing convention from lib/awards/use-scroll-spy.ts.

types/
└── kudos.ts                            # Shared frontend types derived from generated DB types

supabase/
├── migrations/
│   └── 20260512<HHMMSS>_kudos_board.sql # Tables + RLS + indices + triggers
└── seed.sql                             # MODIFY — append department + hashtag seed rows (idempotent INSERTs)

tests/
└── factories/
    └── kudos.ts                         # NEW — factory helpers for kudos / likes / users / secret-boxes used by integration tests
```

### Modified files

| File                                                  | Change                                                                                                                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/layout.tsx`                                      | Mount `<QueryClientProvider>` + `<ToastProvider>` once at the root; both providers are client-only and wrap `{children}`.                                                                                            |
| `app/globals.css`                                     | Add Kudos design tokens (`--color-kudos-card`, `--color-kudos-bg`, `--color-kudos-heart-active`, etc.) under `@theme inline`.                                                                                       |
| `lib/i18n/messages/vi.json` + `en.json`               | Add `kudosBoard.*` namespace (sibling of existing `kudos.*` used by `KudosPromo`) covering: `heroTitle` ("Hệ thống ghi nhận và cảm ơn"), `composePlaceholder` ("Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?"), `searchSunnerCta` ("Tìm kiếm profile Sunner"), `spotlightSearchPlaceholder` ("Tìm kiếm"), section titles (HIGHLIGHT KUDOS / SPOTLIGHT BOARD / ALL KUDOS), filter labels (Hashtag / Phòng ban), stats labels (`Số Kudos bạn nhận được:` etc.), leaderboard titles (`10 SUNNER CÓ SỰ THĂNG HẠNG MỚI NHẤT` / `10 SUNNER NHẬN QUÀ MỚI NHẤT`), empty-state copy (`Hiện tại chưa có Kudos nào.`, `Chưa có dữ liệu`), star-level tooltip lines (1★/2★/3★), copy-link toast (`Link copied — ready to share!`), clipboard-fallback toast (placeholder pending Q4), validation messages (required, max-100). |
| `types/database.types.ts`                             | Regenerate via `supabase gen types` after the migration lands; commit in the same PR.                                                                                                                                |
| `lib/routes.ts`                                       | No change — `sunKudos: '/sun-kudos'` already exists. (We do NOT introduce `/kudos`.)                                                                                                                                  |
| `package.json` + `package-lock.json`                  | Add `@tanstack/react-query ^5`; run `npm audit` per constitution §IV.                                                                                                                                                |
| `components/promotions/kudos-promo.tsx`               | No change unless implementation surfaces a copy/accessibility issue — `KudosPromo` already targets `ROUTES.sunKudos`.                                                                                                |

### Dependencies (final)

| Package                            | Version  | Scope        | Purpose                                                                                                  |
| ---------------------------------- | -------- | ------------ | -------------------------------------------------------------------------------------------------------- |
| `@tanstack/react-query`            | ^5       | runtime      | Client-side server cache: focus revalidation, optimistic mutations, key-scoped invalidation.             |
| `@tanstack/react-query-devtools`   | ^5       | devDep       | Devtools panel — production bundle unaffected.                                                            |
| (already installed) Playwright     | ^1.59    | devDep       | Used for E2E once the Playwright project is configured (see Risks).                                       |

---

## Implementation Strategy

### Phase 0 — Asset preparation

- Pull background images, decorative elements, and icons via `mcp__momorph__get_media_files` / `list_media_nodes` for `MaZUn5xHXZ` (KV background `MM_MEDIA_KV Background`, KUDOS logomark, Spotlight backplate, divider, Mở-quà icon, pencil + magnifier icons if not already present, heart icon active/inactive states).
- Save to `public/assets/sun-kudos/` mirroring the directory naming used by the Countdown screen (`public/assets/countdown/`).
- Verify SVG icons are usable via `components/ui/icon.tsx`.

### Phase 1 — Foundation (no user-visible features yet)

**Sequencing note**: steps 1–6 are listed in dependency order; tasks.md will linearize. Specifically, `ToastProvider` (built in step 3) is mounted only AFTER it exists — handled in step 1b below.

1. **Tooling**:
   - **1a**: install `@tanstack/react-query` (runtime) + `@tanstack/react-query-devtools` (devDep), run `npm audit`, add `lib/kudos-board/query-client.tsx` and mount `<QueryClientProvider>` in `app/layout.tsx`.
   - **1b** (deferred until step 3 lands): mount `<ToastProvider>` in `app/layout.tsx` once `components/ui/toast.tsx` is built.
2. **DB**: author migration `20260512<HHMMSS>_kudos_board.sql` (tables + RLS + indices + `like_count` trigger + `kudos-images` storage bucket via `INSERT INTO storage.buckets (id, name, public) VALUES ('kudos-images', 'kudos-images', false) ON CONFLICT DO NOTHING;` + storage RLS policies on `storage.objects`). Apply locally with `supabase db reset`. Regenerate `types/database.types.ts` via `supabase gen types typescript --local > types/database.types.ts`.
3. **UI primitives**: build `components/ui/{button,card,input,avatar,badge,tooltip,dialog,combobox,pagination,lightbox,toast}.tsx` test-first. Each file ≤200 LOC, tokens consumed via CSS variables. After this step, return to **1b** to mount `<ToastProvider>`.
4. **Hooks** (split by scope):
   - **Cross-cutting (root `hooks/` per constitution §I)**: `hooks/use-clipboard.ts`, `hooks/use-debounce.ts`, `hooks/use-focus-trap.ts`, `hooks/use-window-key.ts`.
   - **Kudos-specific (co-located)**: `lib/kudos/use-pan-zoom.ts` for the Spotlight canvas (patterned after the existing `lib/awards/use-scroll-spy.ts`).
5. **Service stubs**: scaffold `lib/kudos/{queries,mutations,validation,query-keys,format,ranking,star-levels}.ts` with typed signatures backed by the new DB tables; pure-function unit tests for `star-levels.ts` and `ranking.ts`.
6. **i18n**: add `kudosBoard.*` keys (vi + en) for every literal the spec calls out.

### Phase 2 — Core (P1 user stories)

7. **US12 first (shared chrome)** — verify `SiteHeader` highlights `Sun* Kudos` as active when the user is on `/sun-kudos` (already wired; needs an integration test confirming the variant).
8. **US9 — All Kudos feed with `Load more`** (P1, foundational data path): `app/(authenticated)/sun-kudos/page.tsx` Server Component fetches the first batch via `getAllKudosPage`. `all-kudos-feed.tsx` (client) accumulates batches in state; clicking `Load more` fetches the next via `GET /api/kudos?page=N` and appends. `kudos-card.tsx` ships alongside. Filters use `kudos-board/url-state.ts` (filters only — no page). Empty state. Lightbox + 5-line clamp + 5-hashtag clamp.
9. **US2 — Highlight Kudos carousel** (P1): server-prefetch top-5; client carousel state; `n / N` indicator; disabled-end arrows.
10. **US3 — Hashtag + Phòng ban filters** (P1): two combobox dropdowns sharing URL params; click-on-chip behaviour (`B.4.3` / `C.3.7`). Q3 (AND vs OR) defaulted to **AND** with a TODO comment until product confirms.
11. **US4 — Like / Unlike** (P1): `useMutation` with optimistic local update; sender-disabled check; special-day +2 surfaced via the API response so client doesn't need to know the rule. Server-side `likes` insert returns `credit_amount` for refund-on-unlike correctness (FR-015).
12. **US6 — Open Kudos detail navigation** (P1): card body / `Xem chi tiết` / Spotlight node → `<Link href={\`/sun-kudos/\${id}\`}>`. The detail page itself is out-of-scope here.
13. **US1 — Send a new Kudos** (P1): `A.1` pill input opens a placeholder dialog (`SendKudosDialog` stub) that submits via `POST /api/kudos` (Route Handler, not a Server Action — see Architecture). The stub renders a minimal form (recipient picker + textarea) so the happy-path of "user types → submit → feed re-fetches and shows the new Kudos at the top" is testable end-to-end. Full composer UX (gallery uploads, hashtag picker, special-day banner) ships with the send-Kudos dialog's own spec.

### Phase 3 — Extended (P2 user stories)

14. **US5 — Copy link**: `use-clipboard` + Toast. Localised fallback for clipboard-unavailable (Q4 left blank with a placeholder copy until product fills it).
15. **US7 — Open user profile from card / leaderboard**: `<Link href={\`/users/\${id}\`}>`. Profile page is out-of-scope; navigation only.
16. **US8 — Spotlight board**: render nodes, pan/zoom toggle, hover tooltip (`B.7.1` total label), in-place client-side filter (`B.7.3`, FR-010), and the activity ticker (FR-009a) with `refetchOnWindowFocus`. Manual refresh affordance ships only if Q15 resolves "yes" before this phase starts. **Eager vs lazy split per TR-004**: `getSpotlight()` server-renders only the *positioned node list* (id, name, x, y, dim/sm/lg variant) — capped at 500 nodes per Risk Q9. The richer per-node *detail* (most-recent Kudos preview, time received) is lazy-loaded via a new endpoint `GET /api/users/:id/spotlight-detail` on hover delay (≥300 ms) so the initial payload stays small.
17. **US10 — Stats + Mở quà** (and **FR-023 sidebar independent scroll**): stats block bound to `/api/kudos/me/stats`; `Mở quà` opens a placeholder dialog wired to `POST /api/secret-boxes/next`. The sidebar wrapper (`components/kudos/sidebar.tsx`) uses CSS `overflow-y:auto` + an explicit `max-height` calc so it scrolls independently of the main feed when content overflows — verified at the 1280 px desktop layout with ≥10 leaderboard rows. Secret-Box dialog UX is a separate spec.
18. **US13 — Search profile Sunner from top CTA**: `A.2` overlay using `combobox.tsx` + `/api/users/search`; debounced query; arrow-key + Enter selection; navigation on click.

### Phase 4 — P3 + Polish

19. **US11 — Sidebar leaderboards**: `D.3` ships unconditionally; `D.2` rank-up leaderboard conditional on Q13 — code is conditional behind a `RANKUP_LEADERBOARD_ENABLED` flag.
20. **Edge cases sweep**: `Load more` while a previous fetch is in flight is a no-op; 5xx / network error returns the button to idle state + surfaces a retry toast (loaded batches stay visible); stale ticker rows; missing `D.2`; clipboard unavailable; sender-disabled heart; empty system on launch day; carousel <5 entries.
21. **A11y sweep**: heading order, combobox listbox patterns, `aria-pressed`, ticker `aria-live="polite"` throttling, Esc-to-close uniformity, ensure `<Image>` everywhere with explicit `width`/`height`.
22. **Performance budgets** (per spec SC-002 and SC-003):
    - **TTI**: page renders Highlight (≤5 cards) + first 20 All Kudos cards within Lighthouse "Fast 3G" budget of <2 s on the first paint. Measured via `next build && next start` against the Lighthouse CI script; budget enforced as a follow-up CI gate.
    - **Heart toggle**: client→server→UI round-trip <500 ms median over 100 toggles; perceived latency <50 ms (optimistic). Measured via the existing Vitest setup with mocked timers (no real network in unit tests; real-network measurement deferred to Playwright once configured).
    - **Spotlight initial payload**: ≤500 nodes × ~80 bytes each = ~40 KB JSON. Detail enrichment is lazy per TR-004.
23. **Constitution gate**: run `tsc --noEmit`, `eslint`, `vitest run`, `npm audit` — all clean before merge. Layout validated on 360 / 768 / 1280 px viewports per constitution §V.

### Vertical-slice vs horizontal-layer note

Phases 2–3 are **vertical slices**: each user story ships migration→service→route→component→test. The only horizontal step is **Phase 1 foundation** because the UI primitives + DB schema + Query Client are prerequisites for every vertical slice.

---

## Integration Testing Strategy

### Test scope

- [x] **Component / module interactions**: page composes 15+ components; covered by integration tests rendering `<SunKudosBoard>` against a mocked QueryClient.
- [x] **External dependencies**: Supabase (via `@supabase/ssr`) — covered by integration tests that hit the **local Supabase test instance** (via `supabase start`), NOT mocks (per the constitution's preference for real DB in integration tests).
- [x] **Data layer**: RLS policy validation — every policy authored gets an integration test asserting both the allowed and forbidden code paths.
- [x] **User workflows**: send-Kudos → appears in feed; like → count increments + sender hearts +1/+2; `Load more` → next batch appended without re-rendering loaded cards; filter change → feed accumulator resets to first batch; refocus → ticker revalidates.

### Test categories

| Category                  | Applicable | Key scenarios                                                                                                                                                                                                                                                          |
| ------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UI ↔ Logic                | Yes        | Filter chip click sets URL params + invalidates query; carousel arrow updates index + disables at ends; heart toggle is optimistic.                                                                                                                                       |
| Service ↔ Service         | Yes        | `toggleLike` increments `kudos.like_count` via DB trigger; special-day insert credits +2; `sendKudos` writes hashtag/image rows in a single transaction.                                                                                                                |
| App ↔ External API         | Yes        | All `/api/kudos/*` route handlers tested against real Supabase (RLS + auth).                                                                                                                                                                                            |
| App ↔ Data layer           | Yes        | Migration round-trip (apply + rollback); RLS policy asserts; unique-like constraint blocks dupes; sender-cannot-like-own trigger fires.                                                                                                                                  |
| Cross-platform / responsive | Yes      | Mobile 360 px, tablet 768 px, desktop 1280 px snapshots via `vitest --ui` viewport mocks; sidebar reflow assertion.                                                                                                                                                      |

### Test environment

- **Local**: `supabase start` for a real Postgres + RLS; Vitest jsdom for component tests.
- **CI**: same recipe — Supabase container + Vitest. Playwright tests gated behind a CI job that runs only once a Playwright project is configured.
- **Test data strategy**: seeded fixtures in `supabase/seed.sql` for `departments` (~10 typical Sun\* departments — admin to refine list) + `hashtags` (~15 starter tags like `#Dedicated`, `#Inspiring`, `#IDOL GIỚI TRẺ`, etc.); per-test factory helpers in `tests/factories/kudos.ts` for users, kudos, likes, secret-boxes, special-days. Seeds are idempotent (`INSERT … ON CONFLICT DO NOTHING`) so `supabase db reset` is safe to rerun.
- **Isolation**: per-test transaction rollback via Supabase's reset hook.

### Mocking strategy

| Dependency type           | Strategy | Rationale                                                                                                                                            |
| ------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase server client    | Real     | Constitution prefers real DB integration tests.                                                                                                       |
| Clipboard API             | Mock     | jsdom does not implement it; component tests stub `navigator.clipboard.writeText`.                                                                    |
| `next/router` navigation  | Mock     | Standard RTL pattern.                                                                                                                                  |
| `next-intl` translations  | Real     | Use the actual `vi`/`en` bundles — tests assert literal strings.                                                                                       |
| IntersectionObserver / pan-zoom math | Real (custom) | Implement deterministic stubs in `tests/setup.ts` matching production behaviour.                                                       |

### Test scenarios outline

1. **Happy path**
   - [ ] Authenticated user lands on `/sun-kudos`, sees Highlight (5), feed page 1 (20), Spotlight, stats, leaderboard.
   - [ ] Click `Next` on carousel → indicator `2/5`.
   - [ ] Click heart on a Kudos sent by another user → count `+1`, optimistic; server resolves; re-render shows persisted state.
   - [ ] Click hashtag chip on a card → URL gains `?hashtag=<id>&page=1`, both lists update.
   - [ ] Click `Load more` → second batch appended; previously-loaded cards remain in place.
   - [ ] Type in `A.2` overlay → debounced GET; select a Sunner → navigate to `/users/:id`.
2. **Error handling**
   - [ ] `/api/kudos` 500 → feed error banner; rest of page remains usable.
   - [ ] Heart toggle 409 (already liked due to race) → reconcile local state; no UI flicker.
   - [ ] Clipboard unavailable → fallback toast.
   - [ ] `Load more` after every batch loaded → button hidden; final `items.length === total`.
3. **Edge cases**
   - [ ] Empty system on launch day → all empty states render; CTA still prominent.
   - [ ] Sender's own Kudos → heart disabled (ARIA + interactive).
   - [ ] Special-day like → DB stores `credit_amount=2`; unlike refunds 2.
   - [ ] Unauthenticated `/sun-kudos` → middleware redirects to `/login?next=/sun-kudos` BEFORE board renders.
   - [ ] Activity ticker row references a deleted Kudos → row degrades or is suppressed.

### Tooling & framework

- **Test framework**: Vitest 4 + Testing Library (already installed). React Testing Library + `@testing-library/user-event` 14 for component tests.
- **Supporting tools**: `supabase` CLI for local DB. No `msw` — integration tests call the real Supabase server client; component tests use Vitest's built-in `vi.fn()` for non-Supabase boundary mocks (clipboard, IntersectionObserver, etc.).
- **CI integration**: extend `package.json` test script `vitest run`; Playwright pipeline added in a follow-up PR.

### Coverage goals

| Area                                  | Target  | Priority |
| ------------------------------------- | ------- | -------- |
| `components/kudos/` (interactive)     | ≥80%    | High     |
| `lib/kudos/` (services + validation)  | ≥85%    | High     |
| API route handlers                    | ≥80%    | High     |
| RLS policy assertions                 | 100%    | High     |
| `components/ui/` primitives           | ≥85%    | Medium   |

---

## Risk Assessment

| Risk                                                                                                              | Probability | Impact | Mitigation                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------- | ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **New runtime dep** `@tanstack/react-query` — not previously vetted in this repo.                                  | Medium      | Medium | Justify in PR description (constitution §"Tech Stack"); `npm audit`; bundle-size budget after install ≤30 KB gz for the runtime bundle (typical v5 footprint is ~13 KB; the +17 KB margin covers the QueryClient + HydrationBoundary wrappers and the in-house carousel/lightbox primitives). DevTools (`@tanstack/react-query-devtools`) installed as dev-only dependency so production bundle is unaffected. |
| **No Playwright project configured** — package is installed but there is no `playwright.config.ts`.               | High        | Medium | Phase 4 includes a follow-up task to set up the Playwright project + at least one P1 smoke test for `/sun-kudos`. The plan does NOT block the PR on Playwright. Constitution §III calls for E2E on P1 — we will note the gap as a known follow-up. |
| **Schema scope** — 7 new tables + RLS in one migration is large.                                                  | Medium      | High   | Land migration in Phase 1 with comprehensive integration tests; never run on prod without rollback rehearsal; run `supabase db reset` + replay locally first.                                                                                     |
| **Spotlight perf with thousands of nodes (Q9)**                                                                   | Medium      | Medium | v1 caps Spotlight to a configurable `LIMIT` (default 500). If event scale exceeds it, add server-side clustering as a Phase-4 follow-up.                                                                                                          |
| **Likes race conditions** under heavy event traffic                                                               | Low         | Medium | Postgres unique constraint `(kudos_id, user_id)` + insert trigger refusing self-likes; client optimistic UI reconciles 409 by reverting.                                                                                                          |
| **Q15 (manual refresh affordance) undecided** when Phase 3 starts.                                                | Medium      | Low    | **Default = no refresh button**. Ship without it; tab-focus revalidation is the default behaviour. US8 acceptance scenario 13 ("manual refresh") is treated as deferred (not implemented; covered by Q15 follow-up). If product later confirms, add as a single icon button next to `B.7.1` that invalidates the `kudos.activity` query key.                       |
| **Send-Kudos / Secret-Box / Profile / Kudos-detail dialogs not yet spec'd**                                       | Medium      | Medium | Plan ships **trigger-only stubs** for each. Stubs link or open placeholder UI documenting the missing screen. Real implementations land alongside their own specs.                                                                                |

### Estimated complexity

- **Frontend**: High (large screen; many primitives missing; carousel + pan-zoom + ticker + overlay).
- **Backend**: Medium (7 tables + RLS + 1 trigger; standard CRUD).
- **Testing**: High (RLS coverage + integration tests against real Supabase + colocated unit tests on every new file).

---

## Dependencies & Prerequisites

### Required before start

- [x] `constitution.md` reviewed.
- [x] `spec.md` reviewed (two passes; 5 questions resolved; 9 open + Q15).
- [x] Codebase research integrated into this plan (no separate `research.md` needed).
- [x] API contracts: shapes embedded in this plan and in `spec.md §API Dependencies`.
- [ ] **Run** `supabase start` locally — required for migration testing in Phase 1.
- [ ] **Confirm** with product/design before Phase 3 start: at minimum Q3 (filter AND/OR), Q4 (clipboard fallback copy), Q6 (Spotlight filter pan-to-match), Q13 (rank-up leaderboard scope).

### External dependencies

- Supabase project (dev + staging) — already provisioned (per existing `.env.local`).
- Figma file `9ypp4enmFmdK3YAFJLIu6C` — implementation queries CSS/assets via `query_section` + `get_media_files` on demand.

---

## Open Questions (carried forward from spec)

The spec resolves Q1, Q7, Q8, Q12, Q14. Q15 was added during the resolution sweep.

**Blocking for planning**: none. The plan compiles around the resolved decisions and provides defaults / flags for the remaining 10 questions.

**Should be confirmed before P3 implementation starts** (otherwise we'll ship with defaults flagged with `TODO:`):

- [ ] Q3 (filter intersection: AND vs OR) — default **AND**.
- [ ] Q4 (clipboard fallback toast copy, vi + en) — default placeholder copy.
- [ ] Q6 (Spotlight filter behaviour: highlight only, or pan/zoom-to-first-match) — default **highlight + dim only**, no pan.
- [ ] Q13 (rank-up leaderboard scope) — default **out** for v1; code is feature-flagged.

**Lower priority, can ship without**: Q2, Q5, Q9, Q10, Q11, Q15.

---

## Next Steps

After plan approval:

1. **Run** `/momorph.reviewplan` to sanity-check this plan against the spec + constitution.
2. **Run** `/momorph.tasks` to generate a phased, parallelisable task list.
3. **Begin** Phase 0 (asset prep) and Phase 1 (foundation: deps, migration, UI primitives) in parallel.

---

## Notes

- Route alignment: spec uses `/kudos`; canonical path in code is `/sun-kudos` (per `lib/routes.ts:6` and 5 referencing call sites). This plan **locks `/sun-kudos`** — no rename, no alias. Future copy edits to the spec can use either spelling but file paths follow `/sun-kudos`.
- The "user-search overlay" (`A.2` target) is treated as a reusable overlay component that other surfaces (admin search, notifications mentions) may consume later.
- The send-Kudos dialog, Kudos detail page, profile page, and Secret-Box dialog all have their own forthcoming specs. This plan ships **trigger-only stubs** so the Live Board is end-to-end testable in isolation.
- TanStack Query is introduced as a focused dependency for this feature; if the team wants to revisit and use Server Actions + RSC revalidation later, the migration path is "delete the QueryClientProvider and inline every `useQuery` into a Server Component" — non-trivial but well-bounded.
- `vitest run` snapshot at the time of planning: 281 tests pass (per the Awards Information completion notes in `SCREENFLOW.md`). This plan adds an estimated **~120 new tests** (UI primitives + Kudos components + lib/kudos + lib/users/search + RLS policies).
