# Rafeeq v2.8.0 (Build 280) — delivery checklist

## What was verified before handover
| Check | Result |
|---|---|
| `npm run lint` (now also catches undefined JSX components) | clean |
| `npm test` | all pass |
| `npm run test:rules` (Firestore emulator) | 19 / 19 |
| `npm run build` | OK |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities |
| Fresh checkout (`git archive` → clean install → lint/test/build) | same results — no file the tests need is git-ignored |
| GitHub Actions APK job replayed locally (JDK 17, Android SDK 34, `npx cap add android`, native Java plugins, `assembleDebug`) | APK builds |
| Every API handler called without credentials and as a cron | no crash; proper 401/403/405/503 |
| Cron `/api/automation` with a valid `CRON_SECRET` | runs; data watchdog 0 invalid coordinates, 0 duplicates |
| Local UI crawl (emulators + seeded data): website, 6 app tabs, 10 home sections, 21 dashboard pages | no page errors |
| `api/` | 12 files, no helpers (helpers live in `server/`) |
| `google-services.json`, signing keys | untouched |

Not verifiable here: a real Android device (push delivery, widgets, background radio, biometric vault, in-app update install). Test those on a phone after installing the APK.

## Deploy steps
1. Push to `main` (GitHub Desktop: replace the folder contents, commit, push).
2. Vercel deploys automatically. No new environment variables.
3. Firestore rules: unchanged since 2.7.0 — publish only if you never published the 2.2+ rules.
4. GitHub Actions builds the APK. Without the keystore secret the run is green with a warning and the APK is in **Artifacts → rafeeq-apk**.
   With `ANDROID_KEYSTORE_BASE64` (+ passwords) set, it also publishes `rafeeq.apk` to the release used by the in-app updater.
5. Dashboard → الإصدارات والتحديثات: set 2.8.0 / 280.

## Phone test list (10 minutes)
1. حسابي → الإشعارات → اسمح → the three test buttons.
2. Dashboard → الإشعارات والحملات → «إشعار تجريبي لجهازي» with the app closed: it should arrive as a heads-up notification.
3. Reply to a support ticket from the dashboard: the user's phone gets a push; tapping it opens the app.
4. First launch on a fresh install: no location dialog until you use a "near me" button.
5. Widgets, Quran radio from the notification, double-back to exit.
