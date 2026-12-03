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

## 2026-12-01 — Implementation verification (not browser E2E)
- PASS: `app.js` JavaScript parses after implementation; GitHub commit `27ddd00ccbb6d1d5ad0456b9d33dafdece856062` confirmed by re-fetch.
- PASS: `exam_question_grades` admin and student-published-result RLS policies exist.
- PASS: `exam-answer-sheets` bucket is private with 10 MiB size limit and allowed MIME PDF/JPEG/PNG; upload and private-read policies exist.
- PASS: no pre-existing submissions, grades or uploads modified (all counts 0).
- NOT TESTED: actual student answer sheet upload; admin signed URL opening; grading scores update; result publication; mobile layout.
- For Cloud Browser agent: use isolated approved student and a newly created isolated open exam. Check upload validation, full grading and hidden unpublished results. Do not alter Demo Test 01 or disclose student data.

## 2026-12-01 — Database grading rollback tests

The development chat ran actual SQL verification inside explicit transactions followed by ROLLBACK. These tests used a temporary exam, MCQ and subjective questions, and an existing approved admin identity as a simulated submitter. **They are database logic tests, not authenticated student-browser tests.**

| Test | Outcome |
|---|---|
| Correct MCQ answer earns 2 marks | PASS |
| Wrong MCQ answer earns 0 marks | PASS |
| Submission-provided fake score and published flag overwritten | PASS |
| Subjective grade of 2.5 increases total to 4.5 | PASS |
| Subjective grade above question maximum blocked | PASS |
| Manually lowering total below MCQ score blocked | PASS |
| Manually marking an MCQ as subjective blocked | PASS |
| Subjective grade update recalculates total | PASS |
| Subjective grade delete recalculates total | PASS |
| All test-created records rolled back | PASS |
| GitHub app.js syntax check via JavaScript parser | PASS |
| Private upload, signed URL, subjective grading UI wiring exists | PASS (static only) |

Post-test record counts: 1 existing exam, 4 existing questions, 0 exam submissions, 0 question grades, 0 answer-sheet uploads; existing records unchanged.

**Not tested:** actual authenticated student role/RLS, real PDF/photo upload and signed URL retrieval, admin/student E2E browser workflows, mobile layout, exam deadline handling on unstable connections. Security advisor still reports leaked-password protection disabled; this is a project Auth setting, not a code failure.

## 2026-12-01 — Authorization regression tests (read/write impersonation in rollback transaction)
- PASS: simulated authenticated identity without profile/approval was not admin or approved.
- PASS: this identity saw zero answer keys, exam submissions or subjective grades via RLS.
- PASS: this identity's attempt to insert a fake published exam submission was rejected.
- PASS: anonymous role denied SELECT privilege on exam answer keys and exam submissions; direct attempt produced permission denied, then a handled permission test passed.
- Existing database records unchanged: all tests used explicit rollback or denied operations.
- Scope: direct database authorization tests. Does **not** replace an actual approved student sign-in, real object upload, signed URL and admin grading browser test.
- Public live URL fetch from this chat could not be confirmed (fetch cache miss); prior Cloud Browser admin smoke tests remain valid only for the version tested then.

## 2026-12-01 — Targeted navigation and mobile retest

- **PASS — Admin navigation (14/14):** Cloud Browser opened the live site with an existing admin session. Clicked Students, Subjects, Add resource, Lecture, Notes, Question Bank, Board Paper, Study Plan, Announcement, Homework, Class, Exams, Results and Doubts. Each matching visible heading was observed, including Scheduled Tests for Exams. This verifies page rendering, not submission or editing workflows.
- **BLOCKED — Mobile viewport:** Cloud Browser was available, but its exposed browser API did not provide a viewport resize/device emulation operation. Observed desktop viewport: 1363 × 936 CSS pixels; document width 1363 pixels on the final Doubts page. No mobile layout PASS claimed.
- No application code, student records, database schema or exam schedules modified.

