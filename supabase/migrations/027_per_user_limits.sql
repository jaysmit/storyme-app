-- Per-user spending limits to prevent abuse
-- Adds daily token usage tracking and limits

-- Add per-user limit columns
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS daily_token_limit INTEGER DEFAULT 50;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tokens_used_today INTEGER DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_usage_reset DATE DEFAULT CURRENT_DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_reason TEXT;

-- Index for checking suspended users
CREATE INDEX IF NOT EXISTS idx_profiles_suspended ON profiles(is_suspended) WHERE is_suspended = true;

-- Function to check and reset daily usage
CREATE OR REPLACE FUNCTION check_user_can_generate(user_id UUID, tokens_needed INTEGER DEFAULT 1)
RETURNS TABLE(
  allowed BOOLEAN,
  reason TEXT,
  tokens_available INTEGER,
  daily_limit INTEGER
) AS $$
DECLARE
  user_record RECORD;
BEGIN
  -- Get user profile with lock
  SELECT
    tokens,
    daily_token_limit,
    tokens_used_today,
    last_usage_reset,
    is_suspended,
    suspended_reason
  INTO user_record
  FROM profiles
  WHERE id = user_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'User not found'::TEXT, 0, 0;
    RETURN;
  END IF;

  -- Check if suspended
  IF user_record.is_suspended THEN
    RETURN QUERY SELECT false, COALESCE(user_record.suspended_reason, 'Account suspended')::TEXT, 0, 0;
    RETURN;
  END IF;

  -- Reset daily usage if new day
  IF user_record.last_usage_reset < CURRENT_DATE THEN
    UPDATE profiles
    SET tokens_used_today = 0, last_usage_reset = CURRENT_DATE
    WHERE id = user_id;
    user_record.tokens_used_today := 0;
  END IF;

  -- Check if has enough tokens
  IF user_record.tokens < tokens_needed THEN
    RETURN QUERY SELECT false, 'Insufficient tokens'::TEXT, user_record.tokens, user_record.daily_token_limit;
    RETURN;
  END IF;

  -- Check daily limit
  IF user_record.tokens_used_today + tokens_needed > user_record.daily_token_limit THEN
    RETURN QUERY SELECT false, 'Daily generation limit reached. Try again tomorrow.'::TEXT,
      user_record.tokens, user_record.daily_token_limit;
    RETURN;
  END IF;

  RETURN QUERY SELECT true, 'OK'::TEXT, user_record.tokens, user_record.daily_token_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to record token usage
CREATE OR REPLACE FUNCTION record_token_usage(user_id UUID, tokens_used INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET
    tokens = tokens - tokens_used,
    tokens_used_today = CASE
      WHEN last_usage_reset < CURRENT_DATE THEN tokens_used
      ELSE tokens_used_today + tokens_used
    END,
    last_usage_reset = CURRENT_DATE
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;
