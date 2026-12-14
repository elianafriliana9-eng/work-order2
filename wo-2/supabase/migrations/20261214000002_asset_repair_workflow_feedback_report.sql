-- ==============================================================================
-- MIGRATION: 20261214000002_asset_repair_workflow_feedback_report.sql
-- DESCRIPTION:
--   Align public.asset_repairs with the Asset Repair Ticketing Flow:
--     User <-> Database Aset -> Lapor Kerusakan (Open) -> IT Support
--     (Verifikasi -> Eksekusi -> Result) -> Feedback Ticket (User)
--     -> Report Otomatis (Head IT)
-- Safe to re-run (idempotent).
-- ==============================================================================

BEGIN;

-- 1. Add workflow stage timestamps, user feedback, and auto-report columns
ALTER TABLE public.asset_repairs
    ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS verified_by TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS result_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS feedback_rating SMALLINT,
    ADD COLUMN IF NOT EXISTS feedback_comment TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS feedback_confirmed BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS feedback_submitted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS head_it_reported_at TIMESTAMPTZ;

-- 2. Add rating range constraint (1..5)
ALTER TABLE public.asset_repairs
    DROP CONSTRAINT IF EXISTS asset_repairs_feedback_rating_check;
ALTER TABLE public.asset_repairs
    ADD CONSTRAINT asset_repairs_feedback_rating_check CHECK (
        feedback_rating IS NULL OR (feedback_rating >= 1 AND feedback_rating <= 5)
    );

-- 3. Update status check constraint to support Verifikasi -> Eksekusi -> Result -> Selesai
--    while keeping legacy values valid during transition
ALTER TABLE public.asset_repairs
    DROP CONSTRAINT IF EXISTS asset_repairs_status_check;
ALTER TABLE public.asset_repairs
    ADD CONSTRAINT asset_repairs_status_check CHECK (
        status IN (
            'Open',
            'Verifikasi',
            'Eksekusi',
            'Result',
            'Selesai',
            'Dibatalkan',
            -- Legacy statuses retained for backward compatibility
            'Diagnosa',
            'Menunggu Part',
            'Dalam Perbaikan',
            'Testing / QC'
        )
    );

-- 4. Normalize any existing legacy status rows to the new workflow stages
UPDATE public.asset_repairs
SET status = 'Verifikasi',
    verified_at = COALESCE(verified_at, started_at, updated_at)
WHERE status = 'Diagnosa';

UPDATE public.asset_repairs
SET status = 'Eksekusi'
WHERE status IN ('Menunggu Part', 'Dalam Perbaikan', 'Testing / QC');

UPDATE public.asset_repairs
SET head_it_reported_at = COALESCE(head_it_reported_at, completed_at, updated_at)
WHERE status = 'Selesai' AND head_it_reported_at IS NULL;

-- 5. Index for Head IT automatic reports query
CREATE INDEX IF NOT EXISTS idx_asset_repairs_head_it_reported
    ON public.asset_repairs(head_it_reported_at DESC)
    WHERE head_it_reported_at IS NOT NULL;

