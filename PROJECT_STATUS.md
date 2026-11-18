# Rafeeq Project Status

- **Consolidated source baseline:** `Rafeeq V2.0.1 (Build 201)` — Build 201 notification reliability patch retained on the Build 200 product source.
- **Architecture:** React 18 + Vite + Tailwind; Capacitor Android shell generated in CI; Firebase Auth/Firestore/FCM; Vercel serverless APIs; PWA service worker.
- **Product direction approved:** Hybrid with incremental native modules; Premium Modern; Arabic-first RTL; Light / Dark / AMOLED; preserve existing R logo and working features.
- **Notifications:** explicit permission onboarding and permission-state handling; Android local reminders; web/PWA FCM registration. Native Android remote FCM delivery is not integrated in this baseline.
- **Automated verification:** 159 existing Node regression tests passed; 9 targeted Build 201 checks passed. ESLint, Vite build, Firestore emulator, Android CI, and physical-device tests were not completed in this workspace.
- **Data quality:** structural validation and provenance tooling exist. Full source-by-source fact verification for fees, procedures, schools, routes, coordinates, and consulates remains pending; no unsupported data was fabricated or bulk-replaced.
- **Known verification limits:** OS notification dialogs, exact-alarm settings, FCM server credentials, Firebase rules deployment, production Vercel environment, and signing-key continuity require external CI/device/console verification.
- **Next priorities:** follow `UPGRADE_MASTER_PLAN.md` and `docs/RELEASE_READINESS.md`; first complete Phase 0 device/CI checks before broad UI or dataset changes.
