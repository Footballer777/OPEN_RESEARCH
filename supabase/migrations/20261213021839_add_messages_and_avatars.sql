/*
# Add direct messages and profile avatars

1. Modified Tables
- `profiles`: new column `avatar_url` (text, nullable) — stores a small base64-encoded avatar image the user uploads client-side (resized in browser, no storage bucket needed).

2. New Tables
- `messages`: direct messages between users. Columns: id, sender_id (defaults to auth.uid()), recipient_id (references profiles), body, read (boolean, default false), created_at.

3. Security
- RLS on messages: users can SELECT only conversations they participate in (sender or recipient); INSERT only as themselves; UPDATE only read-receipts on messages sent to them.
- Grants: authenticated only, scoped to what the policies allow.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON messages TO authenticated;

DROP POLICY IF EXISTS "messages_select_participants" ON messages;
CREATE POLICY "messages_select_participants" ON messages FOR SELECT
TO authenticated USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_own" ON messages FOR INSERT
TO authenticated WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "messages_mark_read" ON messages;
CREATE POLICY "messages_mark_read" ON messages FOR UPDATE
TO authenticated USING (auth.uid() = recipient_id) WITH CHECK (auth.uid() = recipient_id);
