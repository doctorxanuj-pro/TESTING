-- COMPREHENSIVE DATABASE SETUP FOR ADMIN PANEL
-- Run this in your Supabase SQL Editor to create all required tables

-- 1. ENSURE BASIC TABLES EXIST

-- Create subjects table if missing
CREATE TABLE IF NOT EXISTS subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  icon VARCHAR(10) DEFAULT '📚',
  test_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create test_papers table if missing
CREATE TABLE IF NOT EXISTS test_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  type VARCHAR(50) DEFAULT 'practice',
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  has_view BOOLEAN DEFAULT TRUE,
  has_download BOOLEAN DEFAULT TRUE, 
  has_attempt BOOLEAN DEFAULT TRUE,
  pdf_url TEXT,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add constraint for type validation if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'test_papers_type_check'
  ) THEN
    ALTER TABLE test_papers ADD CONSTRAINT test_papers_type_check 
    CHECK (type IN ('practice', 'mock', 'previous'));
  END IF;
EXCEPTION
  WHEN duplicate_object THEN
    NULL; -- Constraint already exists
END $$;

-- 2. USER SYSTEM TABLES (for analytics)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id BIGINT UNIQUE,
  name VARCHAR(255) NOT NULL,
  class VARCHAR(100),
  exam VARCHAR(100),
  photo_url TEXT,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  name_changed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  test_paper_id UUID REFERENCES test_papers(id) ON DELETE CASCADE,
  score INTEGER DEFAULT 0,
  total_questions INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  wrong_answers INTEGER DEFAULT 0,
  time_taken INTEGER DEFAULT 0,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, test_paper_id)
);

-- 3. URL SHORTENER SYSTEM
CREATE TABLE IF NOT EXISTS url_shortener_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS short_urls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_url TEXT NOT NULL,
  short_code VARCHAR(20) UNIQUE NOT NULL,
  short_url TEXT NOT NULL,
  click_count INTEGER DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. TEST UPLOAD SYSTEM
CREATE TABLE IF NOT EXISTS test_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  total_questions INTEGER DEFAULT 0,
  total_time INTEGER DEFAULT 0,
  negative_marking DECIMAL(3,2) DEFAULT 0.25,
  total_marks INTEGER DEFAULT 0,
  syllabus TEXT,
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. CREATE STORAGE BUCKETS FOR FILE UPLOADS
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('test-files', 'test-files', true),
  ('user-photos', 'user-photos', true)
ON CONFLICT (id) DO NOTHING;

-- 6. INSERT DEFAULT URL SHORTENER SETTINGS
INSERT INTO url_shortener_settings (setting_key, setting_value) VALUES
  ('download_shortener_enabled', 'false'),
  ('test_shortener_enabled', 'false'),
  ('shortener_provider', 'internal'),
  ('api_key', ''),
  ('api_url', ''),
  ('custom_domain', ''),
  ('bypass_telegram_ids', '[]')
ON CONFLICT (setting_key) DO NOTHING;

-- Update the settings table to handle string values
ALTER TABLE url_shortener_settings ALTER COLUMN setting_value TYPE TEXT;

-- 7. INSERT SAMPLE DATA FOR TESTING
INSERT INTO subjects (name, icon, test_count) VALUES
  ('Mathematics', '🔢', 0),
  ('Physics', '⚛️', 0), 
  ('Chemistry', '🧪', 0),
  ('Biology', '🧬', 0),
  ('English', '📖', 0),
  ('Computer Science', '💻', 0)
ON CONFLICT DO NOTHING;

-- 8. INSERT SAMPLE USERS FOR TESTING
INSERT INTO users (name, class, exam, xp, level) VALUES
  ('Demo Student 1', '12th', 'JEE', 1250, 5),
  ('Demo Student 2', '11th', 'NEET', 850, 3),
  ('Demo Student 3', '10th', 'CBSE', 500, 2)
ON CONFLICT DO NOTHING;

-- 9. CREATE THE INSERT FUNCTION FOR TEST PAPERS
CREATE OR REPLACE FUNCTION insert_test_paper(
  p_title TEXT,
  p_type TEXT,
  p_subject_id UUID,
  p_has_view BOOLEAN DEFAULT true,
  p_has_download BOOLEAN DEFAULT true,
  p_has_attempt BOOLEAN DEFAULT true,
  p_pdf_url TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_id UUID;
  result JSON;
BEGIN
  -- Validate type before insert
  IF p_type NOT IN ('practice', 'mock', 'previous') THEN
    p_type := 'practice';
  END IF;
  
  -- Insert the test paper
  INSERT INTO test_papers (
    title, 
    type, 
    subject_id, 
    has_view, 
    has_download, 
    has_attempt, 
    pdf_url
  ) VALUES (
    p_title, 
    p_type, 
    p_subject_id, 
    p_has_view, 
    p_has_download, 
    p_has_attempt, 
    p_pdf_url
  ) RETURNING id INTO new_id;
  
  -- Update subject test count
  UPDATE subjects 
  SET test_count = test_count + 1,
      updated_at = NOW()
  WHERE id = p_subject_id;
  
  -- Return success result
  result := json_build_object(
    'success', true,
    'id', new_id,
    'message', 'Test paper inserted successfully'
  );
  
  RETURN result;
  
EXCEPTION
  WHEN OTHERS THEN
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to insert test paper'
    );
    
    RETURN result;
