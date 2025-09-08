/*
  Relax institutes policies for development: allow all operations via RLS policy
  Idempotent: only creates policy if it does not exist
*/

-- Ensure RLS is enabled
ALTER TABLE IF EXISTS public.institutes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'institutes' AND policyname = 'Allow admin operations on institutes'
  ) THEN
    CREATE POLICY "Allow admin operations on institutes" 
    ON public.institutes 
    FOR ALL 
    USING (true) 
    WITH CHECK (true);
  END IF;
END $$;

-- Optional status message
SELECT 'Institutes admin policy ensured ✅' AS status;

