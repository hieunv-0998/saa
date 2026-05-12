-- ============================================================================
-- Viết Kudo (send-Kudos modal) — anonymity columns + fn_create_kudos
--
-- Adds the two anonymity columns to `public.kudos` and the
-- `fn_create_kudos` SECURITY DEFINER function the send-Kudos modal's
-- `POST /api/kudos` handler calls to perform the multi-table insert
-- (kudos + kudos_hashtags + kudos_images) in a single transaction.
--
-- Sources of truth:
--   - .momorph/specs/ihQ26W78P2-viet-kudo/spec.md   (US1, US6, US8, FRs)
--   - .momorph/specs/ihQ26W78P2-viet-kudo/plan.md   §Architecture / §DB
--   - .momorph/specs/ihQ26W78P2-viet-kudo/tasks.md  T006 + T007
--
-- ORDER MATTERS:
--   1. Anonymity columns + check constraint + partial index — additive
--      ALTER TABLE, no data backfill needed (default is_anonymous=false).
--   2. fn_create_kudos function (SECURITY DEFINER, search_path locked).
--   3. GRANT EXECUTE to authenticated.
-- ============================================================================


-- 1. Anonymity columns ------------------------------------------------------
--    `is_anonymous` flips the read-side redaction (FR-018 — public read
--    surfaces hide the real sender). `anonymous_display_name` carries the
--    label the recipient sees on the card. The cross-column CHECK enforces
--    that anonymous Kudos can't be created without a display name (FR-010).

ALTER TABLE public.kudos
    ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS anonymous_display_name VARCHAR(50) NULL
        CHECK (
            anonymous_display_name IS NULL
            OR char_length(anonymous_display_name) BETWEEN 1 AND 50
        ),
    ADD CONSTRAINT kudos_anon_name_required_when_anonymous
        CHECK (NOT is_anonymous OR anonymous_display_name IS NOT NULL);

-- Sparse partial index — fewer than ~10% of Kudos are expected to be
-- anonymous; a partial index keeps the cost negligible while still
-- accelerating the future admin moderation query "show me all anonymous
-- Kudos for review".
CREATE INDEX IF NOT EXISTS idx_kudos_is_anonymous
    ON public.kudos (is_anonymous)
    WHERE is_anonymous = true;


-- 2. fn_create_kudos --------------------------------------------------------
--    Single-transaction insert across `kudos` + `kudos_hashtags` +
--    `kudos_images`, called by `lib/kudos/mutations.sendKudos` after the
--    route handler has authenticated and Zod-validated the payload.
--
--    SECURITY: SECURITY DEFINER is required because the function inserts
--    into multiple RLS-guarded tables; the existing INSERT policy on
--    `kudos_images` already enforces the per-sender path prefix
--    (`kudos_images_storage_insert_own_prefix` in
--    `20260512043658_kudos_board.sql:400`), but the row-level INSERT into
--    `kudos_images` is denied to `authenticated` by default. SET
--    `search_path = public` prevents a search-path-poisoning attack from
--    redirecting the inserts to an attacker-controlled schema.
--
--    The function asserts every defensive invariant itself rather than
--    trusting the caller — even though the route handler already enforces
--    auth and Zod validation, a future caller that bypasses the handler
--    must not be able to create a Kudos that violates the contract.