## 2026-12-01 — Remaining-feature database tests (new)
- **PASS** — Atomic generator copied 2 MCQs plus 2 matching protected answer keys from source exam into a temporary draft.
- **PASS** — Insufficient subjective question bank raised an error; no partial inserts occurred.
- **PASS** — Generator refused to edit a published exam and refused unauthorized authenticated user.
- **PASS** — An attempted answer-key release before exam close was rejected by a database trigger.
- **PASS** — Released-answer-key RPC returned no keys until approved admin release after exam end AND published result.
- **PASS** — Correct released answer appeared after release for the simulated approved identity.
- **PASS** — Published chapter performance calculation returned 100% on an isolated full-score exam.
- **PASS** — An unapproved authenticated identity received no released answer keys or chapter-performance results.
- **PASS** — Homework ownership validation accepted own storage path and rejected a different owner's path.
- **PASS** — `exam-answer-sheets` and `homework-files` buckets remained non-public with PDF/JPEG/PNG MIME allowlist and 10 MiB max.
- **PASS (static only)** — Latest `app.js` passed JavaScript syntax compilation after the feature additions.
- **Data preservation:** all SQL test records rolled back. Final recorded counts: 1 exam, 4 questions, 0 resources, 0 submissions, 0 homework, 0 stored files.
- **NOT TESTED** — Real student Cloud Browser uploads, signed URL rendering, admin marks feedback and publication, responsive mobile interface, unreliable network timed submission. Do not mark these PASS without an actual observed browser run.

## 2026-12-01 — Post-implementation independent verification

- **PASS (source):** Latest GitHub `app.js` fetched directly and parsed with the JavaScript compiler; no syntax errors. Verified atomic-generator RPC call, admin key-release UI control, secure released-key RPC usage, homework file-upload code path, performance RPC, and 75-day planner code are present. This is static code verification, **not** browser behavior.
- **PASS (executed JavaScript):** Executed the actual `renderStudyPlanner` function extracted from latest `app.js`. It produced exactly 75 day rows, with day 1 on 1 December, day 75 on 13 February, 45 learn rows, 15 revision rows, and 15 practice-test rows.
- **PASS (database):** Live Supabase contains 1 existing demo exam, 4 questions, 4 answer keys, 0 exam submissions, 0 homework submissions and 0 uploaded files. The demo exam schedule was unchanged (2 December 2026, 17:00–17:30 IST) and its answer key remains unreleased.
- **PASS (bucket configuration):** `exam-answer-sheets` and `homework-files` buckets remain private with 10 MiB size limits.
- **PASS (responsive CSS presence only):** `style.css` contains a mobile breakpoint at 600px, and a two-column navigation grid breakpoint at 480px. Actual mobile rendering remains **NOT TESTED**.
- **BLOCKED (independent live page fetch):** Public site fetch failed due to external cache/network resolution, so no new live browser test was performed in this verification.
- **Outstanding:** Approved student browser test, actual uploads and signed URLs, exam submission, admin marking, publication visibility, mobile rendering and Auth leaked-password protection setting. Earlier Cloud Browser admin navigation results are only externally reported in this file.

## 2026-12-01 — Approved student role and publication lifecycle regression (database)
**New test:** Unlike the previous unapproved-identity tests, this rollback-safe test temporarily changed the existing approved admin profile's role to `student` *inside a transaction only*, switched the PostgreSQL role to `authenticated`, and checked real student RLS/authorization paths. It used a newly created temporary exam, question, answer key and submission; every record and the temporary role change were rolled back.

- **PASS:** A simulated approved student did not retain administrator permissions.
- **PASS:** Unpublished own exam submission was invisible to the student.
- **PASS:** Direct access to unreleased exam answer keys yielded no rows.
- **PASS:** Once the admin published the test result, the approved student could read their own 2-mark score.
- **PASS:** Released-key RPC showed no key before admin release.
- **PASS:** After exam closing and admin key release, the student could retrieve the authorized answer key.
- **PASS:** Student's published chapter performance showed 100% for the isolated perfect-score test.
- **PASS:** Transaction rollback preserved existing admin role, Demo Test 01 and other database records.
- **NOT TESTED:** End-to-end browser sign-in using a separate student account; real file upload, signed link, mobile viewport, or network failure during timed submission.
- **Limitation:** This directly tests Postgres roles/RLS and RPC behavior, not the entire Supabase Auth login or browser UI.

## 2026-12-01 — Fresh approved-student homework and storage RLS tests

**Method:** SQL tests using a temporary published/draft homework resource, temporary open/future exam, and the approved account temporarily switched to a real PostgreSQL `authenticated` student context. All operations ran inside explicit `BEGIN … ROLLBACK`; no persistent changes to accounts, exams, homework, student data or storage objects.

