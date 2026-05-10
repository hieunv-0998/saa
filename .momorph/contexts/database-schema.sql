-- ============================================================================
-- SAA — Database schema (canonical reference)
-- ============================================================================
-- This file is the single source of truth for app-owned tables in the
-- `public` schema. Supabase Auth owns `auth.users` (and related schemas) —
-- we do NOT redefine them here, we link to them via foreign key.
--
-- Migration: supabase/migrations/<ts>_homepage_profiles_notifications.sql
-- See: .momorph/contexts/DATABASE_ANALYSIS.md
--
-- ORDER MATTERS: LANGUAGE SQL functions validate their body at CREATE
-- time, so `is_admin()` (which selects from profiles) MUST be defined
-- AFTER the profiles table — not before it.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. profiles  — extends auth.users 1:1 with app metadata + role
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID         PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email       VARCHAR      NOT NULL,
    full_name   VARCHAR,
    avatar_url  VARCHAR,
    role        VARCHAR      NOT NULL DEFAULT 'regular'
                             CHECK (role IN ('regular', 'admin')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);
CREATE INDEX IF NOT EXISTS idx_profiles_admins
    ON public.profiles (id) WHERE role = 'admin';

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;


-- ----------------------------------------------------------------------------
-- 2. notifications  — per-user inbox feeding the bell + panel
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.notifications (
    id          BIGSERIAL    PRIMARY KEY,
    user_id     UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type        VARCHAR      NOT NULL
                             CHECK (type IN ('award_announcement', 'kudos_received', 'system')),
    title       TEXT         NOT NULL,
    body        TEXT,
    link_url    VARCHAR,
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Cursor-pagination index — matches Q20 sort order (created_at DESC, id DESC).
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
    ON public.notifications (user_id, created_at DESC, id DESC);

-- Partial index for cheap unread counts (bell badge).
CREATE INDEX IF NOT EXISTS idx_notifications_unread
    ON public.notifications (user_id) WHERE read_at IS NULL;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;


-- ----------------------------------------------------------------------------
-- 3. is_admin() helper (SECURITY DEFINER) — avoids recursive RLS when a
--    profile-row policy needs to check whether the caller is an admin.
--    Defined AFTER profiles so the LANGUAGE SQL body validates.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin(uid UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND role = 'admin'
  );
$$;

-- Restrict EXECUTE to authenticated callers; service_role bypasses anyway.
REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated, service_role;


-- ----------------------------------------------------------------------------
-- 4. profiles policies
-- ----------------------------------------------------------------------------

-- SELECT — own row OR admin
DROP POLICY IF EXISTS "profiles_select_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_self_or_admin"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (id = auth.uid() OR public.is_admin(auth.uid()));

-- INSERT — only on own id (auth callback handler runs as authenticated user)
DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (id = auth.uid());

-- UPDATE — own row only AND must NOT change `role` (admin promotion is
-- service_role only). Splitting role mutation out of the user policy
-- prevents privilege escalation via PATCH.
DROP POLICY IF EXISTS "profiles_update_self_no_role" ON public.profiles;
CREATE POLICY "profiles_update_self_no_role"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid() AND role = (
        SELECT role FROM public.profiles WHERE id = auth.uid()
    ));

-- DELETE — never allowed at the app layer. auth.users cascade handles cleanup.


-- ----------------------------------------------------------------------------
-- 5. notifications policies
-- ----------------------------------------------------------------------------

-- SELECT — only own rows OR admin
DROP POLICY IF EXISTS "notifications_select_own_or_admin" ON public.notifications;
CREATE POLICY "notifications_select_own_or_admin"
    ON public.notifications FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- UPDATE — only own rows; further restricted to flipping `read_at` (the
-- WITH CHECK ensures the row's identity columns stay pinned). Server code
-- enforces "only update read_at" via the column list it sends to Supabase.
DROP POLICY IF EXISTS "notifications_update_own_read_flag" ON public.notifications;
CREATE POLICY "notifications_update_own_read_flag"
    ON public.notifications FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- INSERT — admins only (until a write API is shipped). service_role bypasses.
DROP POLICY IF EXISTS "notifications_insert_admin" ON public.notifications;
CREATE POLICY "notifications_insert_admin"
    ON public.notifications FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin(auth.uid()));

-- DELETE — service_role only (no policy granted to authenticated).


-- ----------------------------------------------------------------------------
-- 6. Grants (Supabase pattern)
-- ----------------------------------------------------------------------------

GRANT SELECT, INSERT, UPDATE         ON public.profiles      TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON public.notifications TO authenticated;
GRANT USAGE, SELECT                  ON SEQUENCE public.notifications_id_seq TO authenticated;

GRANT ALL ON public.profiles      TO service_role;
GRANT ALL ON public.notifications TO service_role;
GRANT ALL ON SEQUENCE public.notifications_id_seq TO service_role;
