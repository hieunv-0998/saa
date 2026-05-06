<!--
SYNC IMPACT REPORT
==================
Version change: (none) → 1.0.0  [initial constitution]
Modified principles: N/A (first authoring)
Added sections:
  - I. Clean Code & Source Organization
  - II. Next.js + Supabase Best Practices
  - III. Test-First Development (NON-NEGOTIABLE)
  - IV. OWASP Security Standards
  - V. Responsive Web Design
  - Tech Stack & Dependencies
  - Development Workflow
  - Governance
Removed sections: N/A
Templates requiring updates:
  ✅ .momorph/templates/plan-template.md — Constitution Compliance Check already aligned
  ✅ .momorph/templates/spec-template.md — Dependencies section already references constitution.md
  ✅ .momorph/templates/tasks-template.md — Polish phase security hardening task already present
Follow-up TODOs:
  - TODO(PROJECT_FULL_NAME): Confirm full expansion of "SAA" project acronym
  - TODO(DEPLOYMENT_TARGET): Confirm production deployment target (Vercel, custom server, etc.)
-->

# SAA Constitution

## Core Principles

### I. Clean Code & Source Organization

Every file MUST have a single, clear responsibility. No file should exceed 300 lines; split into smaller modules if needed.

- Use PascalCase for React components and classes (`UserCard.tsx`, `AuthService.ts`).
- Use kebab-case for all other files and directories (`user-service.ts`, `auth-utils.ts`).
- Use `camelCase` for variables and functions; `SCREAMING_SNAKE_CASE` for constants.
- 2-space indentation, single quotes for strings, template literals for interpolation.
- Maximum line width: 100 characters.
- No commented-out dead code; remove it — git history is the backup.
- Exports MUST be explicit; avoid default-export-heavy barrel files that create circular dependencies.
- Folder structure MUST follow the Next.js App Router convention with feature-based co-location:

```
app/
├── (auth)/            # Route groups by concern
├── (dashboard)/
├── api/               # Route handlers only — no business logic here
└── layout.tsx

components/
├── ui/                # Primitive/shared UI components
└── [feature]/         # Feature-specific components

lib/
├── supabase/          # Supabase client and server helpers
├── [feature]/         # Business logic, services, utilities
└── validations/       # Zod schemas

types/                 # Global TypeScript types and interfaces
hooks/                 # Custom React hooks (use[Name].ts)
```

**Rationale**: Clear, predictable structure reduces cognitive load and prevents feature coupling.

### II. Next.js + Supabase Best Practices

All code MUST follow framework idioms and leverage the platform correctly.

**Next.js App Router:**
- Server Components are the default; use `'use client'` only when browser APIs or interactivity require it.
- Data fetching MUST happen in Server Components or Server Actions; avoid client-side `fetch` to the application's own API routes.
- Route handlers (`app/api/**/route.ts`) MUST be thin: input mapping, auth check, delegate to a service, return response. No business logic inline.
- Use Next.js `<Image>`, `<Link>`, and `<Script>` components over native HTML equivalents.
- Environment variables exposed to the browser MUST be prefixed `NEXT_PUBLIC_`; server-only secrets MUST NOT use that prefix.

**Supabase:**
- Use `@supabase/ssr` for all server-side Supabase access (Server Components, Route Handlers, Server Actions, Middleware).
- Use the browser client (`createBrowserClient`) only in Client Components.
- NEVER expose the `SUPABASE_SERVICE_ROLE_KEY` to the client bundle.
- All database mutations MUST go through typed Supabase queries with generated types (`database.types.ts`).
- Row-Level Security (RLS) MUST be enabled on every user-facing table; application code MUST NOT rely solely on application-layer filtering.
- Supabase Realtime subscriptions MUST be cleaned up on component unmount.

**TypeScript:**
- `strict` mode is non-negotiable; zero `any` unless explicitly justified with a `// eslint-disable-next-line @typescript-eslint/no-explicit-any` comment.
- Use Zod for all runtime validation at system boundaries (API input, form submission, external data).
- Generated Supabase types MUST be committed and kept up-to-date.

**Styling:**
- Tailwind CSS utility classes are the ONLY styling mechanism. No inline `style` props for design values.
- Design tokens (colors, spacing, typography) MUST be defined as CSS variables in `app/globals.css` and consumed via Tailwind config.
- Never hard-code raw color, spacing, or typography values in component files.

**Rationale**: Correct use of Next.js and Supabase primitives maximises performance, security, and maintainability.

### III. Test-First Development (NON-NEGOTIABLE)

Tests MUST be written and confirmed failing before implementation code is written. The cycle is: Red → Green → Refactor.

- Unit tests cover pure functions, custom hooks, and service logic.
- Integration tests cover interactions between modules, Supabase queries, and API route handlers.
- End-to-end tests (Playwright) cover critical user journeys from the browser.
- Minimum coverage targets: unit/integration 80%, E2E for all P1 user stories.
- Tests MUST NOT be committed in a failing state except as the deliberate "Red" step of a TDD cycle in a draft PR.
- Test files live beside source files (`*.test.ts`, `*.test.tsx`) or in `tests/` for E2E.

**Rationale**: Tests written after implementation provide weaker guarantees and are more likely to mirror implementation bugs rather than catch them.

