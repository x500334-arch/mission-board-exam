# Test report
Previous database inspection: one exam, four questions and four keys; homework RLS policies inspected. JavaScript syntax pass reported for b6176f9. Full browser tests pending. Record each test, evidence, outcome and blockers here without personal data.

## 2026-12-01 — Cloud Browser smoke test
Scope: live GitHub Pages, existing authenticated admin session; read-only application navigation. No application code, database schema, student records, or exam schedules changed.

| Test | Result | Evidence |
|---|---|---|
| Live site and admin session | PASS | Welcome, Admin; Admin workspace rendered |
| Admin navigation | PASS (render only) | Each of Students, Subjects, Add resource, Lecture, Notes, Question Bank, Board Paper, Study Plan, Announcement, Homework, Class, Exams, Results and Doubts displayed its matching heading after waiting for loading |
| Light/dark toggle | PASS | Body background changed from rgb(244,246,250) to rgb(13,17,28) |
| Theme persistence | PASS | Dark mode remained after reload; original light theme restored afterward |
| Session persistence | PASS | Admin dashboard restored after reload |
| Fresh student registration/login, approval, exams, marking, publishing | BLOCKED / not tested | Only existing admin session available; need isolated demo student authentication and test records |
| Mobile layout and full mutating admin workflows | NOT TESTED | No viewport test or record creation performed |

Observation: rapid clicks initially displayed the previous page while asynchronous data loaded. Re-test: click each navigation button and wait for its matching heading; all 14 headings rendered. This is not a confirmed functional failure. No reproducible blocking application bug established in this smoke run.
