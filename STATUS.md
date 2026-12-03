# Development status
Baseline verified commit b6176f9: progress dashboard and profile sign-out. Earlier homework, scheduling and question generator code exists. Remaining tasks: see TASKS.md. Browser functionality not verified. Update with commit hashes and migration names, not secrets or personal data.

## 2026-12-01 — Development verification
- Cloud Browser admin smoke report verified in TEST_REPORT.md; 14 sections render, theme and admin session persistence pass. Student workflows remain blocked pending an isolated student session.
- Supabase migrations `secure_mcq_grading_on_submission` and `consolidate_secure_exam_triggers` succeeded. MCQ grade is calculated privately on insert, final score begins at MCQ total, grading fields submitted by students are overwritten, admin manual scores cannot drop below MCQ score or exceed total. Duplicate legacy grade trigger disabled. Existing submissions count remains 0.
- Access to existing SECURITY DEFINER event-trigger function `public.rls_auto_enable()` revoked from anonymous/authenticated roles.
- App commit `7b29d9bc9743c732abf4a63c886cc8571cad26cc`: show MCQ auto grade in results and enforce a client-side minimum for manual grading; server enforces the same independently.
- Pending: end-to-end student grading test, answer key release, question-wise subjective marks, private uploads, atomic generation, 75-day plan and weak chapters.

## 2026-12-01 — Subjective marking and answer sheets
- Applied Supabase migrations `question_wise_subjective_grades` and `private_exam_answer_sheet_bucket`. `exam_question_grades` stores per-question marks/feedback, validates subjective-only questions and mark limits, and recalculates submission totals with protected triggers.
- Created private `exam-answer-sheets` bucket: max 10 MiB; PDF, JPEG and PNG only. Students may upload to their own path during a visible open exam; only student owner or approved admin can read.
- GitHub commit `27ddd00ccbb6d1d5ad0456b9d33dafdece856062` adds optional exam upload, admin signed private-sheet viewing, question-wise grading forms and result publication after all subjective questions are graded.
- Verified database schema, policies, bucket properties, unchanged existing submissions and source presence. JavaScript syntax compiled successfully. **Live student browser workflow not yet tested**.
- Still pending: isolated student end-to-end test, admin grading browser test, answer-key release, atomic question generator, 75-day plan and weak chapter identification.

## 2026-12-01 — Remaining core features implemented
- Supabase migration `controlled_exam_answer_key_release`: exam `key_released` toggle, RLS for published student submissions after exam closes; database guard against early release.
- Supabase migrations `atomic_exam_question_generator_and_student_performance` and `fix_atomic_generator_variable_collision`: transactional admin-only question generation from existing matching question bank; secure student chapter performance RPC.
- Supabase migration `student_released_answer_keys_secure_rpc`: published-result student can retrieve released keys only after the exam is closed.
- GitHub app.js commit `90cb66c4029ce16515b37642ce8b51acb788fc7f`: Admin key release button and atomic RPC generator, student answer key display after authorized release.
- GitHub app.js commit `f89489fa82a2d176c331d3628512e92463846daf`: 75-day Maths/Science study plan (1 Dec 2026–13 Feb 2027, 60 minutes each daily), resource-driven chapter plan with fallback, published-result weak chapter dashboard.
- Supabase migration `private_homework_answer_file_uploads`: private `homework-files` PDF/JPEG/PNG uploads <=10 MiB, owner path validation, signed private viewing.
- GitHub app.js commit `5c1694cc65fa2c245c8df03673f433ed5de68ee4`: Homework file attachments and admin private viewing alongside typed answers.
- Functionality verified with rollback-safe SQL tests for copied answer keys and no partial inserts, draft/published restrictions, key release timing, key visibility, normalized chapter performance and homework path validation. Admin-only RPC restriction also tested; prior demo records unchanged.
- Still pending (needs actual Cloud Browser + isolated approved student): real student sign-in and exam/homework file upload, signed private file download, result visibility and publication, countdown/submission under network issues, mobile responsive viewport check. Supabase Auth leaked-password protection remains disabled and requires settings action.

## Security advisor follow-up
Supabase currently reports two warning categories: (1) three authenticated-callable SECURITY DEFINER RPCs: `generate_exam_questions_atomic`, `my_chapter_performance`, `my_released_answer_keys`. These are intentional APIs with explicit server-side identity, admin, ownership, approval, and/or publication checks; SQL rollback tests passed unauthorized access checks, but they should still undergo a full security review before production scale. (2) Auth leaked-password protection is disabled; enable in the Supabase project Auth security settings when available. No claim that these warnings are cleared.

