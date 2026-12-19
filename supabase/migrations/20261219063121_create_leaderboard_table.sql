/*
# Create leaderboard table for Reflex Arena

1. New Tables
- `leaderboard`: high scores from the browser reflex game.
  - `id` (uuid, primary key)
  - `name` (text, not null) — player display name
  - `score` (integer, not null)
  - `created_at` (timestamptz)
2. Security
- Enable RLS.
- Single-tenant no-auth app: SELECT + INSERT for anon + authenticated, intentionally public/shared.
- No UPDATE or DELETE: scores are immutable once submitted.
*/

CREATE TABLE IF NOT EXISTS leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  score integer NOT NULL CHECK (score >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leaderboard_score_idx ON leaderboard (score DESC);

ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON leaderboard TO anon, authenticated;

DROP POLICY IF EXISTS "leaderboard_select" ON leaderboard;
CREATE POLICY "leaderboard_select" ON leaderboard FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "leaderboard_insert" ON leaderboard;
CREATE POLICY "leaderboard_insert" ON leaderboard FOR INSERT
TO anon, authenticated WITH CHECK (true);