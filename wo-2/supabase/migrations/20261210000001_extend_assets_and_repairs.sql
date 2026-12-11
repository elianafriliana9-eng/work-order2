-- ==============================================================================
-- MIGRATION: 20261210000001_extend_assets_and_repairs.sql
-- DESCRIPTION: Self-contained & idempotent schema setup for Asset Management
--              (assets, handovers, signers, audit logs) + Hardware & Software
--              Repair Ticketing (asset_repairs).
--              Safe to run whether 20260309000001 was already applied or not.
-- ==============================================================================

BEGIN;

-- 1. EXTENSIONS & SEQUENCES
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE SEQUENCE IF NOT EXISTS asset_tag_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS asset_repair_ticket_seq START WITH 1 INCREMENT BY 1;

-- 2. HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION generate_next_asset_tag(
    p_year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER
)
RETURNS TEXT AS $$
DECLARE
    v_seq_val BIGINT;
BEGIN
    v_seq_val := nextval('asset_tag_seq');
    RETURN 'AST-' || p_year::TEXT || '-' || LPAD(v_seq_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql VOLATILE;

CREATE OR REPLACE FUNCTION generate_next_repair_ticket_number(
    p_year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER
)
RETURNS TEXT AS $$
DECLARE
    v_seq_val BIGINT;
BEGIN
    v_seq_val := nextval('asset_repair_ticket_seq');
    RETURN 'RPR-' || p_year::TEXT || '-' || LPAD(v_seq_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql VOLATILE;

CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS TEXT AS $$
DECLARE
    v_role TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN 'anon';
    END IF;

    SELECT role INTO v_role
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1;

    RETURN COALESCE(v_role, 'user');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION touch_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enforce_asset_tag_immutability()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.asset_tag IS DISTINCT FROM NEW.asset_tag THEN
        RAISE EXCEPTION 'Asset tag is immutable and cannot be updated once assigned. Tag: %', OLD.asset_tag;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION protect_audit_log_immutability()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Security Policy Violation: asset_audit_logs is strictly append-only. Modification or deletion is forbidden.';
END;
$$ LANGUAGE plpgsql;

-- 3. CORE ASSET TABLES (CREATE IF NOT EXISTS)

-- 3.1 Master Assets Table
CREATE TABLE IF NOT EXISTS public.assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_tag TEXT NOT NULL DEFAULT generate_next_asset_tag(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    serial_number TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    brand_model TEXT NOT NULL,
    specs TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT 'Gudang IT',
    current_pic_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    current_pic_name TEXT,
    current_pic_role TEXT,
    current_pic_email TEXT,
    acquisition_date DATE NOT NULL DEFAULT CURRENT_DATE,
    purchase_year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
    acquisition_value NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (acquisition_value >= 0),
    purchase_price_range TEXT NOT NULL DEFAULT 'Rp 10 - 20 Juta',
    condition TEXT NOT NULL DEFAULT 'Baik',
    status TEXT NOT NULL DEFAULT 'Tersedia',
    warranty_expiry DATE,
    notes TEXT DEFAULT '',
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT assets_asset_tag_unique UNIQUE (asset_tag),
    CONSTRAINT assets_status_check CHECK (
        status IN ('Tersedia', 'Aktif', 'Dalam Perbaikan', 'Afkir')
    ),
    CONSTRAINT assets_condition_check CHECK (
        condition IN ('Baik', 'Rusak Ringan', 'Dalam Perbaikan', 'Rusak Berat')
    ),
    CONSTRAINT assets_active_must_have_pic CHECK (
        status <> 'Aktif' OR current_pic_id IS NOT NULL OR (current_pic_name IS NOT NULL AND btrim(current_pic_name) <> '')
    ),
    CONSTRAINT assets_available_pic_null CHECK (
        status <> 'Tersedia' OR current_pic_id IS NULL
    ),
    CONSTRAINT assets_afkir_pic_null CHECK (
        status <> 'Afkir' OR current_pic_id IS NULL
    )
);

-- Ensure new columns exist if public.assets was created by an older migration
ALTER TABLE public.assets
    ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS purchase_year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
    ADD COLUMN IF NOT EXISTS purchase_price_range TEXT NOT NULL DEFAULT 'Rp 10 - 20 Juta';

-- Backfill any existing rows missing new fields
UPDATE public.assets
SET
    brand = CASE
        WHEN btrim(brand) = '' THEN split_part(btrim(brand_model), ' ', 1)
        ELSE brand
    END,
    purchase_year = COALESCE(EXTRACT(YEAR FROM acquisition_date)::INTEGER, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER),
    purchase_price_range = CASE
        WHEN acquisition_value < 5000000 THEN '< Rp 5 Juta'
        WHEN acquisition_value < 10000000 THEN 'Rp 5 - 10 Juta'
        WHEN acquisition_value < 20000000 THEN 'Rp 10 - 20 Juta'
        WHEN acquisition_value <= 50000000 THEN 'Rp 20 - 50 Juta'
        ELSE '> Rp 50 Juta'
    END;

-- Apply / refresh category & price range constraints
ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_category_check;
ALTER TABLE public.assets ADD CONSTRAINT assets_category_check CHECK (
    category IN (
        'Laptop',
        'Desktop',
        'Monitor',
        'Server',
        'Networking',
        'Peripheral',
        'Mobile Device',
        'Printer / Scanner',
        'Software / Lisensi',
        'Lainnya'
    )
);

ALTER TABLE public.assets DROP CONSTRAINT IF EXISTS assets_purchase_price_range_check;
ALTER TABLE public.assets ADD CONSTRAINT assets_purchase_price_range_check CHECK (
    purchase_price_range IN (
        '< Rp 5 Juta',
        'Rp 5 - 10 Juta',
        'Rp 10 - 20 Juta',
        'Rp 20 - 50 Juta',
        '> Rp 50 Juta'
    )
);

-- 3.2 Asset Handovers (BAST Documents)
CREATE TABLE IF NOT EXISTS public.asset_handovers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE RESTRICT,
    document_number TEXT NOT NULL UNIQUE,
    document_version TEXT NOT NULL DEFAULT 'v1.0',
    document_hash TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    transfer_date DATE NOT NULL DEFAULT CURRENT_DATE,
    reason TEXT NOT NULL,
    condition_at_transfer TEXT NOT NULL,
    location_at_transfer TEXT NOT NULL,
    notes TEXT DEFAULT '',
    from_pic_snapshot JSONB,
    to_pic_snapshot JSONB,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    revoked_reason TEXT,
    superseded_by UUID REFERENCES public.asset_handovers(id),

    CONSTRAINT asset_handovers_status_check CHECK (
        status IN ('draft', 'pending_signatures', 'partially_signed', 'completed', 'declined', 'expired', 'revoked', 'superseded')
    ),
    CONSTRAINT asset_handovers_condition_check CHECK (
        condition_at_transfer IN ('Baik', 'Rusak Ringan', 'Dalam Perbaikan', 'Rusak Berat')
    )
);

-- 3.3 Asset Handover Signers
CREATE TABLE IF NOT EXISTS public.asset_handover_signers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    handover_id UUID NOT NULL REFERENCES public.asset_handovers(id) ON DELETE CASCADE,
    signer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    signer_name TEXT NOT NULL,
    signer_email TEXT NOT NULL,
    signer_role TEXT NOT NULL,
    signing_order INT NOT NULL DEFAULT 1,
    token_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending',
    signed_at TIMESTAMPTZ,
    signature_certificate TEXT,
    signature_ip TEXT,
    signature_user_agent TEXT,
    declined_at TIMESTAMPTZ,
    decline_reason TEXT,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '72 hours'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT asset_signers_status_check CHECK (
        status IN ('pending', 'signed', 'declined', 'expired', 'revoked', 'superseded')
    ),
    CONSTRAINT asset_signers_role_check CHECK (
        signer_role IN ('Penyerah (IT)', 'Penerima (PIC Baru)', 'Mengetahui (Atasan)')
    )
);

