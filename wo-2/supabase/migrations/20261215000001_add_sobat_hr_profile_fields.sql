-- ============================================================================
-- Migration: Add Sobat-HR SSO Profile Sync Fields to public.profiles
-- Date: 2026-12-15
-- Ref: PRD_SOBAT_HR_SSO.md (v1.1)
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS sobat_user_id BIGINT,
  ADD COLUMN IF NOT EXISTS employee_code TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS position TEXT,
  ADD COLUMN IF NOT EXISTS division TEXT,
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS outlet_name TEXT,
  ADD COLUMN IF NOT EXISTS track_type TEXT,
  ADD COLUMN IF NOT EXISTS employment_status TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS sobat_synced_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_sobat_user_id
  ON public.profiles (sobat_user_id)
  WHERE sobat_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_employee_code
  ON public.profiles (employee_code)
  WHERE employee_code IS NOT NULL;

-- Reload PostgREST schema cache so new columns are immediately available
NOTIFY pgrst, 'reload schema';
