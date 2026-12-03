# Mission Board Exam — Android APK

This is an installable **Android APK** wrapper with its own launcher icon and splash/loading state. It opens the live Mission Board Exam website within Android WebView; app login, exams, homework, grading and uploads still use the existing production Supabase backend. It is an **online-only Android application**, not a fully native rewrite and not the previously created PWA.

## Building
GitHub Actions workflow: `Build Mission Board Exam Android APK`. A push to `android-app/**` triggers a build; after a successful run open its `Mission-Board-Exam-Android-APK` artifact and retrieve `app-debug.apk`.

APK is **debug-signed for testing**. For release on the Play Store, use a securely managed release signing keystore and build an Android App Bundle (.aab); do not distribute the debug build as a Play Store release.

## Supported behavior
- Android 6.0+ (minSdk 23).
- Safe HTTPS-only website inside WebView; off-site HTTPS links open Android browser.
- JavaScript and DOM storage enabled for existing authenticated session; no service-role key is packaged.
- Android system PDF/photo file selection through WebChromeClient.
- Android back navigation within WebView, splash/loading screen, offline retry screen.
- No push notifications, offline exams, app-store publishing or file sync. These need separate development and testing.

Test the APK on a real Android device for keyboard/file chooser and Android System WebView version compatibility.
