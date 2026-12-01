# Mission Board Exam — QA setup and honest completion status

The automated browser workflow is at [Actions → browser QA](https://github.com/x500334-arch/mission-board-exam/actions/workflows/browser-qa.yml). It runs on pushes to `main`, on manual dispatch and once per week. It tests the **real deployed GitHub Pages site** in headless Chromium, captures **public/mock-only screenshots** as temporary artifacts, and checks:

- HTTP 200, login UI, password registration rejection, horizontal overflow at 360px/390px mobiles, 768px tablet and 1365px desktop.
- Dark-mode toggle and persistence.
- **Mock-data UI tests**, completely isolated from Supabase: all 14 admin and all 12 student navigation tabs at 390px.
- Optional **read-only, real-auth** navigation tests, if GitHub secrets are configured.

## Enable real authenticated browser checks

Create dedicated, approved, low-privilege *QA* student credentials and an appropriate QA admin login if your project permits that. **Never share credentials in source code or chat.** In the GitHub repo open Settings → Secrets and variables → Actions → New repository secret. Add:

| Name | Value |
|---|---|
| `QA_ADMIN_EMAIL` | Authorized QA admin email |
| `QA_ADMIN_PASSWORD` | Corresponding QA admin password |
| `QA_STUDENT_EMAIL` | Approved QA student email |
| `QA_STUDENT_PASSWORD` | Corresponding QA student password |

Re-run via Actions → Mission Board Exam — browser QA → Run workflow. Only browser smoke navigation runs under these credentials: no real submissions, database changes or file uploads. GitHub Secrets are passed only into the browser step (not npm installation). Screenshots of authenticated dashboards are deliberately disabled to avoid exposing private student records.

## Still needs human-supervised E2E

With dedicated QA accounts, safely test in a separate environment or isolated records: actual signed-in student exam attempt, private PDF/photo upload and signed file viewing, admin question grading/result publication, and email verification. The automated browser suite **does not** claim these features passed. Keep existing real exams and students unchanged.

## Supabase security warning (current project is Free plan)

The organization was verified as **Free**. Supabase's `Leaked Password Protection` requires a paid tier, so the remaining security advisor warning cannot be cleared on Free by the available tools. Don't attempt billing changes just to clear the report. Alternatives: use strong, unique passphrases, encourage a password manager, and configure a **server-side** minimum password length in Supabase Authentication password settings. The web app currently checks 12 characters for **new registration client-side only**, not as a server-enforced rule. Existing logins are unchanged.

## QA evidence and scope

- First successful public live Chromium run: [GitHub Actions run 46679270318](https://github.com/x500334-arch/mission-board-exam/actions/runs/46679270318) (public mobile/desktop checks passed; authenticated role checks skipped due to missing secrets).
- Success including mock admin/student UI: [GitHub Actions run 46679550784](https://github.com/x500334-arch/mission-board-exam/actions/runs/46679550784) (admin 14/14, student 12/12, MOCKED authentication and data; public real site checks passed).
- Database RLS and grading rollback tests: [TEST_REPORT.md](../TEST_REPORT.md).

**Production-ready declaration is blocked only where real authenticated browser workflows and plan-dependent Auth policy remain unverified. Do not mark skipped checks as passed.**

## Mock browser interaction suite

`qa/mock-interactions.mjs` runs a Chromium test against the real deployed frontend while replacing Supabase Auth, database and Storage requests with in-browser fixtures. Its four scenarios are student MCQ + subjective exam submission, student PDF homework attachment flow, admin question grading plus result publication, and admin private homework signed-URL request plus marking.

These tests **do not** create actual Supabase users, upload files to Supabase Storage, test Supabase Auth/RLS end-to-end, or publish real student results. Their value is verifying the UI event handling and request shapes without mutating real student records. GitHub Actions live run [46681301776](https://github.com/x500334-arch/mission-board-exam/actions/runs/46681301776) passed all four scenarios plus four public viewport checks, mock admin 14/14 and student 12/12 navigation. Test artifacts contain public and fake-data images only.

Browser QA workflow performs fast `node --check` syntax validation before browser install, caches downloaded browser binaries, and cancels superseded runs for the same branch.
