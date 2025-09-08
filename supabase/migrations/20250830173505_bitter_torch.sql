/*
  # Initial Schema Setup for Learn Ladder

  1. New Tables
    - `subjects`
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `icon` (text)
      - `test_count` (integer, default 0)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `test_papers`
      - `id` (uuid, primary key)
      - `title` (text)
      - `type` (text)
      - `date` (timestamp)
      - `has_view` (boolean, default true)
      - `has_download` (boolean, default true)
      - `has_attempt` (boolean, default true)
      - `pdf_url` (text)
      - `subject_id` (uuid, foreign key)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for public read access
    - Add policies for admin operations

  3. Sample Data
    - Insert sample subjects and test papers for demonstration
*/

-- Create subjects table
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  icon text DEFAULT '📚',
  test_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create test_papers table
CREATE TABLE IF NOT EXISTS test_papers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type text DEFAULT 'practice',
  date timestamptz DEFAULT now(),
  has_view boolean DEFAULT true,
  has_download boolean DEFAULT true,
  has_attempt boolean DEFAULT true,
  pdf_url text,
  subject_id uuid REFERENCES subjects(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_papers ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access
CREATE POLICY "Public can read subjects"
  ON subjects
  FOR SELECT
  USING (true);

CREATE POLICY "Public can read test papers"
  ON test_papers
  FOR SELECT
  USING (true);

-- Create policies for admin operations
CREATE POLICY "Allow admin operations on subjects" 
  ON subjects 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow admin operations on test_papers"
  ON test_papers
  FOR ALL
  USING (true) 
  WITH CHECK (true);

-- Insert sample subjects
INSERT INTO subjects (name, icon, test_count) VALUES
  ('Mathematics', '🔢', 5),
  ('Physics', '⚛️', 3),
  ('Chemistry', '🧪', 4),
  ('Biology', '🧬', 2),
  ('English', '📚', 3),
  ('History', '🏛️', 2)
ON CONFLICT (name) DO NOTHING;

-- Insert sample test papers
INSERT INTO test_papers (title, type, subject_id, pdf_url) VALUES
  ('Mathematics Mock Test 2024', 'mock', (SELECT id FROM subjects WHERE name = 'Mathematics'), 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'),
  ('Physics Practice Paper', 'practice', (SELECT id FROM subjects WHERE name = 'Physics'), 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'),
  ('Chemistry Previous Year', 'previous', (SELECT id FROM subjects WHERE name = 'Chemistry'), 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'),
  ('Biology Sample Test', 'practice', (SELECT id FROM subjects WHERE name = 'Biology'), 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'),
  ('English Grammar Test', 'practice', (SELECT id FROM subjects WHERE name = 'English'), 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf')
ON CONFLICT DO NOTHING;