-- Database setup for TESTER Telegram Bot
-- Run this in your Supabase SQL editor

-- Create login_tokens table
CREATE TABLE IF NOT EXISTS login_tokens (
  id SERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expiry TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_login_tokens_token ON login_tokens(token);
CREATE INDEX IF NOT EXISTS idx_login_tokens_user_id ON login_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_login_tokens_expiry ON login_tokens(expiry);
CREATE INDEX IF NOT EXISTS idx_login_tokens_used ON login_tokens(used);

-- Create function to clean up expired tokens (optional)
CREATE OR REPLACE FUNCTION cleanup_expired_tokens()
RETURNS void AS $$
BEGIN
  DELETE FROM login_tokens 
  WHERE expiry < NOW() AND used = TRUE;
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to clean up expired tokens (optional)
-- This requires pg_cron extension to be enabled in Supabase
-- SELECT cron.schedule('cleanup-expired-tokens', '0 * * * *', 'SELECT cleanup_expired_tokens();');

-- Grant necessary permissions (adjust as needed for your setup)
-- GRANT SELECT, INSERT, UPDATE ON login_tokens TO authenticated;
-- GRANT USAGE ON SEQUENCE login_tokens_id_seq TO authenticated;

-- Enable Row Level Security (RLS) if needed
-- ALTER TABLE login_tokens ENABLE ROW LEVEL SECURITY;

-- Create policy for RLS (adjust as needed)
-- CREATE POLICY "Allow service role full access" ON login_tokens
--   FOR ALL USING (auth.role() = 'service_role');

-- Create policy for authenticated users to read their own tokens
-- CREATE POLICY "Users can read their own tokens" ON login_tokens
--   FOR SELECT USING (auth.uid()::text = user_id::text);