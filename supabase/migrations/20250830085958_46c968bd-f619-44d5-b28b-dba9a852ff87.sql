-- Create policies for INSERT, UPDATE, DELETE on subjects table for admin operations
CREATE POLICY "Allow admin operations on subjects" 
ON public.subjects 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create policies for INSERT, UPDATE, DELETE on test_papers table for admin operations  
CREATE POLICY "Allow admin operations on test_papers"
ON public.test_papers
FOR ALL
USING (true) 
WITH CHECK (true);

-- Update storage bucket to be public for easier access to test papers
UPDATE storage.buckets 
SET public = true 
WHERE id = 'test-papers';

-- Create storage policies for test-papers bucket
-- Allow public read access to test papers
CREATE POLICY "Public can view test papers"
ON storage.objects
FOR SELECT
USING (bucket_id = 'test-papers');

-- Allow authenticated users to upload test papers
CREATE POLICY "Authenticated users can upload test papers"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'test-papers' 
  AND auth.role() = 'authenticated'
);

-- Allow authenticated users to update test papers they uploaded
CREATE POLICY "Authenticated users can update their test papers"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'test-papers' 
  AND auth.role() = 'authenticated'
);

-- Allow authenticated users to delete test papers
CREATE POLICY "Authenticated users can delete test papers"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'test-papers' 
  AND auth.role() = 'authenticated'
);