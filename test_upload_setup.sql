-- Test Upload System Database Setup
-- Run this in your Supabase SQL editor

-- Create storage bucket for test files
INSERT INTO storage.buckets (id, name, public) VALUES ('test-files', 'test-files', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policy for test files
CREATE POLICY "Authenticated users can upload test files" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'test-files' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "Public can view test files" ON storage.objects
  FOR SELECT USING (bucket_id = 'test-files');

CREATE POLICY "Service role can manage test files" ON storage.objects
  FOR ALL USING (
    bucket_id = 'test-files' AND
    auth.role() = 'service_role'
  );

-- Create function to clean up old test files
CREATE OR REPLACE FUNCTION cleanup_old_test_files()
RETURNS void AS $$
BEGIN
  -- Delete test files older than 1 year
  DELETE FROM storage.objects 
  WHERE bucket_id = 'test-files' 
  AND created_at < NOW() - INTERVAL '1 year';
END;
$$ LANGUAGE plpgsql;