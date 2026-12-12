/*
# Create OPEN research app tables

1. New Tables
- `profiles`: public community profile per user (username, display name, bio, research level, avatar color).
- `posts`: community feed posts (question, feedback wanted, showcase, resource).
- `comments`: replies to community posts.
- `post_votes`: one upvote per user per post (primary key on post+user prevents duplicates).
- `tasks`: private planner tasks per user.
- `saved_opportunities`: private list of opportunities a user bookmarked.

2. Security
- RLS enabled on every table.
- Community tables (profiles, posts, comments, post_votes): readable by all authenticated users; writes scoped to the owner via auth.uid().
- Private tables (tasks, saved_opportunities): full owner-scoped CRUD.
- Grants limited to authenticated role.
- posts and comments keep a denormalized author handle snapshot-free design; display names come from profiles joined client-side.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT 'high school',
  accent text NOT NULL DEFAULT 'blue',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  tag text NOT NULL DEFAULT 'Question',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS post_votes (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_date date,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, slug)
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_opportunities ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON profiles, posts, comments, post_votes TO authenticated;
GRANT INSERT, UPDATE, DELETE ON profiles, posts, comments, post_votes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks, saved_opportunities TO authenticated;

-- profiles: everyone signed in can read (community identity); you only edit your own
DROP POLICY IF EXISTS "profiles_select_authenticated" ON profiles;
CREATE POLICY "profiles_select_authenticated" ON profiles FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- posts: shared feed, owner-scoped writes
DROP POLICY IF EXISTS "posts_select_authenticated" ON posts;
CREATE POLICY "posts_select_authenticated" ON posts FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "posts_insert_own" ON posts;
CREATE POLICY "posts_insert_own" ON posts FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "posts_update_own" ON posts;
CREATE POLICY "posts_update_own" ON posts FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "posts_delete_own" ON posts;
CREATE POLICY "posts_delete_own" ON posts FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- comments: shared feed, owner-scoped writes
DROP POLICY IF EXISTS "comments_select_authenticated" ON comments;
CREATE POLICY "comments_select_authenticated" ON comments FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "comments_insert_own" ON comments;
CREATE POLICY "comments_insert_own" ON comments FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "comments_delete_own" ON comments;
CREATE POLICY "comments_delete_own" ON comments FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- votes: shared tallies, owner-scoped
DROP POLICY IF EXISTS "votes_select_authenticated" ON post_votes;
CREATE POLICY "votes_select_authenticated" ON post_votes FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "votes_insert_own" ON post_votes;
CREATE POLICY "votes_insert_own" ON post_votes FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "votes_delete_own" ON post_votes;
CREATE POLICY "votes_delete_own" ON post_votes FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- tasks: strictly private
DROP POLICY IF EXISTS "tasks_select_own" ON tasks;
CREATE POLICY "tasks_select_own" ON tasks FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "tasks_insert_own" ON tasks;
CREATE POLICY "tasks_insert_own" ON tasks FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "tasks_update_own" ON tasks;
CREATE POLICY "tasks_update_own" ON tasks FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "tasks_delete_own" ON tasks;
CREATE POLICY "tasks_delete_own" ON tasks FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- saved opportunities: strictly private
DROP POLICY IF EXISTS "saved_opp_select_own" ON saved_opportunities;
CREATE POLICY "saved_opp_select_own" ON saved_opportunities FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_opp_insert_own" ON saved_opportunities;
CREATE POLICY "saved_opp_insert_own" ON saved_opportunities FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_opp_delete_own" ON saved_opportunities;
CREATE POLICY "saved_opp_delete_own" ON saved_opportunities FOR DELETE
TO authenticated USING (auth.uid() = user_id);
