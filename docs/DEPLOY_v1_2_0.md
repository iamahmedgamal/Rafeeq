# Deploying v1.2.0

Order matters — do these in sequence.

1. **Vercel environment variables**
   - `FIREBASE_SERVICE_ACCOUNT` (unchanged)
   - `FIREBASE_WEB_API_KEY` — now **required** (the server no longer has a hard-coded fallback key)
   - `CRON_SECRET` — long random string; Vercel sends it to scheduled jobs (`/api/sync-schools`) and
     staff/cron calls to `/api/radar` use it
2. **Service account role**: account deletion (`/api/account`) removes the Firebase Auth user, so the service
   account needs the *Firebase Authentication Admin* role (in addition to Datastore User).
3. **Deploy the API + web app** (Vercel).
4. **Publish Firestore rules and indexes**: `npx firebase deploy --only firestore:rules,firestore:indexes`
   (the index adds the collection-group `comments.uid` index used by account deletion).
5. **Firebase console → Authentication → Sign-in method**: keep only Google + Anonymous enabled.
   Disable Email/Password unless you really use it.
6. Build the APK from GitHub Actions (single workflow: `.github/workflows/android-apk.yml`).

## Behaviour changes users will notice
- Voting/reporting on transit routes, adding a route, redeeming a promo code and joining a family now require
  Google sign-in (anonymous sessions are refused).
- Vault PINs must be at least 6 digits for **new** PINs. Existing 4-digit PINs keep working; the vault is
  encrypted automatically the first time it is opened after the update. A forgotten PIN can no longer be
  bypassed — the documents cannot be recovered without it.
- Prayer sounds are labelled "نغمة تنبيه 1/2/3" until real recordings are added (see `docs/AUDIO_ASSETS.md`).

## Tests
- `npm run lint` · `npm test` (unit + API security regressions) · `npm run test:rules` (needs Java 11+)
