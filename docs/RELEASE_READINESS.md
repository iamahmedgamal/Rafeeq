# Build 201 Release Readiness

## Source and package

- Base: `Rafeeq_V2_0_3_Final_Build200.zip`
- Targeted patch: notification reliability changes from `Rafeeq_V2_0_1_Build201_Notification_Fix.zip`
- Result metadata: `2.0.1` / build `201` as recorded by the Build 201 patch. This is a source continuation package, not proof that a new APK has been built or published.

## Verified in this workspace

- ZIP integrity check passed for both input archives.
- Existing Node regression suite: 159 tests passed.
- Build 201 targeted checks: 9 tests passed (the one ESLint-spawning check was excluded because dependencies were not installed and `npx` stalled).
- `package.json`, lockfile, Capacitor config, manifest, and `public/version.json` parse as JSON where applicable.
- `.env.example` restored from Build 200 and contains placeholders; no production secret values should be committed.

## Not verified here

- ESLint (dependency install unavailable / timed out).
- Vite production build.
- Firestore emulator rules tests.
- GitHub Actions Android APK build and signing continuity.
- Android OS notification permission prompt, exact alarms, test notification delivery, or lock-screen behavior.
- Production Firebase FCM delivery and Vercel environment configuration.
- Source-by-source verification of all Egyptian government fees/procedures, schools, routes, locations, and consular data.

## Release recommendation

Treat this ZIP as the consolidated Build 201 development baseline for continued work and QA. Do not publish it as a final production APK until all external checks above are completed. Follow `docs/NOTIFICATION_QA.md` on a physical Android device.
