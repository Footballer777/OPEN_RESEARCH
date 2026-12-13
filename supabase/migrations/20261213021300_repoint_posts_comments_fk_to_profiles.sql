/*
# Repoint posts and comments foreign keys to profiles

1. Modified Tables
- `posts`: the user_id foreign key previously pointed at auth.users, so the Data API could not resolve the posts-to-profiles relationship the community feed embeds (PGRST200). The constraint is dropped and recreated with the same name but referencing profiles(id) (ON DELETE CASCADE). profiles.id mirrors auth.users.id and itself cascades from auth.users, so integrity is preserved.
- `comments`: same repoint of user_id to profiles(id), same constraint name.

2. Security
- No policy or grant changes; existing RLS policies on user_id continue to apply unchanged.
- Client queries using the hints `posts_user_id_fkey` and `comments_user_id_fkey` work without modification.
*/

ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_user_id_fkey;
ALTER TABLE posts ADD CONSTRAINT posts_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_user_id_fkey;
ALTER TABLE comments ADD CONSTRAINT comments_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

NOTIFY pgrst, 'reload schema';
