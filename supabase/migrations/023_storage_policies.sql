-- Storage bucket policies for characters, books, and previews
-- Note: Buckets must be created in Supabase Dashboard first

-- Characters bucket - user photos and caricatures
-- Users can only access their own files (folder structure: user_id/filename)
CREATE POLICY "Users can upload to own characters folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'characters' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can read own characters"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'characters' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete own characters"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'characters' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Books bucket - generated book pages
CREATE POLICY "Users can upload to own books folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'books' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can read own books"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'books' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete own books"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'books' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Previews bucket - watermarked preview images (can be more permissive)
CREATE POLICY "Users can upload to own previews folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'previews' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Anyone can read previews"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'previews');

CREATE POLICY "Users can delete own previews"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'previews' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Service role needs access for server-side generation
-- This is handled automatically by using service role key
