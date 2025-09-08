-- COMPLETE DATABASE FIX SCRIPT
-- Run this in Supabase SQL Editor to fix all constraint issues

-- Step 1: Check current table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'test_papers' 
ORDER BY ordinal_position;

-- Step 2: Check existing constraints
SELECT 
    constraint_name, 
    constraint_type,
    check_clause
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
WHERE tc.table_name = 'test_papers';

-- Step 3: Drop ALL problematic constraints
DO $$
DECLARE
    constraint_name text;
BEGIN
    -- Drop check constraints
    FOR constraint_name IN 
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        WHERE tc.table_name = 'test_papers' 
        AND tc.constraint_type = 'CHECK'
    LOOP
        EXECUTE 'ALTER TABLE test_papers DROP CONSTRAINT ' || constraint_name;
        RAISE NOTICE 'Dropped constraint: %', constraint_name;
    END LOOP;
    
    -- Drop foreign key constraints if they exist
    FOR constraint_name IN 
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        WHERE tc.table_name = 'test_papers' 
        AND tc.constraint_type = 'FOREIGN KEY'
    LOOP
        EXECUTE 'ALTER TABLE test_papers DROP CONSTRAINT ' || constraint_name;
        RAISE NOTICE 'Dropped foreign key: %', constraint_name;
    END LOOP;
END $$;

-- Step 4: Clean up any invalid data
UPDATE test_papers 
SET type = 'practice' 
WHERE type IS NULL OR type = '' OR type NOT IN ('practice', 'mock', 'previous');

-- Step 5: Ensure all required columns have proper defaults
ALTER TABLE test_papers 
ALTER COLUMN has_view SET DEFAULT true,
ALTER COLUMN has_download SET DEFAULT true,
ALTER COLUMN has_attempt SET DEFAULT true;

-- Step 6: Add the correct constraints back
ALTER TABLE test_papers 
ADD CONSTRAINT test_papers_type_check 
CHECK (type IN ('practice', 'mock', 'previous'));

-- Add foreign key constraint back if it was dropped
ALTER TABLE test_papers 
ADD CONSTRAINT test_papers_subject_id_fkey 
FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE;

-- Step 7: Verify the fix
SELECT 
    constraint_name, 
    constraint_type,
    check_clause
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
WHERE tc.table_name = 'test_papers';

-- Step 8: Test insert
INSERT INTO test_papers (title, type, subject_id, has_view, has_download, has_attempt)
VALUES ('Test Fix Paper', 'practice', (SELECT id FROM subjects LIMIT 1), true, true, true);

-- Step 9: Clean up test data
DELETE FROM test_papers WHERE title = 'Test Fix Paper';

-- Step 10: Final verification
SELECT 'Database fix completed successfully!' as status;
