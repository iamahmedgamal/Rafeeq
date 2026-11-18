# Deploying v2.1.0 (Build 210)

1. **Firestore rules + indexes** — publish both (new collections: `aiConversations`, `referrals`, `accountDeletions`; `users.provider`).
   `npx firebase deploy --only firestore:rules,firestore:indexes`
2. **Vercel** — no new environment variables. Existing: `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_WEB_API_KEY`, `CRON_SECRET`, `GEMINI_API_KEY`.
3. **Service-account roles** — `/api/account` (action `auth_stats`) reads Firebase Authentication to count accounts by sign-in method. The service account needs **Firebase Authentication Viewer** (or Admin, already required for account deletion).
4. **New endpoint** — `api/admin.js` (staff only, `analytics` or `settings` permission).
5. **Staff permission `ai`** — give it to staff who should see assistant analytics and conversations. Reading a conversation always requires a written reason and is logged in `auditLog`.
6. **Release controls** — in the dashboard, *الإصدارات والتحديثات*: set version, build, APK URL, update mode and the "what's new" text. The app also still reads `public/version.json`.
7. Build the APK from GitHub Actions as before.

## Privacy
Assistant conversations of signed-in users are now stored (server-side, not client-readable) so users can continue them and support can investigate complaints. Users can delete them from the assistant's history screen; account deletion removes them. Update the privacy policy page if you publish this release in the store.

## Local development with emulators
```
npm run emulators          # terminal 1
npm run seed               # terminal 2 (FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099)
npm run dev:emulators      # terminal 2 — open http://localhost:5173/#admin and use the dev sign-in button
```
