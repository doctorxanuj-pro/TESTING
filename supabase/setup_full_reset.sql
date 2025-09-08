-- ============================================================
-- FRESH CLEAN SETUP FOR TESTER (UUID-based, matches frontend)
-- ============================================================

-- 0) Prereqs
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Drop old tables (SAFE RESET)
DROP TABLE IF EXISTS public.quiz_questions        CASCADE;
DROP TABLE IF EXISTS public.test_uploads         CASCADE;
DROP TABLE IF EXISTS public.short_urls           CASCADE;
DROP TABLE IF EXISTS public.url_shortener_settings CASCADE;
DROP TABLE IF EXISTS public.user_progress        CASCADE;
DROP TABLE IF EXISTS public.users                CASCADE;
DROP TABLE IF EXISTS public.test_papers          CASCADE;
DROP TABLE IF EXISTS public.subjects             CASCADE;
DROP TABLE IF EXISTS public.institutes           CASCADE;

-- 2) Core tables (UUID IDs)

-- Institutes
CREATE TABLE public.institutes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(255) NOT NULL,
  short_name  VARCHAR(50)  NOT NULL,
  logo_url    TEXT,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Subjects
CREATE TABLE public.subjects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(255) NOT NULL,
  icon        VARCHAR(10)  DEFAULT '📚',
  test_count  INTEGER      DEFAULT 0,
  institute_id UUID REFERENCES public.institutes(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Test Papers
CREATE TABLE public.test_papers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         VARCHAR(500) NOT NULL,
  type          VARCHAR(50)  NOT NULL DEFAULT 'practice',
  subject_id    UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  institute_id  UUID REFERENCES public.institutes(id) ON DELETE SET NULL,
  has_view      BOOLEAN DEFAULT TRUE,
  has_download  BOOLEAN DEFAULT TRUE,
  has_attempt   BOOLEAN DEFAULT TRUE,
  pdf_url       TEXT,
  date          TIMESTAMPTZ DEFAULT NOW(),
  -- Quiz metadata
  total_questions   INTEGER DEFAULT 0,
  total_time        INTEGER DEFAULT 60,
  negative_marking  NUMERIC(4,2) DEFAULT 0.25,
  total_marks       INTEGER DEFAULT 100,
  syllabus          TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Enforce type values
ALTER TABLE public.test_papers
  ADD CONSTRAINT test_papers_type_check
  CHECK (type IN ('practice','mock','previous'));

-- Quiz Questions
CREATE TABLE public.quiz_questions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_paper_id        UUID NOT NULL REFERENCES public.test_papers(id) ON DELETE CASCADE,
  question_number      INTEGER NOT NULL,
  question_text        TEXT NOT NULL,
  options              JSONB NOT NULL,
  correct_option_index INTEGER NOT NULL DEFAULT 0,
  explanation          TEXT,
  image_url            TEXT,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

-- Users (optional analytics)
CREATE TABLE public.users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id    BIGINT UNIQUE,
  name           VARCHAR(255) NOT NULL,
  class          VARCHAR(100),
  exam           VARCHAR(100),
  photo_url      TEXT,
  xp             INTEGER DEFAULT 0,
  level          INTEGER DEFAULT 1,
  name_changed_at TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- User Progress (attempts)
CREATE TABLE public.user_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES public.users(id) ON DELETE CASCADE,
  test_paper_id   UUID REFERENCES public.test_papers(id) ON DELETE CASCADE,
  score           INTEGER DEFAULT 0,
  total_questions INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  wrong_answers   INTEGER DEFAULT 0,
  time_taken      INTEGER DEFAULT 0,
  completed_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, test_paper_id)
);

-- URL Shortener (optional)
CREATE TABLE public.url_shortener_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key   VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.short_urls (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_url TEXT NOT NULL,
  short_code   VARCHAR(20) UNIQUE NOT NULL,
  short_url    TEXT NOT NULL,
  click_count  INTEGER DEFAULT 0,
  expires_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Test Uploads (for raw file uploads, optional)
CREATE TABLE public.test_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            VARCHAR(255) NOT NULL,
  description      TEXT,
  file_url         TEXT NOT NULL,
  total_questions  INTEGER DEFAULT 0,
  total_time       INTEGER DEFAULT 0,
  negative_marking NUMERIC(4,2) DEFAULT 0.25,
  total_marks      INTEGER DEFAULT 0,
  syllabus         TEXT,
  is_active        BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 3) Indexes
