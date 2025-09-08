/*
  # Fix test paper type constraint

  1. Changes
    - Remove existing check constraint on test_papers.type
    - Add new check constraint with correct allowed values: 'practice', 'mock', 'previous'
  
  2. Security
    - Maintain existing RLS policies
*/

-- Remove the existing check constraint if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'test_papers_type_check' 
    AND table_name = 'test_papers'
  ) THEN
    ALTER TABLE test_papers DROP CONSTRAINT test_papers_type_check;
  END IF;
END $$;

-- Add the correct check constraint with the values used in the frontend
ALTER TABLE test_papers 
ADD CONSTRAINT test_papers_type_check 
CHECK (type IN ('practice', 'mock', 'previous'));