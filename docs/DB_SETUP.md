# Database Setup Guide (Supabase & MongoDB)

This project ships with two setup scripts:

- Supabase/Postgres (recommended, current app is wired to Supabase)
  - File: supabase/setup_full_reset.sql
- MongoDB (equivalent collections/indexes for alternate stack)
  - File: scripts/mongo_setup_full_reset.js

Note: The React app uses Supabase client (auth, storage, PostgREST). If you switch to MongoDB, you will need a backend or serverless layer and code changes to replace Supabase calls.

---

## Supabase (Postgres) Setup

1) Open Supabase Dashboard → your project → SQL Editor
2) Paste entire contents of:
   - supabase/setup_full_reset.sql
3) Run. On success, you should see status row: "✅ Fresh setup completed"

Quick checks:
- Tables: institutes, subjects, test_papers, quiz_questions, users, user_progress, url_shortener_settings, short_urls, test_uploads
- Storage buckets: test-files, user-photos
- Function: insert_test_paper

Optional seed inserted:
- Institute: Physics Wallah (PW)
- Subject: Physics linked to PW

---

## MongoDB Setup

This mirrors the schema (collections + indexes) without foreign key enforcement.

Run with mongosh (example):

```sh
mongosh "mongodb://localhost:27017/TESTER" scripts/mongo_setup_full_reset.js
```

Collections created:
- institutes, subjects, test_papers, quiz_questions, users, user_progress, url_shortener_settings, short_urls, test_uploads
Indexes:
- subjects.institute_id, test_papers.subject_id/type/institute_id, quiz_questions.test_paper_id + (test_paper_id, question_number), users.telegram_id (unique), user_progress (user_id, test_paper_id) unique, short_urls.short_code unique

Seed:
- institutes: PW
- subjects: Physics linked to PW

---

## Which one should I use?

- Use Supabase if you want the existing UI to work immediately (storage uploads, RPC, PostgREST, RLS policies).
- Use MongoDB only if you plan to add a backend (Node/Express/Nest or Serverless) that exposes equivalent APIs; then replace Supabase calls in:
  - src/integrations/supabase/*
  - src/hooks/useQuizData.ts
  - Admin CRUD calls in components/pages referencing supabase

---

## Next Steps after Supabase setup

- Start app: `npm run dev`
- Admin → Auto Quiz Builder: upload Test PDF (+ optional Answer Key), Parse → Save
- Admin → Quiz Editor: select a test and edit questions/answers

If you want me to add a small Node API to support MongoDB as a backend, say the word and I'll scaffold a minimal Koa/Express server and swap the client calls.

