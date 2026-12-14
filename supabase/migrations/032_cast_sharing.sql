-- Cast sharing for viral growth
-- Track when characters in a book are shared with others (the "cast")
-- Each character gets a unique trackable share link that attributes signups

-- Cast shares table - tracks individual character share links
CREATE TABLE IF NOT EXISTS cast_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  character_name TEXT NOT NULL,
  character_index INTEGER NOT NULL, -- Position in characters_snapshot array
  share_code TEXT UNIQUE NOT NULL, -- Short trackable code (8 chars)
  discount_code TEXT, -- Optional discount code for this recipient (30% off)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  view_count INTEGER DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  converted_user_id UUID REFERENCES auth.users(id), -- If they signed up
  converted_at TIMESTAMPTZ
);

-- Create index for fast share code lookups
CREATE INDEX IF NOT EXISTS idx_cast_shares_code ON cast_shares(share_code);
CREATE INDEX IF NOT EXISTS idx_cast_shares_book ON cast_shares(book_id);

-- Function to generate unique share code
CREATE OR REPLACE FUNCTION generate_cast_share_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate 8 character alphanumeric code
    code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
    -- Check if exists
    SELECT EXISTS(SELECT 1 FROM cast_shares WHERE share_code = code) INTO code_exists;
    EXIT WHEN NOT code_exists;
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Share page analytics table
CREATE TABLE IF NOT EXISTS share_page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  source TEXT DEFAULT 'direct', -- 'direct', 'cast_share', 'social', 'referral'
  cast_share_id UUID REFERENCES cast_shares(id), -- If from cast share
  visitor_fingerprint TEXT, -- Anonymous tracking (hash of user agent + IP)
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  pages_viewed INTEGER DEFAULT 0, -- How many pages they viewed
  signed_up BOOLEAN DEFAULT FALSE, -- Did they convert?
  user_agent TEXT,
  referrer TEXT
);

CREATE INDEX IF NOT EXISTS idx_share_page_views_book ON share_page_views(book_id);
CREATE INDEX IF NOT EXISTS idx_share_page_views_cast ON share_page_views(cast_share_id);
CREATE INDEX IF NOT EXISTS idx_share_page_views_date ON share_page_views(viewed_at);

-- RLS policies for cast_shares
ALTER TABLE cast_shares ENABLE ROW LEVEL SECURITY;

-- Users can view cast shares for their own books
CREATE POLICY "Users can view their book cast shares"
  ON cast_shares FOR SELECT
  USING (
    book_id IN (
      SELECT id FROM books WHERE user_id = auth.uid()
    )
  );

-- Users can create cast shares for their own books
CREATE POLICY "Users can create cast shares for their books"
  ON cast_shares FOR INSERT
  WITH CHECK (
    book_id IN (
      SELECT id FROM books WHERE user_id = auth.uid()
    )
  );

-- Service role can do anything (for API endpoints)
CREATE POLICY "Service role full access to cast_shares"
  ON cast_shares FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS policies for share_page_views
ALTER TABLE share_page_views ENABLE ROW LEVEL SECURITY;

-- Users can view analytics for their own books
CREATE POLICY "Users can view their book analytics"
  ON share_page_views FOR SELECT
  USING (
    book_id IN (
      SELECT id FROM books WHERE user_id = auth.uid()
    )
  );

-- Service role can insert analytics (from API)
CREATE POLICY "Service role can insert analytics"
  ON share_page_views FOR INSERT
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Service role full access
CREATE POLICY "Service role full access to share_page_views"
  ON share_page_views FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Add flag to profiles for tracking if user has seen cast share modal
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cast_modal_shown_books UUID[] DEFAULT '{}';
