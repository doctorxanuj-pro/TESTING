-- Create a Supabase function to insert test papers safely
-- Run this in Supabase SQL Editor

-- Step 1: Create the function
CREATE OR REPLACE FUNCTION insert_test_paper(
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
  -- Validate type before insert
  IF p_type NOT IN ('practice', 'mock', 'previous') THEN
    p_type := 'practice'; -- Default to practice if invalid
  END IF;
  
  -- Insert the test paper
  INSERT INTO test_papers (
    title, 
    type, 
    subject_id, 
    has_view, 
    has_download, 
    has_attempt, 
    pdf_url
  ) VALUES (
    p_title, 
    p_type, 
    p_subject_id, 
    p_has_view, 
    p_has_download, 
    p_has_attempt, 
    p_pdf_url
  ) RETURNING id INTO new_id;
  
  -- Update subject test count
  UPDATE subjects 
  SET test_count = test_count + 1 
  WHERE id = p_subject_id;
  
  -- Return success result
  result := json_build_object(
    'success', true,
    'id', new_id,
    'message', 'Test paper inserted successfully'
  );
  
  RETURN result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Return error result
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to insert test paper'
    );
    
    RETURN result;
END;
$$;

-- Step 2: Grant permissions
GRANT EXECUTE ON FUNCTION insert_test_paper TO authenticated;
GRANT EXECUTE ON FUNCTION insert_test_paper TO anon;

-- Step 3: Test the function
SELECT insert_test_paper(
  'Test Function Paper',
  'practice',
  (SELECT id FROM subjects LIMIT 1),
  true,
  true,
  true,
  NULL
);

-- Step 4: Clean up test data
DELETE FROM test_papers WHERE title = 'Test Function Paper';
