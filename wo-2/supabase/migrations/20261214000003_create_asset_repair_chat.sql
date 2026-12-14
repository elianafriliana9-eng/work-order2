-- ==============================================================================
-- MIGRATION: 20261214000003_create_asset_repair_chat.sql
-- DESCRIPTION:
--   By-ticket real-time in-app chat for Asset Management tickets:
--   - Supports both public.asset_repairs (ticket_source = 'asset_repair')
--     and public.work_orders with category = 'Asset' (ticket_source = 'work_order')
--   - Opens automatically as soon as ticket is created (status = 'Open', etc.)
--   - Automatically closes (read-only; INSERT blocked by RLS) when ticket is
--     Selesai / Dibatalkan (asset_repairs) or Completed / Rejected (work_orders)
--   - Accessible only to the ticket reporter and IT Support / Head IT
-- Safe to re-run (idempotent).
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.asset_repair_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repair_id UUID NOT NULL,
    ticket_source TEXT NOT NULL DEFAULT 'asset_repair'
        CHECK (ticket_source IN ('asset_repair', 'work_order')),
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL DEFAULT '',
    sender_role TEXT NOT NULL DEFAULT 'user',
    message TEXT NOT NULL CHECK (length(btrim(message)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- If table already existed from earlier run, ensure ticket_source column exists & drop single-table FK
ALTER TABLE public.asset_repair_chat_messages
    ADD COLUMN IF NOT EXISTS ticket_source TEXT NOT NULL DEFAULT 'asset_repair';
ALTER TABLE public.asset_repair_chat_messages
    DROP CONSTRAINT IF EXISTS asset_repair_chat_messages_repair_id_fkey;

CREATE INDEX IF NOT EXISTS idx_asset_repair_chat_repair_created
    ON public.asset_repair_chat_messages(repair_id, created_at ASC);

ALTER TABLE public.asset_repair_chat_messages ENABLE ROW LEVEL SECURITY;

-- Policy: Reporter & IT staff can read chat history (including archived/closed tickets)
DROP POLICY IF EXISTS "repair_chat_select_policy" ON public.asset_repair_chat_messages;
CREATE POLICY "repair_chat_select_policy"
    ON public.asset_repair_chat_messages
    FOR SELECT
    TO authenticated
    USING (
        (
            ticket_source = 'asset_repair'
            AND EXISTS (
                SELECT 1
                FROM public.asset_repairs r
                WHERE r.id = asset_repair_chat_messages.repair_id
                  AND (
                      r.reported_by_id = auth.uid()
                      OR lower(COALESCE(r.reported_by_email, '')) = lower(COALESCE(auth.jwt() ->> 'email', ''))
                      OR get_current_user_role() IN ('admin', 'head_it', 'it_support')
                  )
            )
        )
        OR (
            ticket_source = 'work_order'
            AND EXISTS (
                SELECT 1
                FROM public.work_orders w
                WHERE w.id = asset_repair_chat_messages.repair_id
                  AND w.category = 'Asset'
                  AND (
                      w.user_id = auth.uid()
                      OR get_current_user_role() IN ('admin', 'head_it', 'it_support')
                  )
            )
        )
    );

-- Policy: Reporter & IT staff can send messages ONLY while ticket is active (not closed)
DROP POLICY IF EXISTS "repair_chat_insert_policy" ON public.asset_repair_chat_messages;
CREATE POLICY "repair_chat_insert_policy"
    ON public.asset_repair_chat_messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = sender_id
        AND (
            (
                ticket_source = 'asset_repair'
                AND EXISTS (
                    SELECT 1
                    FROM public.asset_repairs r
                    WHERE r.id = asset_repair_chat_messages.repair_id
                      AND r.status NOT IN ('Selesai', 'Dibatalkan')
                      AND (
                          r.reported_by_id = auth.uid()
                          OR lower(COALESCE(r.reported_by_email, '')) = lower(COALESCE(auth.jwt() ->> 'email', ''))
                          OR get_current_user_role() IN ('admin', 'head_it', 'it_support')
                      )
                )
            )
            OR (
                ticket_source = 'work_order'
                AND EXISTS (
                    SELECT 1
                    FROM public.work_orders w
                    WHERE w.id = asset_repair_chat_messages.repair_id
                      AND w.category = 'Asset'
                      AND w.status NOT IN ('Completed', 'Rejected')
                      AND (
                          w.user_id = auth.uid()
                          OR get_current_user_role() IN ('admin', 'head_it', 'it_support')
                      )
                )
            )
        )
    );

-- Enable Supabase Realtime for live chat updates
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'asset_repair_chat_messages'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.asset_repair_chat_messages;
    END IF;
END $$;

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';

COMMIT;
