/*
  # Fix Admin Panel Database Constraints
  
  1. Changes
    - Drop and recreate the type constraint properly
    - Ensure all existing data is valid
    - Add proper error handling
  
  2. Data Integrity
    - Clean up any invalid data
    - Ensure constraint compatibility
*/

-- Step 1: Remove the problematic constraint
DO $$
BEGIN
  -- Drop the existing constraint if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'test_papers_type_check' 
    AND table_name = 'test_papers'
  ) THEN
    ALTER TABLE test_papers DROP CONSTRAINT test_papers_type_check;
    RAISE NOTICE 'Dropped existing type constraint';
  END IF;
END $$;

-- Step 2: Clean up any invalid data
UPDATE test_papers 
SET type = 'practice' 
WHERE type IS NULL OR type = '' OR type NOT IN ('practice', 'mock', 'previous');

-- Step 3: Add the constraint back with proper validation
ALTER TABLE test_papers 
ADD CONSTRAINT test_papers_type_check 
CHECK (type IN ('practice', 'mock', 'previous'));

-- Step 4: Ensure all boolean fields have proper defaults
ALTER TABLE test_papers 
ALTER COLUMN has_view SET DEFAULT true,
ALTER COLUMN has_download SET DEFAULT true,
ALTER COLUMN has_attempt SET DEFAULT true;

-- Step 5: Update any null boolean values
UPDATE test_papers 
SET 
  has_view = COALESCE(has_view, true),
  has_download = COALESCE(has_download, true),
  has_attempt = COALESCE(has_attempt, true)
WHERE has_view IS NULL OR has_download IS NULL OR has_attempt IS NULL;