CREATE INDEX IF NOT EXISTS idx_subjects_institute_id       ON public.subjects(institute_id);
CREATE INDEX IF NOT EXISTS idx_test_papers_subject_id      ON public.test_papers(subject_id);
CREATE INDEX IF NOT EXISTS idx_test_papers_type            ON public.test_papers(type);
CREATE INDEX IF NOT EXISTS idx_test_papers_institute_id    ON public.test_papers(institute_id);
CREATE INDEX IF NOT EXISTS idx_qq_test_paper_id            ON public.quiz_questions(test_paper_id);
CREATE INDEX IF NOT EXISTS idx_qq_question_number          ON public.quiz_questions(test_paper_id, question_number);
CREATE INDEX IF NOT EXISTS idx_users_telegram_id           ON public.users(telegram_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id       ON public.user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_test_paper_id ON public.user_progress(test_paper_id);
CREATE INDEX IF NOT EXISTS idx_short_urls_code             ON public.short_urls(short_code);

-- 4) RLS enable
ALTER TABLE public.institutes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_papers             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.url_shortener_settings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.short_urls              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_uploads            ENABLE ROW LEVEL SECURITY;

-- 5) Basic policies (public read; authenticated manage)
-- Drop if exist (idempotent)
DO $$
BEGIN
  -- institutes
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='institutes' AND policyname='Allow public read access to institutes') THEN
    EXECUTE 'DROP POLICY "Allow public read access to institutes" ON public.institutes';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='institutes' AND policyname='Allow authenticated users to manage institutes') THEN
    EXECUTE 'DROP POLICY "Allow authenticated users to manage institutes" ON public.institutes';
  END IF;

  -- subjects
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='subjects' AND policyname='Allow public read access to subjects') THEN
    EXECUTE 'DROP POLICY "Allow public read access to subjects" ON public.subjects';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='subjects' AND policyname='Allow authenticated users to manage subjects') THEN
    EXECUTE 'DROP POLICY "Allow authenticated users to manage subjects" ON public.subjects';
  END IF;

  -- test_papers
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='test_papers' AND policyname='Allow public read access to test_papers') THEN
    EXECUTE 'DROP POLICY "Allow public read access to test_papers" ON public.test_papers';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='test_papers' AND policyname='Allow authenticated users to manage test_papers') THEN
    EXECUTE 'DROP POLICY "Allow authenticated users to manage test_papers" ON public.test_papers';
  END IF;

  -- quiz_questions
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='quiz_questions' AND policyname='Allow public read access to quiz_questions') THEN
    EXECUTE 'DROP POLICY "Allow public read access to quiz_questions" ON public.quiz_questions';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='quiz_questions' AND policyname='Allow authenticated users to manage quiz_questions') THEN
    EXECUTE 'DROP POLICY "Allow authenticated users to manage quiz_questions" ON public.quiz_questions';
  END IF;

  -- users
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='users' AND policyname='Public read users') THEN
    EXECUTE 'DROP POLICY "Public read users" ON public.users';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='users' AND policyname='Authenticated manage users') THEN
    EXECUTE 'DROP POLICY "Authenticated manage users" ON public.users';
  END IF;

  -- user_progress
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_progress' AND policyname='Public read user_progress') THEN
    EXECUTE 'DROP POLICY "Public read user_progress" ON public.user_progress';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_progress' AND policyname='Authenticated manage user_progress') THEN
    EXECUTE 'DROP POLICY "Authenticated manage user_progress" ON public.user_progress';
  END IF;

  -- url_shortener_settings
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='url_shortener_settings' AND policyname='Public read url_shortener_settings') THEN
    EXECUTE 'DROP POLICY "Public read url_shortener_settings" ON public.url_shortener_settings';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='url_shortener_settings' AND policyname='Authenticated manage url_shortener_settings') THEN
    EXECUTE 'DROP POLICY "Authenticated manage url_shortener_settings" ON public.url_shortener_settings';
  END IF;

  -- short_urls
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='short_urls' AND policyname='Public read short_urls') THEN
    EXECUTE 'DROP POLICY "Public read short_urls" ON public.short_urls';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='short_urls' AND policyname='Authenticated manage short_urls') THEN
    EXECUTE 'DROP POLICY "Authenticated manage short_urls" ON public.short_urls';
  END IF;

  -- test_uploads
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='test_uploads' AND policyname='Public read test_uploads') THEN
    EXECUTE 'DROP POLICY "Public read test_uploads" ON public.test_uploads';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='test_uploads' AND policyname='Authenticated manage test_uploads') THEN
    EXECUTE 'DROP POLICY "Authenticated manage test_uploads" ON public.test_uploads';
  END IF;
