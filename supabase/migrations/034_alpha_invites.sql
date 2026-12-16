-- Alpha invite system for controlled access

-- Track invite code usage
CREATE TABLE IF NOT EXISTS alpha_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  max_uses INTEGER DEFAULT 100,
  uses INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NULL
);

-- Track which users used which invite code
CREATE TABLE IF NOT EXISTS alpha_invite_uses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_id UUID NOT NULL REFERENCES alpha_invites(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(invite_id, user_id)
);

-- Add alpha_invite_code to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS alpha_invite_code TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS alpha_verified BOOLEAN DEFAULT false;

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_alpha_invites_code ON alpha_invites(code);
CREATE INDEX IF NOT EXISTS idx_alpha_invite_uses_user ON alpha_invite_uses(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_alpha_verified ON profiles(alpha_verified);

-- RLS policies
ALTER TABLE alpha_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE alpha_invite_uses ENABLE ROW LEVEL SECURITY;

-- Only admins can manage invites
CREATE POLICY "Admins can manage alpha invites"
  ON alpha_invites FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Anyone can read active invite codes (to validate)
CREATE POLICY "Anyone can read active alpha invites"
  ON alpha_invites FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

-- Users can see their own invite usage
CREATE POLICY "Users can see their own invite usage"
  ON alpha_invite_uses FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Service role can insert invite usage (via API)
CREATE POLICY "Service can track invite usage"
  ON alpha_invite_uses FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Seed default alpha invite codes
INSERT INTO alpha_invites (code, max_uses, is_active) VALUES
  ('JAKESFRIEND', 50, true),
  ('ALPHATESTER', 50, true),
  ('FAMILYFABLE', 50, true),
  ('EARLYBIRD', 100, true)
ON CONFLICT (code) DO NOTHING;
