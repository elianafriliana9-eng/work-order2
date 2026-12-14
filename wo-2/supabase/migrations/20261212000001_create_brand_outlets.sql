-- ==============================================================================
-- MIGRATION: 20261212000001_create_brand_outlets.sql
-- DESCRIPTION:
--   1. Create `public.brand_outlets` table to store outlet locations per Brand,
--      managed from Web Admin (/admin/outlets) and consumed by Web & Mobile forms.
--   2. Add `outlets TEXT[]` column to `public.work_orders` to persist checked
--      outlet locations per ticket.
--   3. Configure RLS so all authenticated users can read active outlets and
--      Head IT / Admin can manage (CRUD) outlets.
--   4. Seed initial sample outlets for Kingtech (idempotent).
-- ==============================================================================

BEGIN;

-- 1. Create brand_outlets table
CREATE TABLE IF NOT EXISTS public.brand_outlets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_name TEXT NOT NULL,
    outlet_name TEXT NOT NULL,
    location_detail TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_brand_outlets_brand_outlet UNIQUE (brand_name, outlet_name)
);

CREATE INDEX IF NOT EXISTS idx_brand_outlets_brand_name
    ON public.brand_outlets (brand_name);

CREATE INDEX IF NOT EXISTS idx_brand_outlets_active
    ON public.brand_outlets (brand_name, is_active);

-- 2. Add outlets column to work_orders
ALTER TABLE public.work_orders
    ADD COLUMN IF NOT EXISTS outlets TEXT[] DEFAULT '{}'::TEXT[];

COMMENT ON COLUMN public.work_orders.outlets IS
    'Selected outlet names under the chosen brand for this work order';

-- 3. Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_brand_outlets_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_brand_outlets_updated_at ON public.brand_outlets;
CREATE TRIGGER trg_brand_outlets_updated_at
    BEFORE UPDATE ON public.brand_outlets
    FOR EACH ROW
    EXECUTE FUNCTION public.set_brand_outlets_updated_at();

-- 4. Enable RLS & Policies
ALTER TABLE public.brand_outlets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "brand_outlets_select_policy" ON public.brand_outlets;
CREATE POLICY "brand_outlets_select_policy" ON public.brand_outlets
    FOR SELECT
    TO authenticated
    USING (
        is_active = true
        OR get_current_user_role() IN ('head_it', 'admin', 'designer', 'it_dev', 'it_support')
    );

DROP POLICY IF EXISTS "brand_outlets_admin_write_policy" ON public.brand_outlets;
CREATE POLICY "brand_outlets_admin_write_policy" ON public.brand_outlets
    FOR ALL
    TO authenticated
    USING (
        get_current_user_role() IN ('head_it', 'admin')
    )
    WITH CHECK (
        get_current_user_role() IN ('head_it', 'admin')
    );

-- 5. Seed sample Kingtech outlets (idempotent)
INSERT INTO public.brand_outlets (brand_name, outlet_name, location_detail, is_active)
VALUES
    ('Kingtech', 'Terminal 2A CGK', 'Bandara Soekarno-Hatta Terminal 2A', true),
    ('Kingtech', 'Terminal 3B CGK', 'Bandara Soekarno-Hatta Terminal 3B', true)
ON CONFLICT (brand_name, outlet_name) DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
