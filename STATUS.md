# Development status
Baseline verified commit b6176f9: progress dashboard and profile sign-out. Earlier homework, scheduling and question generator code exists. Remaining tasks: see TASKS.md. Browser functionality not verified. Update with commit hashes and migration names, not secrets or personal data.

## 2026-12-01 — Development verification
- Cloud Browser admin smoke report verified in TEST_REPORT.md; 14 sections render, theme and admin session persistence pass. Student workflows remain blocked pending an isolated student session.
- Supabase migrations `secure_mcq_grading_on_submission` and `consolidate_secure_exam_triggers` succeeded. MCQ grade is calculated privately on insert, final score begins at MCQ total, grading fields submitted by students are overwritten, admin manual scores cannot drop below MCQ score or exceed total. Duplicate legacy grade trigger disabled. Existing submissions count remains 0.
- Access to existing SECURITY DEFINER event-trigger function `public.rls_auto_enable()` revoked from anonymous/authenticated roles.
- App commit `7b29d9bc9743c732abf4a63c886cc8571cad26cc`: show MCQ auto grade in results and enforce a client-side minimum for manual grading; server enforces the same independently.
- Pending: end-to-end student grading test, answer key release, question-wise subjective marks, private uploads, atomic generation, 75-day plan and weak chapters.