-- 3.4 Immutable Audit Logs (Append-Only)
CREATE TABLE IF NOT EXISTS public.asset_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
    action_type TEXT NOT NULL,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    description TEXT NOT NULL,
    from_pic_snapshot JSONB,
    to_pic_snapshot JSONB,
    document_number TEXT,
    changes_diff JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3.5 Asset Repairs Table (Hardware & Software Ticketing & Tracking)
CREATE TABLE IF NOT EXISTS public.asset_repairs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number TEXT NOT NULL UNIQUE DEFAULT generate_next_repair_ticket_number(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    asset_tag TEXT NOT NULL,
    asset_name TEXT NOT NULL,
    asset_brand TEXT DEFAULT '',
    asset_category TEXT DEFAULT '',
    repair_category TEXT NOT NULL,
    issue_type TEXT NOT NULL,
    issue_title TEXT NOT NULL,
    issue_description TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'P2',
    reported_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reported_by TEXT NOT NULL,
    reported_by_email TEXT DEFAULT '',
    reported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    assigned_technician TEXT DEFAULT 'Belum ditugaskan',
    vendor_or_service_center TEXT DEFAULT 'Internal IT Support',
    status TEXT NOT NULL DEFAULT 'Open',
    diagnosis_notes TEXT DEFAULT '',
    resolution_notes TEXT DEFAULT '',
    estimated_cost NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (estimated_cost >= 0),
    actual_cost NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (actual_cost >= 0),
    sla_deadline TIMESTAMPTZ,
    sla_hours INTEGER CHECK (sla_hours IS NULL OR sla_hours > 0),
    sla_notes TEXT DEFAULT '',
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT asset_repairs_category_check CHECK (
        repair_category IN ('Hardware', 'Software')
    ),
    CONSTRAINT asset_repairs_priority_check CHECK (
        priority IN ('P1', 'P2', 'P3')
    ),
    CONSTRAINT asset_repairs_status_check CHECK (
        status IN (
            'Open',
            'Diagnosa',
            'Menunggu Part',
            'Dalam Perbaikan',
            'Testing / QC',
            'Selesai',
            'Dibatalkan'
        )
    )
);