## 2026-12-01 — Verification-driven server-side bug fix
- Confirmed and fixed a grading/publication server gap: administrators could publish a result before all subjective questions were graded by bypassing frontend validations. Migration `block_publishing_incompletely_graded_exams` now rejects incomplete marking on the database side.
- Re-tested both rejected partial publication and successful fully graded publication (7.5 marks, all simulated records rolled back).
- Remaining browser QA and Supabase Auth leaked-password protection setting are not yet complete.

## 2026-12-01 — Direct score-edit vulnerability fixed
- New regression found admin API could set a final exam score inconsistent with per-question grades. Migration `enforce_total_score_matches_question_grades` enforces total = MCQ score + saved subjective grade sum; verifies grade add/update/delete and result publication continue working. Full rollback-safe SQL test PASS; real browser E2E still pending.

## 2026-12-01 — Published grade deletion regression fixed
- Supabase migration `unpublish_result_if_subjective_grade_removed` makes result publication state consistent with required subjective grade completeness. Deleting a required grade auto-unpublishes; after regrading admins can republish. Rollback-safe SQL verified published → grade removed → hidden → grade restored → republished.
- DB records unchanged, and current security-advisor warnings remain: three callable security-definer RPCs plus disabled leaked-password protection. Browser end-to-end and mobile device verification remain pending.

## 2026-12-01 — Supabase security advisory remediation (verified)
- Applied `use_invoker_security_for_atomic_question_generator`: `generate_exam_questions_atomic` now runs as `SECURITY INVOKER` using admin RLS, rather than privileged `SECURITY DEFINER`.
- Applied `remove_public_security_definers_with_published_exam_rls`: `my_chapter_performance` and `my_released_answer_keys` now run as `SECURITY INVOKER`. Narrow `review_published_exam_questions` SELECT policy allows an approved student to see their own submitted exam questions only after result publication and exam close; unreleased keys stay controlled by existing answer-key RLS.
- Confirmed all three RPCs have `prosecdef=false`, authenticated access is intentional and anonymous EXECUTE is denied. Administrator question copying + answer keys works under invoker/RLS; student published answer keys, performance and unpublished confidentiality passed rollback-safe SQL tests.
- **Security Advisor:** all three `authenticated_security_definer_function_executable` warnings are cleared. One warning still remains: Supabase Auth **Leaked Password Protection Disabled**. It requires enabling the feature in the project's Auth password-security settings; currently available connector tools do not support Auth settings mutation.
- **Browser QA blocker:** this runtime's live GitHub Pages fetch returned a cache miss. No real Cloud Browser E2E result was claimed. Existing website can be tested in a Work Cloud Browser session; DNS cache miss does not prove the site is down.

## 2026-12-01 — Password-protection limitation and signup hardening
- Supabase official password-security documentation confirms **Leaked Password Protection is available on Pro and above**. The remaining advisor warning cannot be removed through the currently connected Supabase tools, and must not be represented as fixed. Do not silently upgrade or incur billing. Supabase project tier was not disclosed in the project metadata.
- GitHub app.js commit `4ef40b2bdad8c329db18ba90bc5592f9b0e4a6cc` adds a 12-character minimum **for new registration only** with an on-screen explanation; existing users' login length requirements remain unchanged.
- JavaScript syntax check passed; tests for 6/11-character rejection and 12/18-character acceptance passed. Frontend validation is supplementary and **not server-side leaked-password detection**. For robust enforcement, configure server-side minimum password length in Supabase Auth settings (available separately from leaked-password screening).
- Browser E2E remains blocked in this runtime: direct HTTPS fetch of both GitHub Pages and raw.githubusercontent.com failed DNS resolution. This is a testing-environment network issue, not evidence of website downtime. Continue live browser testing in Work mode with browser access.