### IV. OWASP Security Standards

All code MUST comply with OWASP Top 10 secure coding practices. Security is a first-class requirement, not a post-launch concern.

- **Injection (A03)**: NEVER construct SQL strings manually. Use Supabase typed queries exclusively. Sanitize all user input via Zod before use.
- **Broken Authentication (A07)**: Authentication MUST be handled by Supabase Auth. Sessions MUST be validated server-side via the SSR client on every protected route. Middleware MUST protect all authenticated routes.
- **Sensitive Data Exposure (A02)**: DTOs MUST exclude sensitive fields (passwords, tokens). Use `@Exclude()` or equivalent serialization guards. HTTPS is mandatory in all environments.
- **Security Misconfiguration (A05)**: No secrets in source code or client bundles. All secrets in environment variables. RLS on all Supabase tables. CORS headers explicitly configured.
- **XSS (A03)**: Never use `dangerouslySetInnerHTML`. Sanitize any user-generated HTML with a library (e.g., DOMPurify) before rendering.
- **CSRF**: Use Supabase Auth's built-in CSRF protections for server-side mutations. Route handlers MUST verify the origin of state-mutating requests.
- **Dependency Security**: Run `npm audit` in CI; block merges on high/critical vulnerabilities.
- **Error Handling**: Production error responses MUST NOT leak stack traces or internal details. Log full errors server-side only.

**Rationale**: Security flaws discovered post-launch are dramatically more costly than prevention during development.

### V. Responsive Web Design

The application MUST deliver a correct, accessible experience on all viewport sizes (mobile-first).

- Design breakpoints follow Tailwind defaults: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px).
- Mobile-first CSS: base styles target small screens; larger breakpoints progressively enhance.
- All interactive elements MUST meet WCAG 2.1 Level AA: minimum 44×44px touch targets, 4.5:1 color contrast ratio for text, keyboard navigability, and ARIA attributes where semantic HTML is insufficient.
- Images MUST use the Next.js `<Image>` component with explicit `width`/`height` or `fill` to prevent layout shift (CLS).
- No horizontal scrolling on any supported viewport.
- Layout MUST be validated on mobile (360px), tablet (768px), and desktop (1280px) before a feature is marked complete.

**Rationale**: Responsive, accessible interfaces are baseline expectations for modern web applications and reach the widest possible user base.

## Tech Stack & Dependencies

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.x |
| UI Library | React | 19.x |
| Language | TypeScript | 5.x (strict) |
| Styling | Tailwind CSS | 4.x |
| Backend-as-a-Service | Supabase | latest |
| Validation | Zod | latest |
| Testing (Unit/Integration) | Vitest + React Testing Library | latest |
| Testing (E2E) | Playwright | latest |
| Linting | ESLint (eslint-config-next) | 9.x |

- New runtime dependencies MUST be justified in the PR description and reviewed against existing alternatives.
- Dependencies with known critical CVEs MUST NOT be added.
- Lock file (`package-lock.json`) MUST be committed and kept in sync.

## Development Workflow

1. **Branch naming**: `feat/`, `fix/`, `chore/`, `docs/` + kebab-case description (e.g., `feat/user-profile-page`).
2. **Commit convention**: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).
3. **Pre-merge checklist**:
   - [ ] TypeScript compiles with zero errors (`tsc --noEmit`)
   - [ ] ESLint passes with zero errors (`eslint`)
   - [ ] All tests pass (`vitest run` + `playwright test`)
   - [ ] `npm audit` shows no high/critical vulnerabilities
   - [ ] Responsive layout verified at mobile/tablet/desktop
   - [ ] Constitution Compliance Check in `plan.md` is complete
4. **Code review**: Every PR requires at least one review. Reviewers MUST check constitution compliance.
5. **Environment**: Maintain separate Supabase projects for `development`, `staging`, and `production`. Never run migrations against production without a tested rollback plan.
6. **Generated types**: After any Supabase schema change, regenerate `types/database.types.ts` and commit it in the same PR as the migration.

## Governance

This constitution supersedes all other practices, conventions, and individual preferences. Any conflict with external guidelines is resolved in favour of this document.

**Amendment procedure**:
1. Open a PR with the proposed change to this file.
2. Describe: what changes, why, and which existing code is impacted.
3. Increment `CONSTITUTION_VERSION` according to semantic versioning rules (see below).
4. Update `LAST_AMENDED_DATE` to the merge date.
5. Update all affected template and guideline files in the same PR.
6. PR requires approval from at least one senior team member.

**Versioning policy**:
- MAJOR: A principle is removed, fundamentally redefined, or a breaking governance change occurs.
- MINOR: A new principle or section is added, or existing guidance is materially expanded.
- PATCH: Clarifications, wording fixes, typo corrections, non-semantic refinements.

**Compliance review**: All PRs and code reviews MUST verify constitution compliance before approval. Non-compliance requires an explicit documented exception with justification.

**Rationale references**:
- Frontend patterns: `.momorph/guidelines/frontend.md`
- Backend conventions: `.momorph/guidelines/backend.md`
- E2E test standards: `.momorph/guidelines/e2e/`

**Version**: 1.0.0 | **Ratified**: 2026-05-06 | **Last Amended**: 2026-05-06
