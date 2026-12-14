-- ==============================================================================
-- MIGRATION: 20261214000004_allow_nullable_asset_id_on_repairs.sql
-- DESCRIPTION:
--   1. Allow public.asset_repairs.asset_id to be NULL so repair tickets for
--      unregistered/shared office devices (e.g. office printer) submitted from
--      Mobile or Web still enter the IT Support repair queue (/admin/assets).
--   2. Backfill existing work_orders (category = 'Asset') that were submitted
--      without a linked asset into public.asset_repairs so they appear in
--      /admin/assets immediately.
-- Safe to re-run (idempotent).
-- ==============================================================================

BEGIN;

-- 1. Allow asset_id to be nullable on asset_repairs
ALTER TABLE public.asset_repairs
    ALTER COLUMN asset_id DROP NOT NULL;

-- 2. Keep work_order_id reference (nullable, unique) for idempotent sync/backfill
ALTER TABLE public.asset_repairs
    ADD COLUMN IF NOT EXISTS work_order_id UUID REFERENCES public.work_orders(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_asset_repairs_work_order_id
    ON public.asset_repairs(work_order_id)
    WHERE work_order_id IS NOT NULL;

-- 3. Backfill existing Asset work_orders that are not yet in asset_repairs
INSERT INTO public.asset_repairs (
    work_order_id,
    asset_id,
    asset_tag,
    asset_name,
    asset_brand,
    asset_category,
    repair_category,
    issue_type,
    issue_title,
    issue_description,
    priority,
    reported_by_id,
    reported_by,
    reported_by_email,
    reported_at,
    status,
    timeline
)
SELECT
    w.id,
    NULL,
    'UMUM',
    COALESCE(NULLIF(w.platform, ''), 'Perangkat Umum'),
    COALESCE(w.brand, 'Head Office'),
    'Lainnya',
    CASE
        WHEN lower(COALESCE(w.platform, '') || ' ' || COALESCE(w.description, '')) LIKE '%software%'
            THEN 'Software'
        ELSE 'Hardware'
    END,
    'Kerusakan Fisik / Lainnya',
    w.title,
    COALESCE(w.description, w.title),
    CASE WHEN w.priority IN ('P1', 'P2', 'P3') THEN w.priority ELSE 'P2' END,
    w.user_id,
    COALESCE(p.full_name, u.email, 'Pemohon'),
    COALESCE(u.email, ''),
    COALESCE(w.created_at, now()),
    CASE
        WHEN w.status = 'Completed' THEN 'Selesai'
        WHEN w.status = 'Rejected' THEN 'Dibatalkan'
        WHEN w.status IN ('Execution', 'On Progress') THEN 'Eksekusi'
        WHEN w.status = 'Verified' THEN 'Verifikasi'
        WHEN w.status = 'Review' THEN 'Result'
        ELSE 'Open'
    END,
    jsonb_build_array(
        jsonb_build_object(
            'id', 'tl-sync-' || substr(w.id::text, 1, 8),
            'timestamp', to_char(COALESCE(w.created_at, now()) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
            'status', 'Open',
            'actor', COALESCE(p.full_name, u.email, 'Pemohon'),
            'note', 'Tiket aset disinkronkan dari Work Order mobile/web.'
        )
    )
FROM public.work_orders w
LEFT JOIN public.profiles p ON p.id = w.user_id
LEFT JOIN auth.users u ON u.id = w.user_id
WHERE w.category = 'Asset'
  AND NOT EXISTS (
      SELECT 1 FROM public.asset_repairs r WHERE r.work_order_id = w.id
  );

COMMIT;
