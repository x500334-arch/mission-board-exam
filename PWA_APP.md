# Mission Board Exam — Installable app (PWA)

The same GitHub Pages website now supports installation as a Progressive Web App on supported Android browsers and desktop browsers. No app store or APK is required for this version.

## Install on Android
1. Open **https://x500334-arch.github.io/mission-board-exam/** in Chrome.
2. Tap **Install App** if the browser displays that button, or tap the **⋮** menu and choose **Install app** / **Add to Home screen**.
3. Confirm. Open **Board Exam** from the home screen; it opens in standalone app mode.

On iPhone, open the site in Safari, tap **Share** and choose **Add to Home Screen**.

## Technical notes
- `manifest.webmanifest` defines the app name, launch path and 192/512px icons. `pwa.js` registers `sw.js` and exposes a user-triggered install button when the browser supports it.
- The service worker caches **only public first-party static shell assets** and an informational offline page. It never caches Supabase Auth/API data, private uploads, exam answers or CDN content. The app is **online-first**. Offline exams and offline data entry are not supported.
- Existing Supabase auth, role rules, schedules, test submissions, grading and storage remain unchanged.
- This is an **installable PWA, not a native Android APK/AAB**. A Play Store / sideload APK would require a separate signed Android package (e.g. Trusted Web Activity) and mobile-specific release testing.
- If installation is not offered immediately, reload the HTTPS site after deployment and use the browser menu. Browser installation capabilities vary by platform.