## 2026-12-01 — Actual live browser tests operational (GitHub Actions)
- Built reproducible Playwright CI browser suite (`qa/browser-smoke.mjs`, `qa/mock-dashboard.mjs`) and workflow. Live GitHub Pages HTTP 200. 360/390 mobile, 768 tablet, 1365 desktop public login layout and no overflow: PASS. Theme persistence: PASS. Client-side weak registration password rejection: PASS. Run 46679270318.
- Mock-role real-UI mobile tests: 14/14 admin and 12/12 student nav sections: PASS, run 46679550784. These are **mock Supabase identities and datasets**, not real login E2E.
- Applied privacy hardening: authenticated screenshots disabled; GitHub Actions secrets scoped only to test step. CI automatically checks pushes and scheduled/dispatch runs.
- Supabase organization verified **Free** plan; Leaked Password Protection is plan-gated (requires Pro+) and is the sole remaining Security Advisor warning. Don't upgrade project without explicit user permission.
- **Pending external prerequisites:** GitHub Actions secrets for dedicated QA admin/student accounts, and isolated real user-file upload/marking E2E; no test account credentials were provided. Account-level password protection cannot be changed via available tools. See `qa/README.md`.

## 2026-12-01 — Automated mock exam/homework E2E on live site added
- GitHub Actions Playwright run 46681301776 **PASS**. New `qa/mock-interactions.mjs` exercises real deployed frontend with isolated fake Supabase APIs for student exam submission, PDF homework file path/upload, admin per-question grading/result publication and admin private signed-URL/feedback flow. Also repeated 4 public viewport, theme, validation and mock-role admin 14/14/student 12/12 navigation tests.
- These are browser UI integration tests, NOT real Supabase Auth/Storage/database E2E; no real records touched.
- GitHub Actions concurrency cancellation, Playwright browser caching and syntax-first checks added; authenticated screenshots disabled. See `qa/README.md`.
- Still requires dedicated approved QA student/admin accounts and GitHub Actions secrets to run true authenticated navigation and file/marking E2E. Free-plan leaked-password protection warning remains open and plan-gated.

## 2026-12-01 — Real anonymous backend security smoke passed
- GitHub-hosted Chromium run 46682257389 SUCCESS. Added `qa/real-anon-security.mjs` performing 8 read-only live API access checks: anonymous keys, submissions, grades, questions, performance and released-key RPC access returned permission denied (42501); both private storage bucket listing requests returned zero objects (non-conclusive without private test fixtures).
- This removes the prior live-browser network blocker for **public and unauthenticated tests** and provides repeatable live anon security checks. Existing real-auth browser E2E remains blocked by missing dedicated QA credentials.
- Supabase organization Free tier: leaked-password protection warning still requires plan feature; client-side 12-char registration check is supplementary, not a server-side enforcement substitute.

## 2026-12-03 — Authentication form and approval UI
- Registration now validates password confirmation and prevents repeat submits while the request is active. Sign-in has a password visibility control. Mobile navigation exposes its expanded state and closes with Escape. Commits f43bcdd and 5f4c0e2.
- Student approvals now has name/username search, status filter, an approval count and confirmation from the saved profile row. Commit 33f5c50. The current approval flag groups pending and suspended accounts.
- Reference Images 2 and 3 were absent from the supplied attachment. Visual comparison requires the two screenshots.

