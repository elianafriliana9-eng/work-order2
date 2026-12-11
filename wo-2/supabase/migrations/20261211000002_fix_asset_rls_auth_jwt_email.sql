-- ==============================================================================
-- MIGRATION: 20261211000002_fix_asset_rls_auth_jwt_email.sql
-- DESCRIPTION: Replace (SELECT email FROM auth.users ...) with auth.jwt() ->> 'email'
--              in all asset management RLS policies to fix PostgreSQL error 42501
--              ("permission denied for table users").
-- ==============================================================================

BEGIN;

-- 1. public.assets
DROP POLICY IF EXISTS "assets_read_policy" ON public.assets;
CREATE POLICY "assets_read_policy" ON public.assets
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR current_pic_id = auth.uid()
        OR LOWER(COALESCE(current_pic_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    );

-- 2. public.asset_handovers
DROP POLICY IF EXISTS "handovers_read_policy" ON public.asset_handovers;
CREATE POLICY "handovers_read_policy" ON public.asset_handovers
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR created_by = auth.uid()
        OR id IN (
            SELECT handover_id FROM public.asset_handover_signers
            WHERE signer_id = auth.uid()
               OR LOWER(COALESCE(signer_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
        )
    );

-- 3. public.asset_handover_signers
DROP POLICY IF EXISTS "signers_read_policy" ON public.asset_handover_signers;
CREATE POLICY "signers_read_policy" ON public.asset_handover_signers
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR signer_id = auth.uid()
        OR LOWER(COALESCE(signer_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    );

-- 4. public.asset_audit_logs
DROP POLICY IF EXISTS "audit_read_policy" ON public.asset_audit_logs;
CREATE POLICY "audit_read_policy" ON public.asset_audit_logs
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR asset_id IN (
            SELECT id FROM public.assets
            WHERE current_pic_id = auth.uid()
               OR LOWER(COALESCE(current_pic_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
        )
    );

-- 5. public.asset_repairs
DROP POLICY IF EXISTS "asset_repairs_read_policy" ON public.asset_repairs;
CREATE POLICY "asset_repairs_read_policy" ON public.asset_repairs
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR reported_by_id = auth.uid()
        OR LOWER(COALESCE(reported_by_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
        OR asset_id IN (
            SELECT id FROM public.assets
            WHERE current_pic_id = auth.uid()
               OR LOWER(COALESCE(current_pic_email, '')) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
        )
    );

COMMIT;
