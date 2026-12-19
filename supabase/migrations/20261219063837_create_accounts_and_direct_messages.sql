/*
# Accounts, direct messages, and multi-game leaderboard

1. New Tables
- `profiles`: public player cards for the new username+password accounts.
  - `id` (uuid, primary key, matches auth.users id)
  - `username` (text, unique, not null) — the player's callsign
  - `created_at` (timestamptz)
- `direct_messages`: private 1:1 messages between signed-in players.
  - `id` (uuid, primary key)
  - `sender_id` (uuid, not null, references auth.users)
  - `recipient_id` (uuid, not null, references auth.users)
  - `body` (text, not null)
  - `created_at` (timestamptz)
2. Modified Tables
- `leaderboard`: added `game` (text, not null, default 'reflex') so both games
  (reflex arena, frost runner) share one leaderboard, filtered per game.
3. Security
- RLS enabled on `profiles` and `direct_messages`.
- `profiles`: any signed-in player can browse usernames (needed to find friends);
  each player can insert/update only their own profile row.
- `direct_messages`: players can read only messages they sent or received, and
  can only send messages as themselves. Fully private.
- Grants: SELECT/INSERT/UPDATE on profiles TO authenticated;
  SELECT/INSERT on direct_messages TO authenticated.
- Leaderboard gains no new grants (game column covered by existing table grant).
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL CHECK (username ~ '^[a-zA-Z0-9_]{3,16}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dm_recipient_idx ON direct_messages (recipient_id, created_at);
CREATE INDEX IF NOT EXISTS dm_sender_idx ON direct_messages (sender_id, created_at);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT ON direct_messages TO authenticated;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'leaderboard' AND column_name = 'game') THEN
    ALTER TABLE leaderboard ADD COLUMN game text NOT NULL DEFAULT 'reflex';
  END IF;
END $$;

DROP POLICY IF EXISTS "profiles_public_read" ON profiles;
CREATE POLICY "profiles_public_read" ON profiles FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "dm_read_participant" ON direct_messages;
CREATE POLICY "dm_read_participant" ON direct_messages FOR SELECT
TO authenticated USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

DROP POLICY IF EXISTS "dm_send_as_self" ON direct_messages;
CREATE POLICY "dm_send_as_self" ON direct_messages FOR INSERT
TO authenticated WITH CHECK (auth.uid() = sender_id AND recipient_id <> auth.uid());