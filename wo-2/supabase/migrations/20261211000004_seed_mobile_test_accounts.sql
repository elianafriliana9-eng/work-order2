-- ==============================================================================
-- SEEDER: 20261211000004_seed_mobile_test_accounts.sql
-- DESCRIPTION: Seed 2 test accounts (email + password) for iOS Simulator / Mobile QA:
--   1. user.demo@digicare.local       / Password123!  (role: user)
--   2. manajemen.demo@digicare.local  / Password123!  (role: management)
-- Safe to re-run (idempotent).
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
  
DO $$
DECLARE
    v_user_id UUID;
    v_mgmt_id UUID;
BEGIN
    -- 1. Seed Regular User (role: user -> Design & Manajemen Aset)
    SELECT id INTO v_user_id FROM auth.users WHERE email = 'user.demo@digicare.local';

    IF v_user_id IS NULL THEN
        v_user_id := gen_random_uuid();
        INSERT INTO auth.users (
            instance_id, id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
            confirmation_token, recovery_token, email_change_token_new, email_change,
            created_at, updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            v_user_id,
            'authenticated',
            'authenticated',
            'user.demo@digicare.local',
            crypt('Password123!', gen_salt('bf')),
            now(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            '{"full_name":"Demo Karyawan (User)"}'::jsonb,
            '', '', '', '',
            now(), now()
        );

        INSERT INTO auth.identities (
            id, user_id, identity_data, provider, provider_id,
            last_sign_in_at, created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            v_user_id,
            jsonb_build_object('sub', v_user_id::text, 'email', 'user.demo@digicare.local'),
            'email',
            v_user_id::text,
            now(), now(), now()
        );
    ELSE
        UPDATE auth.users
        SET encrypted_password = crypt('Password123!', gen_salt('bf')),
            email_confirmed_at = COALESCE(email_confirmed_at, now()),
            updated_at = now()
        WHERE id = v_user_id;
    END IF;

    INSERT INTO public.profiles (id, full_name, role)
    VALUES (v_user_id, 'Demo Karyawan (User)', 'user'::public.user_role)
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role = EXCLUDED.role;

    -- 2. Seed Management User (role: management -> Design, Aset & Software Development)
    SELECT id INTO v_mgmt_id FROM auth.users WHERE email = 'manajemen.demo@digicare.local';

    IF v_mgmt_id IS NULL THEN
        v_mgmt_id := gen_random_uuid();
        INSERT INTO auth.users (
            instance_id, id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
            confirmation_token, recovery_token, email_change_token_new, email_change,
            created_at, updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            v_mgmt_id,
            'authenticated',
            'authenticated',
            'manajemen.demo@digicare.local',
            crypt('Password123!', gen_salt('bf')),
            now(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            '{"full_name":"Demo Divisi / Manajemen"}'::jsonb,
            '', '', '', '',
            now(), now()
        );

        INSERT INTO auth.identities (
            id, user_id, identity_data, provider, provider_id,
            last_sign_in_at, created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            v_mgmt_id,
            jsonb_build_object('sub', v_mgmt_id::text, 'email', 'manajemen.demo@digicare.local'),
            'email',
            v_mgmt_id::text,
            now(), now(), now()
        );
    ELSE
        UPDATE auth.users
        SET encrypted_password = crypt('Password123!', gen_salt('bf')),
            email_confirmed_at = COALESCE(email_confirmed_at, now()),
            updated_at = now()
        WHERE id = v_mgmt_id;
    END IF;

    INSERT INTO public.profiles (id, full_name, role)
    VALUES (v_mgmt_id, 'Demo Divisi / Manajemen', 'management'::public.user_role)
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role = EXCLUDED.role;
END $$;
