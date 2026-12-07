-- Create update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Bug reports table for user-submitted issues
CREATE TABLE IF NOT EXISTS bug_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  book_id UUID REFERENCES books(id) ON DELETE SET NULL,
  report_type TEXT NOT NULL DEFAULT 'other', -- generation_failed, page_stuck, other
  context JSONB DEFAULT '{}', -- bookTitle, pageNumber, errorMessage, userAgent, url
  description TEXT,
  contact_email TEXT,
  status TEXT NOT NULL DEFAULT 'new', -- new, investigating, resolved, closed
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for admin queries
CREATE INDEX IF NOT EXISTS idx_bug_reports_status ON bug_reports(status);
CREATE INDEX IF NOT EXISTS idx_bug_reports_created ON bug_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bug_reports_user ON bug_reports(user_id);

-- RLS policies
ALTER TABLE bug_reports ENABLE ROW LEVEL SECURITY;

-- Users can insert reports (even when not logged in via service role)
CREATE POLICY "Anyone can submit bug reports"
  ON bug_reports FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Only admins can view all reports
CREATE POLICY "Admins can view all bug reports"
  ON bug_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Only admins can update reports
CREATE POLICY "Admins can update bug reports"
  ON bug_reports FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_bug_reports_updated_at
  BEFORE UPDATE ON bug_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
