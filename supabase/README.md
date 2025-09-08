# Supabase Database Setup and Fixes

## Test Papers Type Constraint Fix

If you encounter an error like this when adding test papers:

```
Error: new row for relation "test_papers" violates check constraint "test_papers_type_check"
```

You need to run the SQL commands in `fix_database_constraint.sql` in your Supabase SQL Editor.

### Steps to Fix:

1. Log in to your Supabase dashboard
2. Go to the SQL Editor
3. Copy and paste the contents of `fix_database_constraint.sql` 
4. Run the SQL commands

### Valid Type Values

The `type` field in the `test_papers` table only accepts these values:
- `practice`
- `mock`
- `previous`

## RPC Functions

The project uses RPC functions for safer database operations. If you need to add or modify these functions:

1. Log in to your Supabase dashboard
2. Go to the SQL Editor
3. Copy and paste the contents of the SQL file (e.g., `supabase/functions/insert_test_paper.sql`)
4. Run the SQL commands

### Available RPC Functions

- `insert_test_paper`: Safely inserts a test paper with proper validation