END;
$$;

-- 10. ENABLE ROW LEVEL SECURITY
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE url_shortener_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE short_urls ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_uploads ENABLE ROW LEVEL SECURITY;

-- 11. CREATE BASIC POLICIES (Allow public read access for now)
-- Subjects policies
DROP POLICY IF EXISTS "Allow public read access to subjects" ON subjects;
CREATE POLICY "Allow public read access to subjects" ON subjects FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage subjects" ON subjects;
CREATE POLICY "Allow authenticated users to manage subjects" ON subjects FOR ALL USING (auth.role() = 'authenticated');

-- Test papers policies
DROP POLICY IF EXISTS "Allow public read access to test_papers" ON test_papers;
CREATE POLICY "Allow public read access to test_papers" ON test_papers FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage test_papers" ON test_papers;
CREATE POLICY "Allow authenticated users to manage test_papers" ON test_papers FOR ALL USING (auth.role() = 'authenticated');

-- Users policies
DROP POLICY IF EXISTS "Allow public read access to users" ON users;
CREATE POLICY "Allow public read access to users" ON users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage users" ON users;
CREATE POLICY "Allow authenticated users to manage users" ON users FOR ALL USING (auth.role() = 'authenticated');

-- User progress policies
DROP POLICY IF EXISTS "Allow public read access to user_progress" ON user_progress;
CREATE POLICY "Allow public read access to user_progress" ON user_progress FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage user_progress" ON user_progress;
CREATE POLICY "Allow authenticated users to manage user_progress" ON user_progress FOR ALL USING (auth.role() = 'authenticated');

-- URL shortener policies
DROP POLICY IF EXISTS "Allow public read access to url_shortener_settings" ON url_shortener_settings;
CREATE POLICY "Allow public read access to url_shortener_settings" ON url_shortener_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage url_shortener_settings" ON url_shortener_settings;
CREATE POLICY "Allow authenticated users to manage url_shortener_settings" ON url_shortener_settings FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Allow public read access to short_urls" ON short_urls;
CREATE POLICY "Allow public read access to short_urls" ON short_urls FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage short_urls" ON short_urls;
CREATE POLICY "Allow authenticated users to manage short_urls" ON short_urls FOR ALL USING (auth.role() = 'authenticated');

-- Test uploads policies
DROP POLICY IF EXISTS "Allow public read access to test_uploads" ON test_uploads;
CREATE POLICY "Allow public read access to test_uploads" ON test_uploads FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to manage test_uploads" ON test_uploads;
CREATE POLICY "Allow authenticated users to manage test_uploads" ON test_uploads FOR ALL USING (auth.role() = 'authenticated');

-- 12. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_test_papers_subject_id ON test_papers(subject_id);
CREATE INDEX IF NOT EXISTS idx_test_papers_type ON test_papers(type);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_test_paper_id ON user_progress(test_paper_id);
CREATE INDEX IF NOT EXISTS idx_short_urls_code ON short_urls(short_code);
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);

-- 13. GRANT NECESSARY PERMISSIONS
GRANT EXECUTE ON FUNCTION insert_test_paper TO authenticated;
GRANT EXECUTE ON FUNCTION insert_test_paper TO anon;

-- 14. INSERT SAMPLE DATA FOR USER PROGRESS
INSERT INTO user_progress (user_id, test_paper_id, score, total_questions, correct_answers, wrong_answers)
SELECT 
  u.id,
  tp.id,
  FLOOR(RANDOM() * 100),  -- Random score between 0-100
  20,  -- Assuming 20 questions
  FLOOR(RANDOM() * 20),   -- Random correct answers
  FLOOR(RANDOM() * 5)     -- Random wrong answers
FROM users u
CROSS JOIN (SELECT id FROM test_papers LIMIT 3) tp
LIMIT 5
ON CONFLICT (user_id, test_paper_id) DO NOTHING;

-- Done! Your database should now be ready for the admin panel.
SELECT 'Admin Panel Database Setup Complete! 🎉' as status;
