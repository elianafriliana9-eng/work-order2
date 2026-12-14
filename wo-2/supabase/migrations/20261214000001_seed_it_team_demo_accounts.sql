-- ==============================================================================
-- SEEDER: 20261214000001_seed_it_team_demo_accounts.sql
-- DESCRIPTION: Seed 4 IT team demo accounts (email + password) for Web & Mobile QA:
--   1. designer.demo@digicare.local   / Password123!  (role: designer)
--   2. itsupport.demo@digicare.local  / Password123!  (role: it_support)
--   3. itdev.demo@digicare.local      / Password123!  (role: it_dev)
--   4. headit.demo@digicare.local     / Password123!  (role: head_it)
-- Safe to re-run (idempotent).
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    v_account RECORD;
    v_user_id UUID;
BEGIN
    FOR v_account IN
        SELECT *
        FROM (
            VALUES
                ('designer.demo@digicare.local',  'Demo Designer',       'designer'),
                ('itsupport.demo@digicare.local', 'Demo IT Support',     'it_support'),
                ('itdev.demo@digicare.local',     'Demo IT Development', 'it_dev'),
                ('headit.demo@digicare.local',    'Demo Head of IT',     'head_it')
        ) AS t(email, full_name, role_name)
    LOOP
        SELECT id INTO v_user_id
        FROM auth.users
        WHERE email = v_account.email;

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
                v_account.email,
                crypt('Password123!', gen_salt('bf')),
                now(),
                '{"provider":"email","providers":["email"]}'::jsonb,
                jsonb_build_object('full_name', v_account.full_name),
                '', '', '', '',
                now(), now()
            );

            INSERT INTO auth.identities (
                id, user_id, identity_data, provider, provider_id,
                last_sign_in_at, created_at, updated_at
            ) VALUES (
                gen_random_uuid(),
                v_user_id,
                jsonb_build_object('sub', v_user_id::text, 'email', v_account.email),
                'email',
                v_user_id::text,
                now(), now(), now()
            );
        ELSE
            UPDATE auth.users
            SET encrypted_password = crypt('Password123!', gen_salt('bf')),
                email_confirmed_at = COALESCE(email_confirmed_at, now()),
                raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb)
                    || jsonb_build_object('full_name', v_account.full_name),
                updated_at = now()
            WHERE id = v_user_id;
        END IF;

        INSERT INTO public.profiles (id, full_name, role)
        VALUES (v_user_id, v_account.full_name, v_account.role_name::public.user_role)
        ON CONFLICT (id) DO UPDATE
        SET full_name = EXCLUDED.full_name,
            role = EXCLUDED.role;
    END LOOP;
END $$;