| Test | Result | Verified outcome |
|---|---|---|
| Published homework visibility | PASS | Approved student could SELECT published homework |
| Draft homework secrecy | PASS | Student could not SELECT unpublished homework |
| Student homework submission | PASS | Student inserted own text answer plus owned private file reference |
| Student cannot submit draft homework | PASS | Attempt rejected |
| Student cannot change grades | PASS | Marks remained unchanged |
| Admin grading → student feedback | PASS | Admin marked submission and student then read marks/feedback |
| Own homework storage object path | PASS | Student could insert/read own metadata object in published homework |
| Other student's homework path | PASS | Attempt rejected |
| Unpublished homework storage path | PASS | Attempt rejected |
| Own open exam answer-sheet storage path | PASS | Student could insert/read own metadata object during an open exam |
| Other student's exam storage path | PASS | Attempt rejected |
| Future exam file upload path | PASS | Attempt rejected |

**Scope qualification:** Storage-object metadata inserts test PostgreSQL storage RLS, **not** actual browser file bytes, storage upload API, MIME enforcement or signed URL delivery. Browser access was unavailable in this environment: public site DNS/cached fetch could not be resolved, so no new live browser test was performed. Real student-browser E2E, private signed links and responsive mobile rendering remain unverified.

## 2026-12-01 — Fresh timed-exam submission regression (PostgreSQL authenticated student role)

- **PASS:** Approved student could submit once to an approved, currently-open isolated exam.
- **PASS:** The private grading trigger calculated 2 points for the correct MCQ.
- **PASS:** Forged client score (999), MCQ score (999), published=true and injected feedback were overwritten by the server.
- **PASS:** Duplicate submission to the same exam was rejected.
- **PASS:** Submission to a future exam was rejected.
- **PASS:** Submission to an already closed exam was rejected.
- **PASS:** Submission to an unapproved/draft exam was rejected.
- **PASS:** Temporary tests ran in a single SQL transaction and were rolled back, including the temporary student role assignment.
- **Scope:** Database-level simulation using PostgreSQL `authenticated` role; **not** a real Supabase Auth browser login, timed auto-submit or network recovery test.
- **Browser blocker:** This environment has Chromium/Playwright installed but the live GitHub Pages hostname failed DNS resolution. Direct page fetch could not succeed, so **no new live mobile or browser tests** were claimed.

## 2026-12-01 — Fresh regression: incomplete subjective grading publication
- **FAIL FOUND and fixed:** A direct admin database UPDATE could publish a result with one of two subjective questions ungraded. The frontend contained a completeness check, but the database trigger did not enforce it. Reproduced in an isolated SQL transaction and rolled back.
- **Fix applied:** Supabase migration `block_publishing_incompletely_graded_exams` adds server-side subjective-grade completeness validation to `private.protect_exam_grade()` before changing `published` from false to true.
- **PASS after fix:** Publishing with only one of two subjective questions graded was rejected; rejected change did not persist.
- **PASS after fix:** After both subjective questions received grades (2 and 3.5 marks) and a 2-mark correct MCQ, publication succeeded with total 7.5 marks.
- **Data preservation:** Test exam, questions, keys, grades, submission and publication were rolled back; original Demo Test 01 unchanged.
- **Live browser still BLOCKED:** Direct HTTP attempt to GitHub Pages failed DNS resolution in this environment. No new real browser navigation/mobile tests can be claimed here.

## 2026-12-01 — New bug discovery and database fix: total score bypass
- **FAIL REPRODUCED (before fix):** With a temporary subjective question carrying 5 marks but **no saved question-level grade**, a direct administrator UPDATE could set final score to 5. The database previously checked only lower/upper marks limits, not whether the score was justified by saved per-question grades.
- **FIX APPLIED:** Supabase migration `enforce_total_score_matches_question_grades` changes `private.protect_exam_grade()` to require `score = mcq_score + SUM(exam_question_grades.marks)` on every UPDATE. Frontend grading remains question-wise.
- **PASS AFTER FIX:** Direct manipulated total was rejected.
- **PASS AFTER FIX:** Saving a subjective grade of 3 alongside a 2-mark MCQ recalculated the total to 5.
- **PASS AFTER FIX:** Fully graded result was published with feedback.
- **PASS AFTER FIX:** Updating the subjective grade from 3 to 4 updated total to 6; deleting the grade returned total to 2.
- **Data protection:** All temporary test records rolled back. No existing submissions or exam schedules were changed.
- **Browser:** Independent web fetch of GitHub Pages returned cache miss, not evidence of app downtime. No live browser E2E tests performed in this round.

