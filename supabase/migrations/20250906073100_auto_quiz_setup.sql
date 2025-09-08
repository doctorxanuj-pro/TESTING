/*
  # Auto Quiz Setup

  1. New tables
    - institutes
    - quiz_questions

  2. Table updates
    - subjects: add institute_id (FK -> institutes)
    - test_papers: add institute_id and quiz metadata fields

  3. Policies
    - Enable RLS and basic policies similar to existing tables
*/

-- 1) Institutes table
CREATE TABLE IF NOT EXISTS public.institutes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  logo_url TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2) Subjects: add institute_id if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'institute_id'
  ) THEN
    ALTER TABLE public.subjects
      ADD COLUMN institute_id UUID NULL REFERENCES public.institutes(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_subjects_institute_id ON public.subjects(institute_id);
  END IF;
END $$;

-- 3) Test papers: add institute_id and quiz metadata if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'test_papers' AND column_name = 'institute_id'
  ) THEN
    ALTER TABLE public.test_papers
      ADD COLUMN institute_id UUID NULL REFERENCES public.institutes(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_test_papers_institute_id ON public.test_papers(institute_id);
  END IF;
  
  -- Add quiz metadata columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'test_papers' AND column_name = 'total_questions'
  ) THEN
    ALTER TABLE public.test_papers
      ADD COLUMN total_questions INTEGER DEFAULT 0,
      ADD COLUMN total_time INTEGER DEFAULT 60,
      ADD COLUMN negative_marking NUMERIC(4,2) DEFAULT 0.25,
      ADD COLUMN total_marks INTEGER DEFAULT 100,
      ADD COLUMN syllabus TEXT;
  END IF;
END $$;

-- 4) Quiz questions table
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_paper_id UUID NOT NULL REFERENCES public.test_papers(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_option_index INTEGER NOT NULL DEFAULT 0,
  explanation TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qq_test_paper_id ON public.quiz_questions(test_paper_id);
CREATE INDEX IF NOT EXISTS idx_qq_question_number ON public.quiz_questions(test_paper_id, question_number);

-- 5) Enable RLS
ALTER TABLE public.institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

-- 6) Basic policies (public read, authenticated manage)
DO $$
BEGIN
  -- institutes
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'institutes' AND policyname = 'Allow public read access to institutes'
  ) THEN
    CREATE POLICY "Allow public read access to institutes" ON public.institutes FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'institutes' AND policyname = 'Allow authenticated users to manage institutes'
  ) THEN
    CREATE POLICY "Allow authenticated users to manage institutes" ON public.institutes FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
  END IF;

  -- quiz_questions
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'quiz_questions' AND policyname = 'Allow public read access to quiz_questions'
  ) THEN
    CREATE POLICY "Allow public read access to quiz_questions" ON public.quiz_questions FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'quiz_questions' AND policyname = 'Allow authenticated users to manage quiz_questions'
  ) THEN
    CREATE POLICY "Allow authenticated users to manage quiz_questions" ON public.quiz_questions FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
  END IF;
END $$;

-- 7) Done
SELECT 'Auto Quiz schema setup complete ✅' AS status;

