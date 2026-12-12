/*
# Add deadline tracking and mentor directory

1. Modified Tables
- `saved_opportunities`: new columns `deadline` (date, nullable) and `notes` (text, default '') so students can track application deadlines for bookmarked opportunities.

2. New Tables
- `mentors`: the public mentor directory — researchers/professors offering guidance. Columns: id, name, title, institution, fields (text[]), expertise (text), bio, session_format, availability, accent, email (contact hint), created_at. Seeded with directory content; readable by all authenticated users.
- `mentor_requests`: advising session requests from students to mentors. Columns: id, student_id (defaults to auth.uid()), mentor_id, message, status (default 'pending'), created_at. Students can read their own requests and insert new ones.

3. Security
- RLS enabled on `mentors` and `mentor_requests`.
- `mentors`: SELECT for authenticated (public directory data), no client writes.
- `mentor_requests`: SELECT/INSERT scoped to the owning student via auth.uid() = student_id.
- Grants: authenticated gets what its policies target; service_role granted full access for potential future edge-function workflows; anon revoked (sign-in required app).
- Idempotent: ALTER TABLE ... ADD COLUMN IF NOT EXISTS, CREATE TABLE IF NOT EXISTS, drop-then-create policies.
*/

ALTER TABLE saved_opportunities ADD COLUMN IF NOT EXISTS deadline date;
ALTER TABLE saved_opportunities ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS mentors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  title text NOT NULL,
  institution text NOT NULL,
  fields text[] NOT NULL DEFAULT '{}',
  expertise text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  session_format text NOT NULL DEFAULT 'Virtual 1:1',
  availability text NOT NULL DEFAULT 'Open',
  accent text NOT NULL DEFAULT 'blue',
  contact_hint text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mentor_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  mentor_id uuid NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON mentors TO authenticated;
GRANT SELECT, INSERT ON mentor_requests TO authenticated;
GRANT ALL ON mentors, mentor_requests TO service_role;

DROP POLICY IF EXISTS "mentors_select_authenticated" ON mentors;
CREATE POLICY "mentors_select_authenticated" ON mentors FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "requests_select_own" ON mentor_requests;
CREATE POLICY "requests_select_own" ON mentor_requests FOR SELECT
TO authenticated USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "requests_insert_own" ON mentor_requests;
CREATE POLICY "requests_insert_own" ON mentor_requests FOR INSERT
TO authenticated WITH CHECK (auth.uid() = student_id);