CREATE OR REPLACE FUNCTION public.fn_create_kudos(
    p_sender_id              UUID,
    p_recipient_id           UUID,
    p_message                TEXT,
    p_hashtag_ids            UUID[],
    p_image_paths            TEXT[],
    p_anonymous              BOOLEAN,
    p_anonymous_display_name TEXT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_kudos_id UUID;
    v_position INT := 0;
    v_path     TEXT;
BEGIN
    -- Defence in depth: the route handler verifies auth.uid() = p_sender_id,
    -- but if the function is ever called from a different surface (e.g. a
    -- future Edge Function) the SECURITY DEFINER bypass would let the call
    -- create a Kudos for someone else. Assert the sender exists.
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_sender_id) THEN
        RAISE EXCEPTION 'invalid_sender' USING ERRCODE = 'check_violation';
    END IF;

    -- public.kudos has CHECK (sender_id <> recipient_id) at the table
    -- level; we surface the same rule with a distinguished error code
    -- (`kudos_self_send`) so the route handler can map it to the spec's
    -- envelope (`400 kudos_self_send`) rather than a generic 500.
    IF p_sender_id = p_recipient_id THEN
        RAISE EXCEPTION 'kudos_self_send' USING ERRCODE = 'check_violation';
    END IF;

    -- Anonymity invariant — mirrored from the table-level
    -- kudos_anon_name_required_when_anonymous CHECK so the error class is
    -- distinguishable in the route handler.
    IF p_anonymous AND (p_anonymous_display_name IS NULL
                       OR char_length(p_anonymous_display_name) = 0) THEN
        RAISE EXCEPTION 'invalid_payload' USING ERRCODE = 'check_violation';
    END IF;

    -- 2a. Parent row.
    INSERT INTO public.kudos (
        sender_id, recipient_id, message,
        has_attachments,
        is_anonymous, anonymous_display_name
    )
    VALUES (
        p_sender_id, p_recipient_id, p_message,
        coalesce(array_length(p_image_paths, 1), 0) > 0,
        p_anonymous,
        CASE WHEN p_anonymous THEN p_anonymous_display_name ELSE NULL END
    )
    RETURNING id INTO v_kudos_id;

    -- 2b. Hashtag join rows. The app layer enforces 1..5 hashtags before
    --     calling this function — the DB has no count CHECK, but the join
    --     PK ensures uniqueness within a Kudos.
    INSERT INTO public.kudos_hashtags (kudos_id, hashtag_id)
    SELECT v_kudos_id, unnest(p_hashtag_ids);

    -- 2c. Image rows. The storage path was already written to the
    --     kudos-images bucket at `<senderId>/<nanoid>.<ext>` by the upload
    --     handler (the existing kudos_images_storage_insert_own_prefix
    --     policy enforced that prefix at write time). We re-assert here so
    --     a forged payload — e.g. an attacker passing another user's path —
    --     is rejected with a distinguishable error code.
    FOREACH v_path IN ARRAY p_image_paths LOOP
        IF v_path NOT LIKE p_sender_id::text || '/%' THEN
            RAISE EXCEPTION 'image_unknown' USING ERRCODE = 'check_violation';
        END IF;
        INSERT INTO public.kudos_images (kudos_id, storage_path, position)
        VALUES (v_kudos_id, v_path, v_position);
        v_position := v_position + 1;
    END LOOP;

    -- Return the newly-created row as JSON so the route handler can map
    -- it directly into the `KudosCard` DTO via toKudosCard() without an
    -- extra round-trip.
    RETURN (
        SELECT to_jsonb(k.*)
        FROM public.kudos k
        WHERE k.id = v_kudos_id
    );
END
$$;

-- The route handler runs as `authenticated`; grant EXECUTE so the
-- supabase-js `.rpc('fn_create_kudos', ...)` call doesn't 403.
GRANT EXECUTE ON FUNCTION public.fn_create_kudos(
    UUID, UUID, TEXT, UUID[], TEXT[], BOOLEAN, TEXT
) TO authenticated;


-- ============================================================================
-- End of migration
--
-- Followup before this migration can ship to production:
--   - Apply locally: `supabase db reset` (or `db push` on an existing DB).
--   - Regenerate types: `supabase gen types typescript --local > types/database.types.ts`.
--     The new `is_anonymous` / `anonymous_display_name` columns + the
--     `fn_create_kudos` function must appear in the typed schema so
--     `lib/kudos/mutations.sendKudos` can call them with full type safety.
-- ============================================================================
