-- Create a trigger to validate test paper type before insert or update
-- Run this in Supabase SQL Editor

-- Step 1: Create the trigger function
CREATE OR REPLACE FUNCTION validate_test_paper_type()
RETURNS TRIGGER AS $$
BEGIN
  -- Validate type value
  IF NEW.type NOT IN ('practice', 'mock', 'previous') THEN
    -- Set to default value instead of raising an error
    NEW.type := 'practice';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 2: Create the trigger
DROP TRIGGER IF EXISTS validate_test_paper_type_trigger ON test_papers;

CREATE TRIGGER validate_test_paper_type_trigger
BEFORE INSERT OR UPDATE ON test_papers
FOR EACH ROW
EXECUTE FUNCTION validate_test_paper_type();