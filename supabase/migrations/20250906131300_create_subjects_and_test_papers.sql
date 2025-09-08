/*
  # Create subjects and test_papers tables + policies (idempotent)

  This migration ensures the required tables exist with permissive RLS policies for development
  so that inserting/deleting subjects and test papers from the Admin Panel works out of the box.

  If the tables already exist, this will only add any missing columns/constraints and policies.
*/

-- Enable gen_random_uuid if needed
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Institutes table (in case previous migration hasn't been applied)
CREATE TABLE IF NOT EXISTS public.institutes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  logo_url TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2) Subjects table
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  icon TEXT,
  test_count INTEGER NOT NULL DEFAULT 0,
  institute_id UUID NULL REFERENCES public.institutes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add institute_id to subjects if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'institute_id'
  ) THEN
    ALTER TABLE public.subjects
      ADD COLUMN institute_id UUID NULL REFERENCES public.institutes(id) ON DELETE SET NULL;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_subjects_institute_id'
  ) THEN
    CREATE INDEX idx_subjects_institute_id ON public.subjects(institute_id);
  END IF;
END $$;

-- 3) Test papers table
CREATE TABLE IF NOT EXISTS public.test_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  date TIMESTAMPTZ NULL,
  has_view BOOLEAN NOT NULL DEFAULT true,
  has_download BOOLEAN NOT NULL DEFAULT true,
  has_attempt BOOLEAN NOT NULL DEFAULT true,
  pdf_url TEXT NULL,
  subject_id UUID NOT NULL REFERENCES public.subjects(id),
  institute_id UUID NULL REFERENCES public.institutes(id) ON DELETE SET NULL,
  total_questions INTEGER DEFAULT 0,
  total_time INTEGER DEFAULT 60,
  negative_marking NUMERIC(4,2) DEFAULT 0.25,
  total_marks INTEGER DEFAULT 100,
  syllabus TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure important columns/constraints exist
DO $$
BEGIN
  -- subject_id index
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_test_papers_subject_id'
  ) THEN
    CREATE INDEX idx_test_papers_subject_id ON public.test_papers(subject_id);
  END IF;

  -- institute_id index
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_test_papers_institute_id'
  ) THEN
    CREATE INDEX idx_test_papers_institute_id ON public.test_papers(institute_id);
  END IF;

  -- type check constraint
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'test_papers_type_check' AND table_name = 'test_papers'
  ) THEN
    ALTER TABLE public.test_papers DROP CONSTRAINT test_papers_type_check;
  END IF;

  ALTER TABLE public.test_papers 
  ADD CONSTRAINT test_papers_type_check 
  CHECK (type IN ('practice', 'mock', 'previous'));
END $$;

-- 4) RLS and policies
-- Enable RLS (safe to run repeatedly)
ALTER TABLE public.institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_papers ENABLE ROW LEVEL SECURITY;

-- Read policies
DO $$
BEGIN
  -- Public read for subjects
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'subjects' AND policyname = 'Public read subjects'
  ) THEN
    CREATE POLICY "Public read subjects" ON public.subjects FOR SELECT USING (true);
  END IF;

  -- Public read for test_papers
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'test_papers' AND policyname = 'Public read test_papers'
  ) THEN
    CREATE POLICY "Public read test_papers" ON public.test_papers FOR SELECT USING (true);
  END IF;

  -- Public read for institutes
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'institutes' AND policyname = 'Public read institutes'
  ) THEN
    CREATE POLICY "Public read institutes" ON public.institutes FOR SELECT USING (true);
  END IF;
END $$;

-- Admin/manage policies (development-friendly): allow all roles to insert/update/delete
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'subjects' AND policyname = 'Allow admin operations on subjects'
  ) THEN
    CREATE POLICY "Allow admin operations on subjects" ON public.subjects FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'test_papers' AND policyname = 'Allow admin operations on test_papers'
  ) THEN
    CREATE POLICY "Allow admin operations on test_papers" ON public.test_papers FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 5) RPC for insert_test_paper used by the app (idempotent)
-- Drop existing function (if any) with the same argument signature to avoid return-type conflicts
DROP FUNCTION IF EXISTS public.insert_test_paper(text, text, uuid, boolean, boolean, boolean, text);

CREATE FUNCTION public.insert_test_paper(
  p_title TEXT,
  p_type TEXT,
  p_subject_id UUID,
  p_has_view BOOLEAN,
  p_has_download BOOLEAN,
  p_has_attempt BOOLEAN,
  p_pdf_url TEXT
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.test_papers (
    title, type, subject_id, has_view, has_download, has_attempt, pdf_url
  ) VALUES (
    p_title,
    p_type,
    p_subject_id,
    COALESCE(p_has_view, true),
    COALESCE(p_has_download, true),
    COALESCE(p_has_attempt, true),
    p_pdf_url
  );
END;
$$;

-- Done
SELECT 'Subjects/Test_Papers setup complete ✅' AS status;

