# Deploying v2.2.0 (Build 220)

1. **Firestore rules** — publish (staff with the `ai` or `settings` permission can now *read* `aiConversations`; writes stay server-only).
   `npx firebase deploy --only firestore:rules`
2. **Vercel** — no new environment variables. Still 12 serverless functions (Hobby plan limit).
3. **APK** — build from GitHub Actions as before. The workflow now:
   - copies `android-src/eg/rafeeq/app/*.java` (new `RafeeqSystemPlugin`) and registers it in `MainActivity`;
   - takes `versionCode` / `versionName` from `public/version.json` (220 / 2.2.0);
   - adds `USE_EXACT_ALARM` to the direct-download APK only (not the Play AAB).
   The notification fix needs the **new APK**: it is in the app code, not on the server.
4. **Release** — after the APK is published, set version 2.2.0 / build 220 and the APK URL in *الإصدارات والتحديثات* in the dashboard.

## Notification check on a phone
Profile → الإشعارات. On Android 13+ «اسمح» shows the system dialog the first time. If the permission was refused before, the button opens the app's notification settings. Expand «تفاصيل للدعم الفني» to see the Android version, model, permission, exact-alarm and battery state.

## Privacy
All assistant conversations (signed-in and guest) are stored server-side. The privacy policy page and the note under the assistant's input say so. Every conversation opened from the dashboard is recorded in `auditLog`.