## 2026-12-03 — Real student lifecycle/browser QA verified
- One-time Chromium run [47153665370](https://github.com/x500334-arch/mission-board-exam/actions/runs/47153665370) successfully performed actual test-account signup, blocked-before-approval login, QA-admin approval, real authenticated student login with mobile navigation 13/13, and logout.
- Overall one-time run conclusion **FAIL** because a Playwright cleanup UI status-chip assertion timed out. Direct Supabase SQL independently confirmed the QA profile is `approved=false` (suspended); therefore the account does not retain approved dashboard access.
- Removed one-time provisioning from ongoing CI (to prevent creating more test accounts). Real student navigation and approval gating proven; real file upload, file access and complete graded exam publishing E2E remain separate pending validation.

## 2026-12-03 — Real private uploads and grading verified; publication check corrected
- **REAL PASS:** Student PDF homework upload and submission, admin signed private download and homework feedback; isolated live exam with MCQ + subjective answers and private PDF upload, server-side MCQ = 2, saved subjective grade = 2.5, total = 4.5; unpublished result invisible to student. Evidence: workflow #47160507184, SQL checks.
- **REAL PUBLISH NOT PASSED:** Admin UI `Publish result` returned `Grade all subjective questions before publishing` despite saved grade (a stale client check). `app.js` updated to query persisted grades fresh; deployed browser QA run #47161701161 succeeded, including mocked publication. True real published-result student visibility still requires isolated rerun.
- **CLEANUP VERIFIED:** Both PDFs removed with real Storage API in workflow #47161250468. All temporary QA exam/homework/submission/grade records removed; QA profile suspended; all eight targeted SQL cleanup counters = 0. Temporary admin-only deletion policy removed. One-off scripts are not part of ongoing CI.

## 2026-12-03 — Real result publication: VERIFIED END TO END
- **REAL PASS, not simulated:** GitHub Actions [#47162993980](https://github.com/x500334-arch/mission-board-exam/actions/runs/47162993980) concluded SUCCESS: QA student signup, admin approval, authenticated MCQ+subjective submission, result held private before marking, admin subjective grade persisted, admin published result, and student saw **4.5/5** total plus both saved feedback entries.
- Database independently confirmed `published=true`, `score=4.5`, `mcq_score=2`, subjective grade `2.5`, student `approved=false` after suspension. The isolated QA exam/questions/submission/grades were removed and five cleanup counters all zero; no genuine exam schedule modified.
- The previous stale frontend grade-publication issue is resolved and proven by real browser workflow. Previous real private PDF upload/download, homework grading and server-side score checks also passed; their QA artifacts were already safely removed.
- One-time QA provisioning was removed from scheduled/push CI; regular browser suite continues to run on code changes. Supabase Free-tier leaked-password protection availability remains an unrelated platform warning, and exhaustive cross-user authorization tests are not implied by these workflow checks.

## 2026-12-03 — Installable Android/desktop PWA deployed
- Mission Board Exam now has a `manifest.webmanifest` (standalone mode, scoped launch URL), original Royal Blue icon PNGs at 192px and 512px, a first-party static-shell-only `sw.js`, a safe informational offline page, and `pwa.js` install-prompt wiring. Existing learning/assessment/Supabase code is unchanged.
- **Verified against LIVE deployed GitHub Pages by Chromium:** [Actions run #47172181617](https://github.com/x500334-arch/mission-board-exam/actions/runs/47172181617) completed SUCCESS. Manifest and both real PNG dimensions, worker registration and app scope, static shell cache and absence of private Supabase data in cache all passed. Normal real admin navigation, mobile smoke and existing mock workflows passed too.
- App is installable as a **PWA**, not a signed APK/AAB. Requires internet for authentication, exams and homework; no offline exam/data editing is promised. Install instructions in `PWA_APP.md`.

## 2026-12-04 — Admin can diagnose & safely recover Auth-only students missing from Pending
- Investigated complaint of student ID not appearing in admin pending list. Live Supabase: 6 Auth users, 4 profiles (1 admin and 3 inactive QA students), **2 Auth users without student profiles**. These Auth-only accounts cannot appear in Pending until a profile exists; their ownership is not yet known.
- Added approved-admin-only `admin-profile-recovery` Edge Function and **Students → Missing student profiles → Check accounts** UI. Recovery creates **pending** profile only, never auto-approves; no actual student account was modified.
- Live authenticated admin read-only lookup of both orphan accounts **PASS** and unauthenticated access **HTTP 401**, GitHub browser QA [#47200611727](https://github.com/x500334-arch/mission-board-exam/actions/runs/47200611727) **SUCCESS**. Previous signup 6-character UI validation, mobile app dashboard and other existing smoke checks passed.
- Remaining: identify which missing-profile account (if either) is the user's newly created ID; admin must recognize account and enter correct name/board/medium before recovery; click Approve as separate step. Real recovery mutation not executed on genuine users. Supabase leaked-password protection warning still exists.

## December 4 release spot check
- Live signup confirmed six-character minimum. Deployed account-auth v2 also checks six. Registration form bounds aligned in 530377fcd4af5e238f9c621f179aaec6bbb29f6f.
- Two legacy Auth accounts lack profiles. The user's account must be matched by its registration username or recognized legacy account in the private admin recovery view before any recovery.

## December 4 — release follow-up
Release verification checked main 460b208. Existing live browser QA run 47202229890 passed and skips real student navigation because student test secrets are absent. Android debug APK run 47198575314 passed, including artifact upload. Both jobs were requested to rerun. Physical device verification remains open.

## Approved student release regression
Real Supabase isolated approved-student backend QA passed login, fixture access, homework submission, exam attempt, automatic grading, duplicate prevention, unpublished results and cleanup. Browser student UI and authenticated result publication remain open. Live Pages CI 47202851471 succeeded. Fresh debug APK artifact 15771633440 verified in Actions metadata.

## Release verification follow-up
Verified live Pages assets match main 658efdc and browser QA 47204581191 succeeded. Real two-student profile and homework isolation passed with cleanup. Actual student browser navigation, fresh authenticated publication, private files and wider isolation remain open. Debug APK rebuild and artifact verified.
