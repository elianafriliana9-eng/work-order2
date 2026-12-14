-- ==============================================================================
-- MIGRATION: 20261211000003_add_management_role_and_bast_rls.sql
-- DESCRIPTION:
--   1. Add 'management' to public.user_role enum (for Divisi/Manajemen mobile requesters).
--   2. Enable full Supabase BAST Handover sync between Web (it_support) & Mobile:
--      - Write RLS policy for IT on asset_handover_signers
--      - Atomic SECURITY DEFINER RPC `sign_bast_handover` so employees/management
--        can sign or decline BAST directly inside Mobile App (no web link needed)
--        and automatically complete the handover & transfer asset PIC in DB.
-- ==============================================================================

-- 1. Add 'management' to enum (must be outside explicit transaction block)
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'management';

BEGIN;

-- 2. Allow IT (head_it / it_support / admin) to insert/update/delete signers
DROP POLICY IF EXISTS "signers_write_policy" ON public.asset_handover_signers;
CREATE POLICY "signers_write_policy" ON public.asset_handover_signers
    FOR ALL
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    )
    WITH CHECK (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    );

-- 3. Atomic RPC for signing or declining a BAST directly from Mobile or Web
CREATE OR REPLACE FUNCTION public.sign_bast_handover(
    p_signer_id UUID,
    p_action TEXT, -- 'sign' | 'decline'
    p_decline_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_user_email TEXT := LOWER(COALESCE(auth.jwt() ->> 'email', ''));
    v_user_role TEXT := get_current_user_role();
    v_signer RECORD;
    v_handover RECORD;
    v_pending_count INT;
    v_cert TEXT;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_action NOT IN ('sign', 'decline') THEN
        RAISE EXCEPTION 'Invalid action: %', p_action;
    END IF;

    SELECT * INTO v_signer
    FROM public.asset_handover_signers
    WHERE id = p_signer_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'BAST signer record not found';
    END IF;

    -- Authorization check: must be the assigned signer (by ID or email) or IT admin
    IF v_signer.signer_id IS DISTINCT FROM v_user_id
       AND LOWER(COALESCE(v_signer.signer_email, '')) <> v_user_email
       AND v_user_role NOT IN ('admin', 'head_it', 'it_support')
    THEN
        RAISE EXCEPTION 'You are not authorized to sign this BAST';
    END IF;

    IF v_signer.status <> 'pending' THEN
        RAISE EXCEPTION 'Signer status is already %', v_signer.status;
    END IF;

    SELECT * INTO v_handover
    FROM public.asset_handovers
    WHERE id = v_signer.handover_id
    FOR UPDATE;

    IF NOT FOUND OR v_handover.status NOT IN ('pending_signatures', 'partially_signed') THEN
        RAISE EXCEPTION 'BAST document is no longer active for signing';
    END IF;

    IF p_action = 'sign' THEN
        v_cert := 'CERT-' || UPPER(substr(md5(p_signer_id::TEXT || now()::TEXT), 1, 12));

        UPDATE public.asset_handover_signers
        SET
            signer_id = COALESCE(signer_id, v_user_id),
            status = 'signed',
            signed_at = now(),
            signature_certificate = v_cert
        WHERE id = p_signer_id;

        INSERT INTO public.asset_audit_logs (
            asset_id, action_type, actor_id, actor_name, actor_role, description, document_number
        ) VALUES (
            v_handover.asset_id,
            'SIGNATURE_COMPLETED',
            v_user_id,
            v_signer.signer_name,
            v_signer.signer_role,
            'Menandatangani BAST ' || v_handover.document_number || ' (' || v_signer.signer_role || ')',
            v_handover.document_number
        );

        -- Check if all signers have signed
        SELECT COUNT(*) INTO v_pending_count
        FROM public.asset_handover_signers
        WHERE handover_id = v_handover.id
          AND status <> 'signed';

        IF v_pending_count = 0 THEN
            UPDATE public.asset_handovers
            SET status = 'completed', completed_at = now()
            WHERE id = v_handover.id;

            -- Transfer asset to new PIC from to_pic_snapshot
            UPDATE public.assets
            SET
                current_pic_name = COALESCE(v_handover.to_pic_snapshot ->> 'name', current_pic_name),
                current_pic_role = COALESCE(v_handover.to_pic_snapshot ->> 'role', current_pic_role),
                current_pic_email = COALESCE(v_handover.to_pic_snapshot ->> 'email', current_pic_email),
                condition = v_handover.condition_at_transfer,
                location = v_handover.location_at_transfer,
                status = 'Aktif'
            WHERE id = v_handover.asset_id;

            INSERT INTO public.asset_audit_logs (
                asset_id, action_type, actor_id, actor_name, actor_role, description,
                from_pic_snapshot, to_pic_snapshot, document_number
            ) VALUES (
                v_handover.asset_id,
                'HANDOVER',
                v_user_id,
                v_signer.signer_name,
                'System BAST',
                'BAST ' || v_handover.document_number || ' selesai ditandatangani semua pihak. PIC aset resmi berpindah.',
                v_handover.from_pic_snapshot,
                v_handover.to_pic_snapshot,
                v_handover.document_number
            );
        ELSE
            UPDATE public.asset_handovers
            SET status = 'partially_signed'
            WHERE id = v_handover.id;
        END IF;

        RETURN jsonb_build_object(
            'success', true,
            'action', 'sign',
            'certificate', v_cert,
            'handover_completed', (v_pending_count = 0)
        );
    ELSE
        -- Decline action
        UPDATE public.asset_handover_signers
        SET
            signer_id = COALESCE(signer_id, v_user_id),
            status = 'declined',
            declined_at = now(),
            decline_reason = COALESCE(NULLIF(btrim(p_decline_reason), ''), 'Ditolak oleh penandatangan')
        WHERE id = p_signer_id;

        UPDATE public.asset_handovers
        SET status = 'declined'
        WHERE id = v_handover.id;

        INSERT INTO public.asset_audit_logs (
            asset_id, action_type, actor_id, actor_name, actor_role, description, document_number
        ) VALUES (
            v_handover.asset_id,
            'SIGNATURE_REVOKED',
            v_user_id,
            v_signer.signer_name,
            v_signer.signer_role,
            'Menolak BAST ' || v_handover.document_number || ': ' || COALESCE(p_decline_reason, '-'),
            v_handover.document_number
        );

        RETURN jsonb_build_object(
            'success', true,
            'action', 'decline'
        );
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sign_bast_handover(UUID, TEXT, TEXT) TO authenticated;

COMMIT;
