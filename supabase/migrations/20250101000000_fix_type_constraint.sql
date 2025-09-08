/*
  # Fix test paper type constraint - Final Fix
  
  1. Changes
    - Ensure the check constraint is properly set with correct values
    - Handle any existing data that might violate the constraint
  
  2. Data Integrity
    - Update any invalid type values to valid ones
*/

-- First, update any invalid type values to 'practice' as default
UPDATE test_papers 
SET type = 'practice' 
WHERE type NOT IN ('practice', 'mock', 'previous');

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

-- Ensure all existing test papers have valid types
UPDATE test_papers 
SET type = 'practice' 
WHERE type IS NULL OR type = '';
