-- Fix test_papers type constraint issue
-- Run this script in your Supabase SQL Editor

-- Step 1: Check current constraint
SELECT constraint_name, check_clause 
FROM information_schema.check_constraints 
WHERE constraint_name = 'test_papers_type_check';

-- Step 2: Drop existing constraint if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'test_papers_type_check' 
    AND table_name = 'test_papers'
  ) THEN
    ALTER TABLE test_papers DROP CONSTRAINT test_papers_type_check;
    RAISE NOTICE 'Dropped existing constraint';
  ELSE
    RAISE NOTICE 'No existing constraint found';
  END IF;
END $$;

-- Step 3: Update any invalid data to valid type
UPDATE test_papers 
SET type = 'practice' 
WHERE type IS NULL OR type = '' OR type NOT IN ('practice', 'mock', 'previous');

-- Step 4: Add the correct constraint
ALTER TABLE test_papers 
ADD CONSTRAINT test_papers_type_check 
CHECK (type IN ('practice', 'mock', 'previous'));

-- Step 5: Verify the constraint
SELECT constraint_name, check_clause 
FROM information_schema.check_constraints 
WHERE constraint_name = 'test_papers_type_check';

-- Step 6: Test with sample data
INSERT INTO test_papers (title, type, subject_id, has_view, has_download, has_attempt)
VALUES ('Test Paper', 'practice', (SELECT id FROM subjects LIMIT 1), true, true, true);

-- If successful, you can delete the test record
-- DELETE FROM test_papers WHERE title = 'Test Paper';