## 2026-12-01 — Critical published-result regrading lifecycle regression

- **BUG FOUND (database reproduction):** A fully graded result remained `published=true` after its only required subjective question grade was deleted, making the publicly visible result incomplete. Reproduced with an isolated temporary exam/grade in an explicit rollback transaction.
- **FIX APPLIED:** Supabase migration `unpublish_result_if_subjective_grade_removed` updates the server-side question-grade recalculation trigger: when any required subjective question is ungraded, the related result automatically becomes unpublished while the score recalculates.
- **PASS AFTER FIX:** Fully graded subjective result published normally.
- **PASS AFTER FIX:** Deleting its only required subjective grade set total marks back to 0 and set `published=false` automatically.
- **PASS AFTER FIX:** Admin attempt to republish before regrading was rejected.
- **PASS AFTER FIX:** Restoring the grade (3 marks) allowed admin to publish again with correct marks.
- **Data preservation:** All test records were rolled back; post-test counts: one existing exam, four questions, zero submissions, zero subjective grades, one approved admin, zero uploaded files.
- **Browser blocker:** Live GitHub Pages access failed DNS resolution from the testing runtime. These are database tests, not live E2E tests. Mobile viewport, actual student login and files remain NOT TESTED.
- **Supabase security advisor outstanding:** 3 deliberately exposed authenticated security-definer RPCs require further security review, and leaked-password protection remains disabled. Do not mark project production-ready.

## 2026-12-01 — Verified remediation of SECURITY DEFINER advisory (new)
- **PASS:** Re-ran the atomic generator using `SECURITY INVOKER` in a real PostgreSQL authenticated admin context; it generated two MCQs and two matching protected answer keys in a rollback-only transaction.
- **PASS:** Switched student result and released-key RPCs to `SECURITY INVOKER` with a narrow policy permitting review of the student's own published exam questions only after the exam closed. Authenticated approved student retrieved one authorized released key and a 100% published test score.
- **PASS:** Unpublished results and associated closed-exam questions stayed hidden from student.
- **PASS:** A non-admin student could not call the privileged question generator successfully.
- **PASS:** Supabase advisor now reports **zero authenticated-callable SECURITY DEFINER warnings**; all three public app RPCs have `prosecdef=false`. Anonymous EXECUTE remains denied.
- **PASS:** Database records preserved; counts after rollback: 1 exam, 4 questions, 4 keys, 0 submissions, 0 grades, 1 approved admin, 0 uploaded files.
- **NOT RESOLVED:** The only current Supabase security advisor warning is Auth leaked-password protection disabled. Available connector actions cannot update that Auth configuration.
- **NOT TESTED:** Actual student browser login, mobile UI, physical PDF/image upload and signed URL access. GitHub Pages public fetch returned a cache miss from this environment.

## 2026-12-01 — Remaining Auth security warning investigation
- **Verified official docs:** Supabase Leaked Password Protection is available only on **Pro and above**; account plan/tier was not confirmed. No connected tool supports toggling the project Auth password protection configuration. The advisor warning remains **OPEN**, not fixed.
- **PASS (code tests):** New registration checks for at least 12 characters, without changing the existing 6-character login field validation. Actual `registrationPasswordError` function tested: 6 and 11 characters rejected, 12 and 18 accepted; latest JavaScript compiled successfully. GitHub commit `4ef40b2bdad8c329db18ba90bc5592f9b0e4a6cc`.
- **Limitation:** The new 12-character check is client-side and not a replacement for server-enforced minimum length or breached-password screening. Real signup and Supabase Auth password policy remain unverified.
- **Browser blocker reconfirmed:** HTTPS DNS resolution failed for GitHub Pages and raw.githubusercontent.com from the container; web open of GitHub Pages returned cache miss. Live browser E2E/mobile remain NOT TESTED in this environment.

## 2026-12-01 — Actual GitHub-hosted Chromium QA succeeded, pending scope clarified

**New QA implementation:** Added `qa/browser-smoke.mjs`, `qa/mock-dashboard.mjs`, `.github/workflows/browser-qa.yml` and `qa/README.md`. GitHub-hosted Chromium successfully fetched the **real live GitHub Pages URL** (HTTP 200) even though the local container DNS could not resolve the hostname.

