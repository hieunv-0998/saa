-- ============================================================================
-- Sun* Kudos Live board: kudos / likes / hashtags / departments / images /
-- secret_boxes / special_days  +  RLS  +  triggers  +  kudos-images bucket
--
-- Sources of truth:
--   - .momorph/specs/MaZUn5xHXZ-sun-kudos-live-board/spec.md
--   - .momorph/specs/MaZUn5xHXZ-sun-kudos-live-board/plan.md  §Backend approach
--
-- ORDER MATTERS:
--   1. Reference tables (departments, hashtags) → both seeded via seed.sql.
--   2. Master tables (kudos, secret_boxes, special_days) and their FKs.
--   3. Join / dependent tables (kudos_hashtags, kudos_images, likes).
--   4. like_count trigger function defined BEFORE the trigger that uses it,
--      and BEFORE policies that may reference its side-effects.
--   5. RLS policies (DROP IF EXISTS → CREATE) — last.
-- ============================================================================


-- 1. departments -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.departments (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR      NOT NULL UNIQUE,
    slug          VARCHAR      NOT NULL UNIQUE,
    display_order INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_departments_display_order
    ON public.departments (display_order, name);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments FORCE ROW LEVEL SECURITY;


-- 2. hashtags ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.hashtags (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR      NOT NULL UNIQUE,
    slug        VARCHAR      NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hashtags_name ON public.hashtags (name);

ALTER TABLE public.hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hashtags FORCE ROW LEVEL SECURITY;


-- 3. special_days ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.special_days (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    starts_at            TIMESTAMPTZ  NOT NULL,
    ends_at              TIMESTAMPTZ  NOT NULL,
    like_credit_amount   INT          NOT NULL DEFAULT 2
                                      CHECK (like_credit_amount BETWEEN 1 AND 10),
    note                 TEXT,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_special_days_window
    ON public.special_days (starts_at, ends_at);

ALTER TABLE public.special_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.special_days FORCE ROW LEVEL SECURITY;


-- 4. kudos -------------------------------------------------------------------
--    `like_count` is a denormalised COUNT(*) of likes rows, refreshed by
--    `trg_kudos_like_count` (NOT a sum of credit_amount — see spec SC-004).

CREATE TABLE IF NOT EXISTS public.kudos (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id       UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    recipient_id    UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message         TEXT         NOT NULL
                                  CHECK (char_length(message) BETWEEN 1 AND 2000),
    like_count      INT          NOT NULL DEFAULT 0
                                  CHECK (like_count >= 0),
    has_attachments BOOLEAN      NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CHECK (sender_id <> recipient_id)
);

-- Per spec §Backend approach indices:
CREATE INDEX IF NOT EXISTS idx_kudos_recipient_recent
    ON public.kudos (recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_kudos_sender_recent
    ON public.kudos (sender_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_kudos_highlight_ranking
    ON public.kudos (like_count DESC, created_at DESC);

ALTER TABLE public.kudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kudos FORCE ROW LEVEL SECURITY;


-- 5. kudos_hashtags (many-to-many) ------------------------------------------

CREATE TABLE IF NOT EXISTS public.kudos_hashtags (
    kudos_id    UUID NOT NULL REFERENCES public.kudos(id) ON DELETE CASCADE,
    hashtag_id  UUID NOT NULL REFERENCES public.hashtags(id) ON DELETE CASCADE,
    PRIMARY KEY (kudos_id, hashtag_id)
);

CREATE INDEX IF NOT EXISTS idx_kudos_hashtags_hashtag
    ON public.kudos_hashtags (hashtag_id, kudos_id);

ALTER TABLE public.kudos_hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kudos_hashtags FORCE ROW LEVEL SECURITY;


-- 6. kudos_images ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.kudos_images (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    kudos_id      UUID         NOT NULL REFERENCES public.kudos(id) ON DELETE CASCADE,
    storage_path  VARCHAR      NOT NULL CHECK (char_length(storage_path) BETWEEN 1 AND 1024),
    position      INT          NOT NULL DEFAULT 0
                                CHECK (position >= 0 AND position < 5),  -- max 5 per kudos
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (kudos_id, position)
);

CREATE INDEX IF NOT EXISTS idx_kudos_images_kudos
    ON public.kudos_images (kudos_id, position);

ALTER TABLE public.kudos_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kudos_images FORCE ROW LEVEL SECURITY;


-- 7. likes -------------------------------------------------------------------
--    `credit_amount` is 1 by default; on admin-configured special days the
--    insert path (server-side) overrides to the special day's value so that
--    unliking refunds exactly what was credited (spec FR-015, SC-004).
--    The CHECK constraint here is the bound; the application layer enforces
--    1-or-2 vs the active special_day.

CREATE TABLE IF NOT EXISTS public.likes (
    id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    kudos_id       UUID         NOT NULL REFERENCES public.kudos(id) ON DELETE CASCADE,
    user_id        UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    credit_amount  INT          NOT NULL DEFAULT 1
                                 CHECK (credit_amount BETWEEN 1 AND 10),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (kudos_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_likes_user        ON public.likes (user_id);
CREATE INDEX IF NOT EXISTS idx_likes_kudos       ON public.likes (kudos_id);

ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes FORCE ROW LEVEL SECURITY;


-- 8. secret_boxes ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.secret_boxes (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id        UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    reward_payload  JSONB        NOT NULL DEFAULT '{}'::jsonb,
    opened_at       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_secret_boxes_owner_unopened
    ON public.secret_boxes (owner_id, created_at) WHERE opened_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_secret_boxes_owner_opened
    ON public.secret_boxes (owner_id, opened_at DESC) WHERE opened_at IS NOT NULL;

ALTER TABLE public.secret_boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secret_boxes FORCE ROW LEVEL SECURITY;


-- ============================================================================
-- Triggers
-- ============================================================================

-- 9. fn_kudos_like_count  +  trg_kudos_like_count -----------------------------
--    `like_count` counts ROWS, NOT credit_amount. Refunds on unlike are
--    +/-1 here; the user's hearts_received metric (D.1) is derived via
--    aggregate over `likes.credit_amount` at read time.
--    SECURITY DEFINER is required because the `authenticated` role cannot
--    UPDATE `public.kudos` directly (RLS forbids it). The function runs in
--    a fixed search_path to mitigate hijacking via mutable search_path.

CREATE OR REPLACE FUNCTION public.fn_kudos_like_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.kudos
           SET like_count = like_count + 1
         WHERE id = NEW.kudos_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.kudos
           SET like_count = GREATEST(like_count - 1, 0)
         WHERE id = OLD.kudos_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_kudos_like_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fn_kudos_like_count() TO authenticated, service_role;

DROP TRIGGER IF EXISTS trg_kudos_like_count ON public.likes;
CREATE TRIGGER trg_kudos_like_count
    AFTER INSERT OR DELETE ON public.likes
    FOR EACH ROW EXECUTE FUNCTION public.fn_kudos_like_count();


-- 10. fn_kudos_no_self_like  +  trg_kudos_no_self_like ----------------------
--     Sender-cannot-like-own (spec FR-014). Enforced at the DB so that a
--     race between the client and the API still gets a hard rejection.

CREATE OR REPLACE FUNCTION public.fn_kudos_no_self_like()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_sender UUID;
BEGIN
    SELECT sender_id INTO v_sender FROM public.kudos WHERE id = NEW.kudos_id;
    IF v_sender IS NULL THEN
        RAISE EXCEPTION 'kudos_not_found' USING ERRCODE = 'foreign_key_violation';
    END IF;
    IF v_sender = NEW.user_id THEN
        RAISE EXCEPTION 'sender_cannot_like_own_kudos' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_kudos_no_self_like ON public.likes;
CREATE TRIGGER trg_kudos_no_self_like
    BEFORE INSERT ON public.likes
    FOR EACH ROW EXECUTE FUNCTION public.fn_kudos_no_self_like();


-- ============================================================================
-- Row Level Security policies
-- ============================================================================

-- 11. departments / hashtags policies (read-all, write-service-role) --------

DROP POLICY IF EXISTS "departments_select_all_auth" ON public.departments;
CREATE POLICY "departments_select_all_auth"
    ON public.departments FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "hashtags_select_all_auth" ON public.hashtags;
CREATE POLICY "hashtags_select_all_auth"
    ON public.hashtags FOR SELECT
    TO authenticated
    USING (true);

-- INSERT/UPDATE/DELETE on departments/hashtags are admin-only and travel via
-- `service_role` (Studio or scripts) — no policy needed for `authenticated`.


-- 12. special_days policies --------------------------------------------------

DROP POLICY IF EXISTS "special_days_select_all_auth" ON public.special_days;
CREATE POLICY "special_days_select_all_auth"
    ON public.special_days FOR SELECT
    TO authenticated
    USING (true);


-- 13. kudos policies --------------------------------------------------------

DROP POLICY IF EXISTS "kudos_select_all_auth" ON public.kudos;
CREATE POLICY "kudos_select_all_auth"
    ON public.kudos FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "kudos_insert_sender_self" ON public.kudos;
CREATE POLICY "kudos_insert_sender_self"
    ON public.kudos FOR INSERT
    TO authenticated
    WITH CHECK (sender_id = auth.uid() AND sender_id <> recipient_id);

-- UPDATE/DELETE intentionally absent for `authenticated`; admin moderation
-- runs via `service_role`.


-- 14. kudos_hashtags policies (sender-of-parent can write own) --------------

DROP POLICY IF EXISTS "kudos_hashtags_select_all_auth" ON public.kudos_hashtags;
CREATE POLICY "kudos_hashtags_select_all_auth"
    ON public.kudos_hashtags FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "kudos_hashtags_insert_kudos_sender" ON public.kudos_hashtags;
CREATE POLICY "kudos_hashtags_insert_kudos_sender"
    ON public.kudos_hashtags FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.kudos k
             WHERE k.id = kudos_id AND k.sender_id = auth.uid()
        )
    );


-- 15. kudos_images policies (sender-of-parent can write own) ----------------

DROP POLICY IF EXISTS "kudos_images_select_all_auth" ON public.kudos_images;
CREATE POLICY "kudos_images_select_all_auth"
    ON public.kudos_images FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "kudos_images_insert_kudos_sender" ON public.kudos_images;
CREATE POLICY "kudos_images_insert_kudos_sender"
    ON public.kudos_images FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.kudos k
             WHERE k.id = kudos_id AND k.sender_id = auth.uid()
        )
    );


-- 16. likes policies --------------------------------------------------------

DROP POLICY IF EXISTS "likes_select_all_auth" ON public.likes;
CREATE POLICY "likes_select_all_auth"
    ON public.likes FOR SELECT
    TO authenticated
    USING (true);

-- INSERT: viewer must be the one liking; the `trg_kudos_no_self_like` trigger
-- additionally blocks `viewer = sender_of_kudos`.
DROP POLICY IF EXISTS "likes_insert_self" ON public.likes;
CREATE POLICY "likes_insert_self"
    ON public.likes FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "likes_delete_self" ON public.likes;
CREATE POLICY "likes_delete_self"
    ON public.likes FOR DELETE
    TO authenticated
    USING (user_id = auth.uid());

-- UPDATE intentionally absent — credit_amount is immutable; users delete
-- + re-insert if they want to "re-like" under a different special-day window.


-- 17. secret_boxes policies --------------------------------------------------

DROP POLICY IF EXISTS "secret_boxes_select_own" ON public.secret_boxes;
CREATE POLICY "secret_boxes_select_own"
    ON public.secret_boxes FOR SELECT
    TO authenticated
    USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "secret_boxes_update_own_opened" ON public.secret_boxes;
CREATE POLICY "secret_boxes_update_own_opened"
    ON public.secret_boxes FOR UPDATE
    TO authenticated
    USING (owner_id = auth.uid())
    WITH CHECK (owner_id = auth.uid());

-- INSERT / DELETE run via `service_role` (admin gifts boxes; users never
-- create boxes for themselves).


-- ============================================================================
-- Supabase Storage — `kudos-images` bucket
--   - Private bucket (`public = false`)
--   - SELECT: any authenticated user
--   - INSERT: viewer can only upload under `${auth.uid()}/...`
--   - UPDATE / DELETE: service_role only (admin moderation path)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('kudos-images', 'kudos-images', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "kudos_images_storage_select_auth" ON storage.objects;
CREATE POLICY "kudos_images_storage_select_auth"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (bucket_id = 'kudos-images');

DROP POLICY IF EXISTS "kudos_images_storage_insert_own_prefix" ON storage.objects;
CREATE POLICY "kudos_images_storage_insert_own_prefix"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'kudos-images'
        AND name LIKE (auth.uid()::text || '/%')
    );


-- ============================================================================
-- End of migration
-- ============================================================================