-- 6. SECURITY DEFINER RPC for User Feedback Ticket submission
--    - Allows the ticket reporter (or IT/Head IT) to submit feedback once status is 'Result' or 'Selesai'
--    - If confirmed = true: marks ticket 'Selesai', sets head_it_reported_at = now(), restores asset to 'Aktif'
--    - If confirmed = false: returns ticket to 'Eksekusi' for IT Support follow-up
CREATE OR REPLACE FUNCTION public.submit_repair_feedback(
    p_repair_id UUID,
    p_rating SMALLINT,
    p_comment TEXT DEFAULT '',
    p_confirmed BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_repair public.asset_repairs%ROWTYPE;
    v_uid UUID := auth.uid();
    v_email TEXT := lower(COALESCE(auth.jwt() ->> 'email', ''));
    v_role TEXT := COALESCE(get_current_user_role(), 'user');
    v_actor_name TEXT;
    v_next_status TEXT;
    v_note TEXT;
    v_now TIMESTAMPTZ := now();
    v_entry JSONB;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: silakan login terlebih dahulu.';
    END IF;

    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating feedback harus antara 1 sampai 5.';
    END IF;

    SELECT * INTO v_repair
    FROM public.asset_repairs
    WHERE id = p_repair_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Tiket perbaikan tidak ditemukan.';
    END IF;

    -- Verify permission: reporter or IT staff
    IF v_repair.reported_by_id IS DISTINCT FROM v_uid
       AND lower(COALESCE(v_repair.reported_by_email, '')) <> v_email
       AND v_role NOT IN ('admin', 'head_it', 'it_support') THEN
        RAISE EXCEPTION 'Anda tidak memiliki izin untuk memberi feedback pada tiket ini.';
    END IF;

    IF v_repair.status NOT IN ('Result', 'Selesai') THEN
        RAISE EXCEPTION 'Feedback hanya dapat dikirim setelah IT Support menyelesaikan tahap Result.';
    END IF;

    SELECT COALESCE(full_name, v_repair.reported_by, 'User')
    INTO v_actor_name
    FROM public.profiles
    WHERE id = v_uid;

    v_actor_name := COALESCE(v_actor_name, v_repair.reported_by, 'User');

    IF p_confirmed THEN
        v_next_status := 'Selesai';
        v_note := format(
            'Feedback user diterima (★%s/5)%s — Report otomatis terkirim ke Head IT.',
            p_rating,
            CASE WHEN length(btrim(COALESCE(p_comment, ''))) > 0
                 THEN ': "' || btrim(p_comment) || '"'
                 ELSE ''
            END
        );
    ELSE
        v_next_status := 'Eksekusi';
        v_note := format(
            'User melaporkan kendala belum tuntas (★%s/5)%s — Dikembalikan ke Eksekusi IT Support.',
            p_rating,
            CASE WHEN length(btrim(COALESCE(p_comment, ''))) > 0
                 THEN ': "' || btrim(p_comment) || '"'
                 ELSE ''
            END
        );
    END IF;

    v_entry := jsonb_build_object(
        'id', 'tl-fb-' || floor(extract(epoch from v_now) * 1000)::text,
        'timestamp', to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        'status', v_next_status,
        'actor', v_actor_name,
        'note', v_note
    );

    UPDATE public.asset_repairs
    SET status = v_next_status,
        feedback_rating = p_rating,
        feedback_comment = btrim(COALESCE(p_comment, '')),
        feedback_confirmed = p_confirmed,
        feedback_submitted_at = v_now,
        completed_at = CASE WHEN p_confirmed THEN COALESCE(completed_at, v_now) ELSE completed_at END,
        head_it_reported_at = CASE WHEN p_confirmed THEN v_now ELSE head_it_reported_at END,
        timeline = COALESCE(timeline, '[]'::jsonb) || jsonb_build_array(v_entry),
        updated_at = v_now
    WHERE id = p_repair_id;

    -- Keep linked asset synced
    IF p_confirmed THEN
        UPDATE public.assets
        SET status = 'Aktif',
            condition = CASE WHEN condition = 'Dalam Perbaikan' THEN 'Baik' ELSE condition END,
            updated_at = v_now
        WHERE id = v_repair.asset_id;
    ELSE
        UPDATE public.assets
        SET status = 'Dalam Perbaikan',
            condition = 'Dalam Perbaikan',
            updated_at = v_now
        WHERE id = v_repair.asset_id;
    END IF;

    RETURN jsonb_build_object(
        'id', p_repair_id,
        'status', v_next_status,
        'feedback_rating', p_rating,
        'feedback_confirmed', p_confirmed,
        'head_it_reported_at', CASE WHEN p_confirmed THEN v_now ELSE NULL END
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_repair_feedback(UUID, SMALLINT, TEXT, BOOLEAN) TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
