-- Add free edits feature to books
-- Each completed book gets 3 free image regenerations

-- Add free_edits_remaining column (default 3 for new books)
ALTER TABLE books ADD COLUMN IF NOT EXISTS free_edits_remaining INTEGER DEFAULT 3;

-- Set existing completed books to have 3 free edits
UPDATE books
SET free_edits_remaining = 3
WHERE status IN ('completed', 'purchased')
  AND free_edits_remaining IS NULL;

-- Add index for quick lookup of books with free edits
CREATE INDEX IF NOT EXISTS idx_books_free_edits ON books(user_id, free_edits_remaining)
WHERE free_edits_remaining > 0;

COMMENT ON COLUMN books.free_edits_remaining IS 'Number of free image regenerations remaining (default 3 per book)';
