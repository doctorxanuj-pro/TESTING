-- URL Shortener Database Setup
-- Run this in your Supabase SQL editor

-- Create short_urls table
CREATE TABLE IF NOT EXISTS short_urls (
  id SERIAL PRIMARY KEY,
  original_url TEXT NOT NULL,
  short_code VARCHAR(8) UNIQUE NOT NULL,
  short_url TEXT NOT NULL,
  click_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_short_urls_short_code ON short_urls(short_code);
CREATE INDEX IF NOT EXISTS idx_short_urls_original_url ON short_urls(original_url);
CREATE INDEX IF NOT EXISTS idx_short_urls_expires_at ON short_urls(expires_at);

-- Create function to clean up expired URLs
CREATE OR REPLACE FUNCTION cleanup_expired_short_urls()
RETURNS void AS $$
BEGIN
  DELETE FROM short_urls 
  WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security (RLS)
ALTER TABLE short_urls ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access (needed for URL resolution)
CREATE POLICY "Public can read short URLs" ON short_urls
  FOR SELECT USING (true);

-- Create policy for service role full access
CREATE POLICY "Service role can manage short URLs" ON short_urls
  FOR ALL USING (auth.role() = 'service_role');

-- Create policy for authenticated users to create short URLs
CREATE POLICY "Authenticated users can create short URLs" ON short_urls
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create policy for authenticated users to update click counts
CREATE POLICY "Authenticated users can update click counts" ON short_urls
  FOR UPDATE USING (auth.role() = 'authenticated');