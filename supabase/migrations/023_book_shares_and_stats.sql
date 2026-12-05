-- Book shares table for permanent family sharing
CREATE TABLE IF NOT EXISTS book_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  shared_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_email TEXT NOT NULL,
  shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  access_level TEXT NOT NULL DEFAULT 'view' CHECK (access_level IN ('view', 'edit')),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ, -- NULL = never expires (permanent)

  UNIQUE(book_id, shared_with_email)
);

-- Index for looking up shares by email (for when user signs up)
CREATE INDEX idx_book_shares_email ON book_shares(shared_with_email);
CREATE INDEX idx_book_shares_user ON book_shares(shared_with_user_id);
CREATE INDEX idx_book_shares_book ON book_shares(book_id);

-- RLS policies for book_shares
ALTER TABLE book_shares ENABLE ROW LEVEL SECURITY;

-- Users can view shares for their own books
CREATE POLICY "Users can view shares for their books"
  ON book_shares FOR SELECT
  USING (
    shared_by = auth.uid() OR
    shared_with_user_id = auth.uid() OR
    shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- Users can create shares for their own books
CREATE POLICY "Users can create shares for their books"
  ON book_shares FOR INSERT
  WITH CHECK (
    shared_by = auth.uid() AND
    EXISTS (SELECT 1 FROM books WHERE id = book_id AND user_id = auth.uid())
  );

-- Users can delete shares they created
CREATE POLICY "Users can delete their own shares"
  ON book_shares FOR DELETE
  USING (shared_by = auth.uid());

-- Site statistics table for tracking live users, etc.
CREATE TABLE IF NOT EXISTS site_stats (
  id TEXT PRIMARY KEY DEFAULT 'global',
  total_users INTEGER DEFAULT 0,
  total_books INTEGER DEFAULT 0,
  total_characters INTEGER DEFAULT 0,
  total_tokens_purchased INTEGER DEFAULT 0,
  total_tokens_used INTEGER DEFAULT 0,
  deleted_accounts INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Initialize with current counts
INSERT INTO site_stats (id, total_users, total_books, total_characters, updated_at)
SELECT
  'global',
  (SELECT COUNT(*) FROM auth.users),
  (SELECT COUNT(*) FROM books),
  (SELECT COUNT(*) FROM characters),
  NOW()
ON CONFLICT (id) DO UPDATE SET
  total_users = (SELECT COUNT(*) FROM auth.users),
  total_books = (SELECT COUNT(*) FROM books),
  total_characters = (SELECT COUNT(*) FROM characters),
  updated_at = NOW();

-- Active sessions table for live user tracking
CREATE TABLE IF NOT EXISTS active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  page_path TEXT,
  is_anonymous BOOLEAN DEFAULT false,

  UNIQUE(session_id)
);

CREATE INDEX idx_active_sessions_last_seen ON active_sessions(last_seen);

-- Function to clean up old sessions (older than 5 minutes)
CREATE OR REPLACE FUNCTION cleanup_inactive_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM active_sessions WHERE last_seen < NOW() - INTERVAL '5 minutes';
END;
$$ LANGUAGE plpgsql;

-- RLS for active_sessions - allow anonymous inserts/updates
ALTER TABLE active_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can track sessions"
  ON active_sessions FOR ALL
  USING (true)
  WITH CHECK (true);

-- Add deleted_at column to profiles for soft delete tracking
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
