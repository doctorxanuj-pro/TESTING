-- Add syllabus_url column to test_papers if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'test_papers' AND column_name = 'syllabus_url'
  ) THEN
    ALTER TABLE public.test_papers ADD COLUMN syllabus_url TEXT NULL;
  END IF;
END $$;

-- Done
SELECT 'Added syllabus_url to test_papers ✅' AS status;