-- Ensure SLA columns exist if asset_repairs was already created earlier
ALTER TABLE public.asset_repairs
    ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS sla_hours INTEGER,
    ADD COLUMN IF NOT EXISTS sla_notes TEXT DEFAULT '';

-- 4. INDEXES
CREATE INDEX IF NOT EXISTS idx_assets_category ON public.assets(category);
CREATE INDEX IF NOT EXISTS idx_assets_status ON public.assets(status);
CREATE INDEX IF NOT EXISTS idx_assets_current_pic_id ON public.assets(current_pic_id);
CREATE INDEX IF NOT EXISTS idx_assets_serial_ci ON public.assets(LOWER(serial_number));
CREATE INDEX IF NOT EXISTS idx_assets_tag_ci ON public.assets(LOWER(asset_tag));
CREATE INDEX IF NOT EXISTS idx_assets_brand ON public.assets(LOWER(brand));
CREATE INDEX IF NOT EXISTS idx_assets_purchase_year ON public.assets(purchase_year);
CREATE INDEX IF NOT EXISTS idx_assets_purchase_price_range ON public.assets(purchase_price_range);
CREATE INDEX IF NOT EXISTS idx_assets_condition ON public.assets(condition);

CREATE INDEX IF NOT EXISTS idx_handovers_asset_id ON public.asset_handovers(asset_id);
CREATE INDEX IF NOT EXISTS idx_handovers_status ON public.asset_handovers(status);
CREATE INDEX IF NOT EXISTS idx_handovers_doc_num ON public.asset_handovers(document_number);

CREATE INDEX IF NOT EXISTS idx_signers_handover_id ON public.asset_handover_signers(handover_id);
CREATE INDEX IF NOT EXISTS idx_signers_token_hash ON public.asset_handover_signers(token_hash);
CREATE INDEX IF NOT EXISTS idx_signers_email ON public.asset_handover_signers(signer_email);

