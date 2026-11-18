# Rafeeq Project Status

- **Current source candidate:** Rafeeq V2.3.0 · Build 230 (Quality & Data Integrity release candidate).
- **Architecture:** React 18 + Vite + Tailwind; Capacitor Android shell generated in CI; Firebase Auth/Firestore/FCM; Vercel serverless APIs; PWA service worker.
- **Product direction:** Hybrid with incremental native modules; Premium Modern; Arabic-first RTL; Light / Dark / AMOLED; preserve existing R logo and working features.
- **V2.3.0 fixes:** household budget totals and storage alignment; transport route type separation; optional microbus hub as a place rather than provider; service class; Golden Horse / Arab Union options; remove generic fare presets; guard nearest search by transport-specific coordinate availability; Cairo Mall civil registry entry; Admin Health local data-quality panel; reproducible CI install using `npm ci`.
- **Notifications:** Existing Build 201 reliability changes retained. Android local reminders and web/PWA FCM registration are separate paths. Native Android remote FCM is not implemented in this baseline.
- **Data policy:** unverified train/intercity fares are no longer presented as current confirmed prices. Community-submitted fares are marked unverified. No nearest-place result is shown when the selected transport dataset lacks reliable coordinates.
- **Local verification:** 9 V2.3.0 tests passed; 27 tests passed across selected regression groups; 110 JS/JSX files passed parser syntax scan; local dataset structural validation returned zero errors and zero warnings.
- **Build limitation:** dependency installation timed out in this workspace, so ESLint and Vite production build were not run. The full legacy suite also did not complete because required Capacitor packages were unavailable locally.
- **External verification still required:** GitHub Actions APK build; signing-key continuity; physical Android Google Sign-In; notification permissions and background delivery; Firebase/Firestore deployed rules; Vercel API health; production FCM configuration; Admin Dashboard cloud sync; current official prices/timetables.
- **Release status:** release candidate only; not production-certified until the above external checks pass.
