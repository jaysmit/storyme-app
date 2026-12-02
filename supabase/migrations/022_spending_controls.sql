-- Spending controls for cost management
-- L3: Kill switch, daily cap, and spend alerts

-- App settings table for key-value configuration
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id)
);

-- Initial spending control settings
INSERT INTO app_settings (key, value) VALUES
  ('spending_controls', '{
    "generation_paused": false,
    "daily_cap_usd": 50.0,
    "alert_threshold_percent": 80,
    "last_alert_date": null,
    "paused_at": null,
    "paused_by": null
  }'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- RLS - only admins can modify
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read (for checking kill switch)
CREATE POLICY "Authenticated users can read app_settings"
  ON app_settings FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only admins can update (checked in API layer)
CREATE POLICY "Service role can update app_settings"
  ON app_settings FOR UPDATE
  USING (true);

CREATE POLICY "Service role can insert app_settings"
  ON app_settings FOR INSERT
  WITH CHECK (true);

-- Daily spend tracking view
CREATE OR REPLACE VIEW daily_spend AS
SELECT
  DATE(created_at) as spend_date,
  SUM(COALESCE(estimated_cost_usd, 0)) as total_cost_usd,
  COUNT(*) as request_count,
  COUNT(*) FILTER (WHERE status = 'completed') as completed_count,
  COUNT(*) FILTER (WHERE status = 'failed') as failed_count
FROM generation_logs
GROUP BY DATE(created_at)
ORDER BY spend_date DESC;

-- Function to get today's spend
CREATE OR REPLACE FUNCTION get_today_spend()
RETURNS NUMERIC AS $$
  SELECT COALESCE(SUM(estimated_cost_usd), 0)
  FROM generation_logs
  WHERE DATE(created_at) = CURRENT_DATE
    AND status = 'completed';
$$ LANGUAGE SQL STABLE;

-- Function to check if generation should be allowed
CREATE OR REPLACE FUNCTION can_generate()
RETURNS TABLE(
  allowed BOOLEAN,
  reason TEXT,
  today_spend NUMERIC,
  daily_cap NUMERIC
) AS $$
DECLARE
  controls JSONB;
  today_total NUMERIC;
  cap NUMERIC;
BEGIN
  -- Get spending controls
  SELECT value INTO controls
  FROM app_settings
  WHERE key = 'spending_controls';

  -- Check if paused
  IF controls->>'generation_paused' = 'true' THEN
    RETURN QUERY SELECT false, 'Generation is paused by admin', 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;

  -- Get today's spend
  SELECT COALESCE(SUM(estimated_cost_usd), 0) INTO today_total
  FROM generation_logs
  WHERE DATE(created_at) = CURRENT_DATE
    AND status = 'completed';

  -- Get daily cap
  cap := (controls->>'daily_cap_usd')::NUMERIC;

  -- Check if over cap
  IF today_total >= cap THEN
    RETURN QUERY SELECT false, 'Daily spending cap reached', today_total, cap;
    RETURN;
  END IF;

  RETURN QUERY SELECT true, 'OK', today_total, cap;
END;
$$ LANGUAGE plpgsql STABLE;