CREATE INDEX IF NOT EXISTS idx_audit_asset_id ON public.asset_audit_logs(asset_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.asset_audit_logs(timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_asset_repairs_asset_id ON public.asset_repairs(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_repairs_category ON public.asset_repairs(repair_category);
CREATE INDEX IF NOT EXISTS idx_asset_repairs_status ON public.asset_repairs(status);
CREATE INDEX IF NOT EXISTS idx_asset_repairs_reported_by_id ON public.asset_repairs(reported_by_id);
CREATE INDEX IF NOT EXISTS idx_asset_repairs_reported_at ON public.asset_repairs(reported_at DESC);

-- 5. TRIGGERS
DROP TRIGGER IF EXISTS trg_assets_touch ON public.assets;
CREATE TRIGGER trg_assets_touch
    BEFORE UPDATE ON public.assets
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at_column();

DROP TRIGGER IF EXISTS trg_handovers_touch ON public.asset_handovers;
CREATE TRIGGER trg_handovers_touch
    BEFORE UPDATE ON public.asset_handovers
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at_column();

DROP TRIGGER IF EXISTS trg_asset_repairs_touch ON public.asset_repairs;
CREATE TRIGGER trg_asset_repairs_touch
    BEFORE UPDATE ON public.asset_repairs
    FOR EACH ROW
    EXECUTE FUNCTION touch_updated_at_column();

DROP TRIGGER IF EXISTS trg_protect_asset_tag ON public.assets;
CREATE TRIGGER trg_protect_asset_tag
    BEFORE UPDATE ON public.assets
    FOR EACH ROW
    EXECUTE FUNCTION enforce_asset_tag_immutability();

DROP TRIGGER IF EXISTS trg_prevent_audit_tampering ON public.asset_audit_logs;
CREATE TRIGGER trg_prevent_audit_tampering
    BEFORE UPDATE OR DELETE ON public.asset_audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION protect_audit_log_immutability();

-- 6. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_handover_signers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_repairs ENABLE ROW LEVEL SECURITY;

-- 6.1 public.assets
DROP POLICY IF EXISTS "assets_read_policy" ON public.assets;
CREATE POLICY "assets_read_policy" ON public.assets
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR current_pic_id = auth.uid()
        OR LOWER(COALESCE(current_pic_email, '')) = LOWER(COALESCE((SELECT email FROM auth.users WHERE id = auth.uid()), ''))
    );

DROP POLICY IF EXISTS "assets_write_policy" ON public.assets;
CREATE POLICY "assets_write_policy" ON public.assets
    FOR ALL
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    )
    WITH CHECK (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    );

-- 6.2 public.asset_handovers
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
               OR signer_email = (SELECT email FROM auth.users WHERE id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "handovers_write_policy" ON public.asset_handovers;
CREATE POLICY "handovers_write_policy" ON public.asset_handovers
    FOR ALL
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    )
    WITH CHECK (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    );

-- 6.3 public.asset_handover_signers
DROP POLICY IF EXISTS "signers_read_policy" ON public.asset_handover_signers;
CREATE POLICY "signers_read_policy" ON public.asset_handover_signers
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR signer_id = auth.uid()
        OR signer_email = (SELECT email FROM auth.users WHERE id = auth.uid())
    );

DROP POLICY IF EXISTS "signers_token_lookup_policy" ON public.asset_handover_signers;
CREATE POLICY "signers_token_lookup_policy" ON public.asset_handover_signers
    FOR SELECT
    TO anon
    USING (token_hash IS NOT NULL);

-- 6.4 public.asset_audit_logs
DROP POLICY IF EXISTS "audit_read_policy" ON public.asset_audit_logs;
CREATE POLICY "audit_read_policy" ON public.asset_audit_logs
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR asset_id IN (
            SELECT id FROM public.assets
            WHERE current_pic_id = auth.uid()
               OR LOWER(COALESCE(current_pic_email, '')) = LOWER(COALESCE((SELECT email FROM auth.users WHERE id = auth.uid()), ''))
        )
    );

DROP POLICY IF EXISTS "audit_insert_policy" ON public.asset_audit_logs;
CREATE POLICY "audit_insert_policy" ON public.asset_audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- 6.5 public.asset_repairs
DROP POLICY IF EXISTS "asset_repairs_read_policy" ON public.asset_repairs;
CREATE POLICY "asset_repairs_read_policy" ON public.asset_repairs
    FOR SELECT
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
        OR reported_by_id = auth.uid()
        OR LOWER(COALESCE(reported_by_email, '')) = LOWER(COALESCE((SELECT email FROM auth.users WHERE id = auth.uid()), ''))
        OR asset_id IN (
            SELECT id FROM public.assets
            WHERE current_pic_id = auth.uid()
               OR LOWER(COALESCE(current_pic_email, '')) = LOWER(COALESCE((SELECT email FROM auth.users WHERE id = auth.uid()), ''))
        )
    );

DROP POLICY IF EXISTS "asset_repairs_insert_policy" ON public.asset_repairs;
CREATE POLICY "asset_repairs_insert_policy" ON public.asset_repairs
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "asset_repairs_update_policy" ON public.asset_repairs;
CREATE POLICY "asset_repairs_update_policy" ON public.asset_repairs
    FOR UPDATE
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    )
    WITH CHECK (
        get_current_user_role() IN ('admin', 'head_it', 'it_support')
    );

DROP POLICY IF EXISTS "asset_repairs_delete_policy" ON public.asset_repairs;
CREATE POLICY "asset_repairs_delete_policy" ON public.asset_repairs
    FOR DELETE
    TO authenticated
    USING (
        get_current_user_role() IN ('admin', 'head_it')
    );

COMMIT;
