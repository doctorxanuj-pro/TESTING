/*
  Relax quiz_questions RLS policies for development
  - Keep existing public read + authenticated manage
  - Add permissive policy to allow all operations (like test_papers) so admin UI can save without auth
*/

-- Ensure RLS enabled (idempotent)
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'quiz_questions' AND policyname = 'Allow admin operations on quiz_questions'
  ) THEN
    CREATE POLICY "Allow admin operations on quiz_questions" 
      ON public.quiz_questions FOR ALL 
      USING (true) WITH CHECK (true);
  END IF;
END $$;

SELECT 'quiz_questions policies relaxed ✅' AS status;
