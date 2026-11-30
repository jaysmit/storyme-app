-- Add purchased flag to books table
-- When false/null, users see watermarked low-res previews
-- When true, users see full quality images

ALTER TABLE books ADD COLUMN IF NOT EXISTS purchased BOOLEAN DEFAULT false;

-- Index for quick lookup
CREATE INDEX IF NOT EXISTS idx_books_purchased ON books(purchased) WHERE purchased = true;

-- Comment
COMMENT ON COLUMN books.purchased IS 'Whether the book has been purchased for full quality digital access';
