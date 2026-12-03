-- Add purchase_count column to profiles for loyalty program
-- Users get 15% bonus tokens after 3 purchases

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS purchase_count integer DEFAULT 0;

-- Add index for potential queries
CREATE INDEX IF NOT EXISTS idx_profiles_purchase_count ON profiles(purchase_count);

COMMENT ON COLUMN profiles.purchase_count IS 'Number of token pack purchases for loyalty program';