**Verified live public browser PASS:** GitHub Actions run [46679270318](https://github.com/x500334-arch/mission-board-exam/actions/runs/46679270318) showed 360px mobile, 390px mobile, 768px tablet, and 1365px desktop login screens with no horizontal overflow; dark mode + reload persistence passed; 11-character new-registration password rejected by the live client UI. Playwright screenshots were uploaded as an artifact. Public login-only viewport coverage is now **PASS**, not blocked.

**Verified mock-role UI PASS:** GitHub Actions run [46679550784](https://github.com/x500334-arch/mission-board-exam/actions/runs/46679550784) also passed mock-authenticated admin navigation **14/14** and mock-authenticated student navigation **12/12** on 390px mobile with correct headings, no errors, and no overflow. Mock data is injected in the real served page. This is NOT actual Supabase Auth or database access.

**Security hardening of browser tests:** Restricted QA secrets to browser-test step rather than npm installation, and removed screenshots of authenticated dashboards so student PII is never stored in public CI artifacts. Captured screenshots are limited to public pages and fake-data mock UI. Workflow runs automatically on pushes and supports manually triggered tests; admin/student *real-auth read-only navigation* runs only when corresponding GitHub Actions secrets have been configured.

**Still NOT TESTED:** Authenticated student/admin browser navigation with live identities (CI logs show both skipped: missing `QA_ADMIN_EMAIL/PASSWORD` and `QA_STUDENT_EMAIL/PASSWORD` secrets); real email verification, PDF/photo uploads through Storage API, signed URL download, exam answer submit, admin grading, result publication via browser and unreliable-network exam deadline.

**Remaining Auth warning:** Supabase organization `mission-board-exam` was verified as `tier_free`. `Leaked Password Protection` is not available on the Free plan and remains the **only Security Advisor warning**. No billing upgrade or authentication-provider settings were changed. Client-side 12-character registration policy is not server-side protection.

**Data preservation:** Counts verified: 1 exam, 4 questions, 0 submissions, 0 uploaded files, 1 approved admin. No QA records persisted. Setup details: [qa/README.md](qa/README.md).

## 2026-12-01 — Extended GitHub Actions real-browser + mocked-API interaction verification
- **Source of observed results:** GitHub Actions Chromium workflow run [46681301776](https://github.com/x500334-arch/mission-board-exam/actions/runs/46681301776) completed successfully, with browser logs and screenshots. Its JS syntax check, browser setup, live public smoke tests, mocked role navigation, and new mock interaction tests all passed.
- **PASS (real deployed site, unauthenticated):** HTTP 200 and no horizontal overflow at 360/390px mobile, 768px tablet, and 1365px desktop; theme toggle/persistence; client-side registration password length rejection.
- **PASS (real frontend, mocked auth/data, 390px):** All admin navigation sections 14/14 and student navigation 12/12, correct section headings.
- **PASS (real frontend, mocked APIs):** Student clicked through exam, submitted mock MCQ + subjective answer, and expected mock submission payload was captured.
- **PASS (real frontend, mocked APIs):** Student attached a fake PDF to homework; frontend invoked mock private storage upload with expected owner path and saved mock file reference.
- **PASS (real frontend, mocked APIs):** Admin entered subjective question marks, saved feedback and published a mock submission.
- **PASS (real frontend, mocked APIs):** Admin requested a private homework signed URL and saved mock homework marks/feedback.
- **Privacy:** No real student file, exam record, registration or credential was used. Authenticated dashboard screenshots are intentionally disabled.
- **Test infrastructure optimized:** Workflow added branch-level concurrency cancellation, browser binary caching, and JS syntax verification before downloading Playwright.
- **REAL-AUTH E2E STILL SKIPPED:** GitHub Actions lacks `QA_ADMIN_EMAIL`, `QA_ADMIN_PASSWORD`, `QA_STUDENT_EMAIL`, `QA_STUDENT_PASSWORD` secrets. Email verification, actual Storage upload/download, true Auth/RLS navigation and database-backed exam grading/publication through the browser remain NOT TESTED.
- **Auth security warning remains:** Supabase org is Free tier; leaked-password protection is not available there. Client-only password length checks do not replace server-side Auth policy.

## 2026-12-01 — Real anonymous Supabase API access verified by GitHub-hosted Chromium
- **PASS (real live API, not mocked):** [GitHub Actions run 46682257389](https://github.com/x500334-arch/mission-board-exam/actions/runs/46682257389) ran new `qa/real-anon-security.mjs` against the deployed website's actual Supabase project with no authenticated session. Run concluded SUCCESS.
- **PASS:** Anonymous direct SELECT of `exam_keys`, `exam_submissions`, `exam_question_grades` and `exam_questions` each returned PostgreSQL permission-denied code `42501`; no privileged exam data was returned.
- **PASS:** Anonymous calls to student `my_chapter_performance` and `my_released_answer_keys` RPCs each returned `42501`; no protected student data returned.
- **OBSERVED (not complete proof of protection):** Anonymous listings of both private buckets `exam-answer-sheets` and `homework-files` returned zero objects and no error. With zero stored objects, this only proves no enumeration at test time; a known private-object download and signed URL authorization still require a real QA file and approved test identities.
- **Scope:** Eight read-only checks through real Supabase API. No test accounts, real files, exam submissions or grading records created. Existing mock browser and public responsive tests also passed in the same run.
- **Remaining:** Approved admin/student end-to-end Auth and actual upload/signed URL/grade/publication workflow cannot be verified without isolated QA accounts and credentials configured as GitHub Actions Secrets. Supabase Free-tier leaked-password protection remains unavailable; existing advisor warning is not cleared.

## 2026-12-03 — Authentication form and approval UI
- PASS — Cloud Browser opened the deployed redesigned admin workspace using the existing session. Clicked all 15 sidebar sections and verified each matching visible page heading. Desktop Students page measured 1363 CSS px for both viewport and document width.
- PASS — JavaScript syntax checks for the form, mobile navigation and approval roster commits.
- VERIFIED CONFIGURATION — Active account-auth Edge Function with server-side 12-character signup check, student/pending defaults and signup rate-limit call. Live database has a unique lower(username) index and private exam-answer-sheets and homework-files buckets.
- PENDING — Fresh Cloud Browser reload still lacked the new student search marker. Latest commit deployment, mobile width matrix, real username signup/login, approvals and file workflows await verification. Existing admin navigation evidence applies to the deployed build observed during the run.

## 2026-12-03 — One-time REAL student signup/approval/login/mobile dashboard check
- [GitHub Actions run 47153665370](https://github.com/x500334-arch/mission-board-exam/actions/runs/47153665370) executed Playwright against the **real GitHub Pages UI, live Supabase Edge Function, Auth and profile database** using a freshly generated isolated QA student. This was not a mocked role test.
- **Observed PASS:** New QA student registration completed; prior to admin approval, login displayed `Waiting for admin approval` and did not grant dashboard access; existing QA admin approved the account via live Students interface; student then logged in and navigated **13/13** mobile dashboard sections without detected page errors; student sign-out returned to login screen. Actual credentials were randomly generated in CI memory and were not logged or committed.
- **Cleanup validation caveat:** UI automation waited for a status chip after clicking Suspend and timed out, causing the overall workflow to report **FAIL**. A subsequent direct read-only SQL check of the unique QA profile found `approved=false`, confirming the generated account **is suspended**. Therefore the **real student E2E steps passed**, but that CI run is not marked green; the last cleanup UI assertion failed.
- The QA Auth account and student profile remain as a suspended testing fixture. No real coursework, real student submissions or exams were altered. The one-off auto-provisioning step has been removed from recurring GitHub Actions runs; repeat QA-account creation is not scheduled.
- This proves actual signup, approval gating, real student authentication, dashboard navigation and logout. **It does not** prove real graded exam submission or a real private file upload/download in Supabase Storage; these still need separate safely isolated tests.

## 2026-12-03 — ACTUAL live exam submission and private Storage verification (isolated QA account)
- **Observed real-browser run:** [GitHub Actions #47160507184](https://github.com/x500334-arch/mission-board-exam/actions/runs/47160507184), overall **FAIL** because real result publication through admin UI was stopped by the frontend's stale subjective-grade check. All preceding observed real workflows below passed.
- **PASS (real backend):** QA account registration, admin approval, live student authentication; PDF homework file upload to actual private `homework-files` Storage bucket; homework submission persisted; admin obtained a signed URL, successfully downloaded PDF contents and recorded homework marks/feedback.
- **PASS (real backend):** Student opened an isolated published QA exam (2-mark MCQ + 3-mark subjective), answered both, uploaded a second PDF to actual `exam-answer-sheets` private bucket and submitted once. Correct MCQ auto-score **2**, admin saved subjective grade **2.5**, database computed **4.5** total. Student was unable to view unpublished result. Admin successfully obtained a signed URL and downloaded the actual exam PDF.
- **FAIL (specific real admin UI behavior):** Admin pressed `Publish result` shortly after saving subjective marks, and the frontend reported `Grade all subjective questions before publishing`, even though real database independently confirmed that the subjective grade was persisted and total score was 4.5. The test run did NOT verify a completed real publication/student-visible result. This must not be marked as a real E2E PASS.
- **Fix implemented:** `app.js` now fetches the **latest persisted question grades** before allowing a publish request instead of relying on a potentially stale in-memory snapshot. [Workflow #47161701161](https://github.com/x500334-arch/mission-board-exam/actions/runs/47161701161) successfully passed deployed public smoke, actual admin navigation, mocked result publication and live anonymous-access checks after this code change. A **post-fix real publish+student visibility re-test** is still outstanding.
- **Cleanup verified:** Both temporary QA PDFs were removed using the actual Supabase Storage API (successful [workflow #47161250468](https://github.com/x500334-arch/mission-board-exam/actions/runs/47161250468)); exam, questions, answer keys, homework, submission, grade and temporary resource records were removed through safely scoped SQL. The QA account is suspended. A subsequent independent read-only SQL check confirmed **zero** matching QA exams/resources/submissions/grades/homework/files/approved QA users. Temporary admin Storage delete RLS policy was also removed after cleanup (zero matching policies).
- **Safety:** Existing exam schedules and genuine student records were not altered. No real QA credentials entered reports or committed to repository. One-off live account-creation and cleanup scripts were removed from recurring CI after use.

## 2026-12-03 — FINAL REAL result-publication E2E verified ✅
- **Actual GitHub-hosted Chromium evidence:** [Workflow #47162993980](https://github.com/x500334-arch/mission-board-exam/actions/runs/47162993980) completed **SUCCESS**. It executed a one-time Playwright scenario against the deployed GitHub Pages frontend and actual Supabase Auth/DB, using an isolated newly registered QA student and QA-only scheduled exam. **This was not mocked data.**
- **PASS:** Student registered, admin approved the temporary student, and the student authenticated. Student submitted a real MCQ + subjective exam and confirmed the unpublished result was hidden before grading.
- **PASS:** Admin graded the subjective question **2.5/3**, reloaded Results to verify the grade was truly persisted, clicked **Publish result** without error, and student navigated to Results and saw the actual published test result, total **4.5/5** (MCQ **2/2** + subjective **2.5/3**), general feedback and subjective feedback.
- **Database verification:** Query of the real QA submission confirmed `published=true`, `score=4.5`, `mcq_score=2`, a persisted subjective grade `marks=2.5`, and the QA profile `approved=false` after admin suspended it.
- **Verified cleanup:** QA-only exam ID 29, its questions/keys, submissions and grades deleted in guarded SQL transaction. Independent final cleanup query showed `qa_exams_left=0`, `qa_submissions_left=0`, `qa_grades_left=0`, `qa_questions_left=0`, `qa_approved_students_left=0`. Storage held no QA files. Real existing schedules were not modified. Suspended test Auth account/profile remain as inactive QA identity.
- **CI safety:** The one-time account-creation test was removed from the recurring QA workflow and its standalone source file deleted after completion; normal non-mutating browser smoke and mocked tests remain. Earlier stale client grade-publication check fix in `app.js` is now verified **by a real published-result E2E**.

## 2026-12-03 — Live PWA installation assets verified
- **PASS:** GitHub Actions [#47172181617](https://github.com/x500334-arch/mission-board-exam/actions/runs/47172181617) executed `qa/pwa-smoke.mjs` against the deployed GitHub Pages URL. Verified manifest standalone mode, HTTPS, icon-192 PNG (192×192, HTTP 200), icon-512 PNG (512×512, HTTP 200), service worker scoped to `/mission-board-exam/`, app shell cached, app install button exists, and **no Supabase API or private data URLs are cached**.
- Existing public responsive login, dark theme, real authenticated admin navigation and mocked student workflow checks also passed. Browser-level actual install tap on user's device, native APK creation and app-store submission are **not** part of this verification.

## 2026-12-04 — Pending student missing: real database root cause and admin recovery verified
- **Database check:** 6 total Supabase Auth users but only 4 `public.profiles` (1 approved admin, 3 suspended QA test students). **2 older Auth users had no profile** (created Dec 1 and Dec 2); such users cannot show on Admin → Students → Pending. No new normal username-based student profile was observed. Account ownership of these two unlinked users has **not** been established; do not automatically assign them to a specific person.
- **Fix deployed:** New **`admin-profile-recovery`** Supabase Edge Function verifies the caller's Supabase JWT, checks an approved admin profile via service-side DB, lists only Auth accounts missing profiles, and can create a pending `role=student, approved=false` profile after admin enters name, board and language. Nothing is approved or changed merely by listing. This allows admin to identify and recover a legitimate Auth-only signup without unauthorized elevation. **The mutation/recovery button has NOT been run on genuine accounts**, to avoid modifying user data without confirmation.
- **Admin UI:** Students section now contains **Missing student profiles → Check accounts**, with explicit Create pending profile control; existing Pending approval, Refresh list and Approve controls remain.
- **Live proof:** [Actions run #47200611727](https://github.com/x500334-arch/mission-board-exam/actions/runs/47200611727) **SUCCESS**. Actual logged-in admin accessed real orphan-account list and received **2 accounts**. Real unauthenticated POST to this privileged endpoint rejected with **HTTP 401**. Existing admin navigation, desktop/mobile layouts, registration validation, mock student/admin flows, anonymous Supabase API checks and PWA asset tests passed.
- **Security advisories:** The rate-limit table `public.auth_signup_quota` has RLS but no direct policies (informational, expected for restricted quota table); Supabase Auth **Leaked Password Protection Disabled** remains a warning. See https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection . Do not claim a complete security audit.
- **Not yet proven:** Which unlinked Auth account belongs to user's newly created student ID, successful manual profile recovery for a confirmed genuine user, and a fresh device-side student signup demonstration after the UI fix. Existing genuine records and exam schedules unchanged.

## December 4 release spot check
- Cloud Browser PASS: live Sign up opened, password minimum is six, confirmation field exists, and the old 12-character hint is absent. No signup submitted in this check.
- Supabase aggregate check: two legacy Auth accounts lack profiles and zero username-flow accounts lack profiles. Three students have approval disabled and one is approved. These counts do not establish ownership.
- GitHub Actions run 47200611727 browser job passed. The later validation-alignment patch received a JavaScript syntax check. Its live deployment and isolated approval cycle are pending.

## December 4 — release follow-up
Live database recheck: two legacy Auth users without profiles, zero username-flow Auth users without profiles. No identity inferred or modified. Run 47202229890 verified public responsive pages, theme, real admin navigation and recovery listing, plus mocked student UI. Real student navigation was skipped for missing secrets. Android run 47198575314 verified the debug APK and uploaded unexpired artifact 15769074592. Fresh reruns requested for both jobs. Build verification does not establish physical-device behavior.

## Approved student release regression
Real production API QA with a new disposable account: signup HTTP 201, pending profile verified, pending login yielded no resources/results, isolated profile approved through SQL, real approved username login HTTP 200, published homework and exam/question reads succeeded, homework and MCQ submissions HTTP 201, duplicate exam submission HTTP 409 (23505), stored score and MCQ score both 2/2, unpublished result hidden after submission. Direct publication without an admin session was rejected by the grading guard. Cleanup verified zero remaining QA Auth users, profiles, exams and homework fixtures. Local Chromium could not launch, so fresh student UI navigation and result publication were not verified. Live Pages browser CI run 47202851471 passed its configured checks. Android rebuild 47198575314 passed with artifact 15771633440. Physical Android use untested.

## Release verification follow-up
PASS: Live Pages index.html, style.css and versioned app.js Git blob hashes matched main 658efdc. Actions 47204581191 passed configured browser QA: real admin read-only, public responsive screens, and mocked student 13/13 and mobile navigation. Real student browser skipped in CI. Local Chromium binary missing and Playwright download returned HTTP 403. PASS: two disposable approved Supabase students saw only their own profiles and the peer could not read the owner's test homework submission. SQL verified zero remaining test Auth users, profiles, homework fixtures and submissions. Publication and private upload/download were not rerun, and result/file cross-student isolation is still open. Debug APK artifact 15771633440 exists and the Android rebuild passed; physical-device testing open.
