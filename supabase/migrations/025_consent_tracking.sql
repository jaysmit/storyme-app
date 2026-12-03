-- Add consent tracking columns to characters table
-- Required for legal compliance - parental/guardian consent for minors

ALTER TABLE characters
ADD COLUMN IF NOT EXISTS consent_given boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS consent_timestamp timestamptz,
ADD COLUMN IF NOT EXISTS consent_type text CHECK (consent_type IN ('self', 'parent', 'guardian', 'authorized'));

-- Add index for compliance auditing
CREATE INDEX IF NOT EXISTS idx_characters_consent ON characters(consent_given, consent_timestamp);

COMMENT ON COLUMN characters.consent_given IS 'User confirmed they have rights to upload this photo';
COMMENT ON COLUMN characters.consent_timestamp IS 'When consent was given';
COMMENT ON COLUMN characters.consent_type IS 'Type of consent: self (own photo), parent (parent of minor), guardian (legal guardian), authorized (other authorized person)';
