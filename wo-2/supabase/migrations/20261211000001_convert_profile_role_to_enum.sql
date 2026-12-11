-- ==============================================================================
-- MIGRATION: 20261211000001_convert_profile_role_to_enum.sql
-- DESCRIPTION: Convert public.profiles.role from TEXT to PostgreSQL ENUM
--              (public.user_role) so Supabase Table Editor displays a dropdown
--              of valid role options and enforces valid roles at DB level.
-- ==============================================================================

BEGIN;

-- 1. Create ENUM type public.user_role (idempotent)
DO $$
BEGIN
    CREATE TYPE public.user_role AS ENUM (
        'user',
        'head_it',
        'designer',
        'it_dev',
        'it_support'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 2. Save & temporarily drop any RLS policies that depend on public.profiles.role
CREATE TEMP TABLE _saved_role_policies (
    schemaname TEXT,
    tablename TEXT,
    policyname TEXT,
    permissive TEXT,
    roles NAME[],
    cmd TEXT,
    qual TEXT,
    with_check TEXT
) ON COMMIT DROP;

INSERT INTO _saved_role_policies
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (
      tablename = 'profiles'
      OR COALESCE(qual, '') ILIKE '%profiles%'
      OR COALESCE(with_check, '') ILIKE '%profiles%'
  )
  AND (
      COALESCE(qual, '') ILIKE '%role%'
      OR COALESCE(with_check, '') ILIKE '%role%'
  );

DO $$
DECLARE
    rec RECORD;
BEGIN
    FOR rec IN SELECT * FROM _saved_role_policies LOOP
        EXECUTE format(
            'DROP POLICY IF EXISTS %I ON %I.%I',
            rec.policyname,
            rec.schemaname,
            rec.tablename
        );
    END LOOP;
END $$;

-- 3. Normalize existing values so casting to public.user_role never fails
UPDATE public.profiles
SET role = CASE
    WHEN LOWER(btrim(COALESCE(role::TEXT, ''))) IN ('head_it', 'admin') THEN 'head_it'
    WHEN LOWER(btrim(COALESCE(role::TEXT, ''))) = 'designer' THEN 'designer'
    WHEN LOWER(btrim(COALESCE(role::TEXT, ''))) = 'it_dev' THEN 'it_dev'
    WHEN LOWER(btrim(COALESCE(role::TEXT, ''))) = 'it_support' THEN 'it_support'
    ELSE 'user'
END;

-- 4. Alter column public.profiles.role from TEXT to public.user_role ENUM
ALTER TABLE public.profiles ALTER COLUMN role DROP DEFAULT;

ALTER TABLE public.profiles
    ALTER COLUMN role TYPE public.user_role
    USING (role::TEXT::public.user_role);

ALTER TABLE public.profiles
    ALTER COLUMN role SET DEFAULT 'user'::public.user_role;

ALTER TABLE public.profiles
    ALTER COLUMN role SET NOT NULL;

-- 5. Keep helper function get_current_user_role() returning TEXT cleanly
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS TEXT AS $$
DECLARE
    v_role TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN 'anon';
    END IF;

    SELECT role::TEXT INTO v_role
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1;

    RETURN COALESCE(v_role, 'user');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 6. Recreate all saved RLS policies (cast enum role::text where compared with text)
DO $$
DECLARE
    rec RECORD;
    v_roles TEXT;
    v_qual TEXT;
    v_check TEXT;
    v_sql TEXT;
BEGIN
    FOR rec IN SELECT * FROM _saved_role_policies LOOP
        SELECT string_agg(
            CASE WHEN r = 'public' THEN 'PUBLIC' ELSE quote_ident(r) END,
            ', '
        )
        INTO v_roles
        FROM unnest(rec.roles) AS r;

        v_sql := format(
            'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s',
            rec.policyname,
            rec.schemaname,
            rec.tablename,
            rec.permissive,
            rec.cmd,
            COALESCE(v_roles, 'PUBLIC')
        );

        IF rec.qual IS NOT NULL THEN
            v_qual := regexp_replace(rec.qual, '(\m(?!auth\.)[a-zA-Z_][a-zA-Z0-9_]*\.role)\M(?!\s*\()', '\1::text', 'g');
            v_qual := replace(v_qual, '::text::text', '::text');
            v_sql := v_sql || format(' USING (%s)', v_qual);
        END IF;

        IF rec.with_check IS NOT NULL THEN
            v_check := regexp_replace(rec.with_check, '(\m(?!auth\.)[a-zA-Z_][a-zA-Z0-9_]*\.role)\M(?!\s*\()', '\1::text', 'g');
            v_check := replace(v_check, '::text::text', '::text');
            v_sql := v_sql || format(' WITH CHECK (%s)', v_check);
        END IF;

        EXECUTE v_sql;
    END LOOP;
END $$;

COMMIT;