END $$;

-- Recreate policies

-- public read, authenticated manage (institutes/subjects/test_papers/quiz_questions)
CREATE POLICY "Allow public read access to institutes"    ON public.institutes   FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage institutes" ON public.institutes FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow public read access to subjects" ON public.subjects FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage subjects" ON public.subjects FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow public read access to test_papers" ON public.test_papers FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage test_papers" ON public.test_papers FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow public read access to quiz_questions" ON public.quiz_questions FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage quiz_questions" ON public.quiz_questions FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Users & Progress (relaxed for dev)
CREATE POLICY "Public read users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Authenticated manage users" ON public.users FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Public read user_progress" ON public.user_progress FOR SELECT USING (true);
CREATE POLICY "Authenticated manage user_progress" ON public.user_progress FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- URL shortener tables
CREATE POLICY "Public read url_shortener_settings" ON public.url_shortener_settings FOR SELECT USING (true);
CREATE POLICY "Authenticated manage url_shortener_settings" ON public.url_shortener_settings FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Public read short_urls" ON public.short_urls FOR SELECT USING (true);
CREATE POLICY "Authenticated manage short_urls" ON public.short_urls FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Test uploads
CREATE POLICY "Public read test_uploads" ON public.test_uploads FOR SELECT USING (true);
CREATE POLICY "Authenticated manage test_uploads" ON public.test_uploads FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 6) RPC function to insert test_papers safely (used by frontend)
CREATE OR REPLACE FUNCTION public.insert_test_paper(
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
  IF p_type NOT IN ('practice','mock','previous') THEN
    p_type := 'practice';
  END IF;

  INSERT INTO public.test_papers (title, type, subject_id, has_view, has_download, has_attempt, pdf_url)
  VALUES (p_title, p_type, p_subject_id, p_has_view, p_has_download, p_has_attempt, p_pdf_url)
  RETURNING id INTO new_id;

  UPDATE public.subjects
  SET test_count = COALESCE(test_count,0) + 1, updated_at = NOW()
  WHERE id = p_subject_id;

  result := json_build_object('success', true, 'id', new_id, 'message', 'Test paper inserted successfully');
  RETURN result;

EXCEPTION WHEN OTHERS THEN
  result := json_build_object('success', false, 'error', SQLERRM, 'message', 'Failed to insert test paper');
  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.insert_test_paper TO anon;
GRANT EXECUTE ON FUNCTION public.insert_test_paper TO authenticated;

-- 7) Storage buckets + policies
INSERT INTO storage.buckets (id, name, public)
VALUES ('test-files','test-files', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('user-photos','user-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing storage policies if present
DROP POLICY IF EXISTS "Authenticated users can upload test files" ON storage.objects;
DROP POLICY IF EXISTS "Public can view test files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can manage test files" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own photos" ON storage.objects;
DROP POLICY IF EXISTS "Public can view user photos" ON storage.objects;

-- test-files policies
CREATE POLICY "Authenticated users can upload test files"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'test-files' AND auth.role() = 'authenticated');

CREATE POLICY "Public can view test files"
ON storage.objects
FOR SELECT
USING (bucket_id = 'test-files');

-- (Dev-friendly) allow authenticated manage test files
CREATE POLICY "Authenticated users can manage test files"
ON storage.objects
FOR ALL
USING (bucket_id = 'test-files' AND auth.role() = 'authenticated');

-- user-photos policies
CREATE POLICY "Users can upload their own photos"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'user-photos' AND auth.role() = 'authenticated');

CREATE POLICY "Public can view user photos"
ON storage.objects
FOR SELECT
USING (bucket_id = 'user-photos');

-- 8) Optional seed data
INSERT INTO public.institutes (name, short_name) VALUES ('Physics Wallah', 'PW')
ON CONFLICT DO NOTHING;

INSERT INTO public.subjects (name, icon, institute_id)
VALUES ('Physics','⚛️', (SELECT id FROM public.institutes WHERE short_name='PW' LIMIT 1))
ON CONFLICT DO NOTHING;

SELECT '✅ Fresh setup completed' AS status;

