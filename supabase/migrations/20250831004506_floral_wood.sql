/*
  # Fix Test Papers and Subject Relationship

  1. Updates
    - Update existing test papers to have proper subject relationships
    - Ensure all test papers are linked to correct subjects

  2. Data Integrity
    - Fix any orphaned test papers
    - Update test counts for subjects
*/

-- Update test papers to have proper subject relationships
UPDATE test_papers 
SET subject_id = (SELECT id FROM subjects WHERE name = 'Mathematics' LIMIT 1)
WHERE title ILIKE '%math%' OR title ILIKE '%algebra%' OR title ILIKE '%geometry%';

UPDATE test_papers 
SET subject_id = (SELECT id FROM subjects WHERE name = 'Physics' LIMIT 1)
WHERE title ILIKE '%physics%' OR title ILIKE '%mechanics%' OR title ILIKE '%optics%';

UPDATE test_papers 
SET subject_id = (SELECT id FROM subjects WHERE name = 'Chemistry' LIMIT 1)
WHERE title ILIKE '%chemistry%' OR title ILIKE '%organic%' OR title ILIKE '%inorganic%';

UPDATE test_papers 
SET subject_id = (SELECT id FROM subjects WHERE name = 'Biology' LIMIT 1)
WHERE title ILIKE '%biology%' OR title ILIKE '%botany%' OR title ILIKE '%zoology%';

UPDATE test_papers 
SET subject_id = (SELECT id FROM subjects WHERE name = 'English' LIMIT 1)
WHERE title ILIKE '%english%' OR title ILIKE '%grammar%' OR title ILIKE '%literature%';

-- Update test counts for all subjects
UPDATE subjects 
SET test_count = (
  SELECT COUNT(*) 
  FROM test_papers 
  WHERE test_papers.subject_id = subjects.id
);