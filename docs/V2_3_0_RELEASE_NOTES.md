# Rafeeq V2.3.0 — Quality & Data Integrity Release Candidate

## Implemented

- Fixed the undefined `smartExpenseTotal` reference in `BillCalculator.jsx`.
- Unified household budget totals with the actual transit expense storage key (`rfq_transit_expense_log`) and the current `cost` field, while retaining compatibility with legacy `fare` entries.
- Included smart daily expenses in the monthly total, saved month history, and generated budget card.
- Reworked community transit route types into separate Microbus, Public Bus, Intercity Coach, Rail, Metro, BRT, LRT, and Monorail choices.
- Removed microbus hubs from the operator/company dropdown. Hubs are route places (origin/destination), not mandatory providers.
- Added optional service classes and added Golden Horse / Arab Union operator choices.
- Removed generic quick-fare chips from community route submissions. Community-entered fares are now explicitly labelled as unverified reports.
- Fixed the train-class dropdown to use the existing `label` field rather than a non-existent `name` field.
- Restricted nearest-place search to the matching transport dataset where usable coordinates exist. Unsupported modes do not show a misleading nearest-place button; missing coordinates are not fabricated.
- Split LRT and Monorail navigation tabs while preserving the shared calculator and its network selector.
- Hid train/intercity fares from being represented as current confirmed prices unless a record carries `priceVerifiedAt` / `fareVerifiedAt`.
- Removed the fabricated “98% reliability” label from the metro route summary.
- Added Cairo Mall Civil Registry (second floor) to civil registry service locations. The branch/address is listed in the Ministry of Interior document; opening hours are intentionally not invented. The map pin is approximate and is marked as such in the record.
- Added a local dataset quality panel to Admin Health, reporting structural errors and warnings across places, schools, government services, and transit datasets.
- Updated the GitHub Actions workflow to use `npm ci` and the committed lockfile for reproducible dependency installation.
- Bumped package/updater/manifest version to `2.3.0`, build `230`, and bumped the service-worker app cache.

## Validation performed in this workspace

- 9 targeted V2.3.0 regression tests passed.
- 17 targeted V2.2.0 completion/release and V2.1.0 fee tests passed before the final additions.
- 27 tests passed across the V1.4.0 merge, V1.6.1 metadata alignment (updated for V2.3.0), and V2.3.0 quality tests.
- TypeScript parser syntax scan: 110 JavaScript/JSX files, zero syntax diagnostics.
- Local dataset validation: zero structural errors and zero warnings across places, schools, government services, and transit after removing a duplicate notary-office record.

## Not certified / requires external verification

- `npm ci` could not finish in this workspace because dependency installation timed out. Therefore ESLint and Vite production build were not completed here.
- Full legacy test suite did not complete in this workspace; several tests import Capacitor packages that were unavailable in the incomplete local `node_modules` tree.
- Android APK/AAB build, signing-key continuity, Google Sign-In on a physical device, native notifications, Android 13+ permission behavior, background/locked-device reminders, and post-update persistence require GitHub Actions and physical-device tests.
- Production Firebase/Firestore rules, deployed Vercel APIs, remote FCM service-account configuration, and Admin Dashboard cloud synchronization were not deployed or verified from this workspace.
- Android remote FCM is not implemented in the supplied baseline; local Android reminders and web/PWA push are separate delivery paths.
- Exact current prices and timetables for rail/intercity providers still require source-by-source confirmation. Unverified values are not presented as confirmed prices in the updated UI.
- BRT and public bus nearest-stop search remains hidden until a coordinate dataset can be verified. This is intentional; no fake nearest result is returned.

## Release policy

This ZIP is a **release candidate**, not a production-certified APK. Do not publish it as a guaranteed error-free production release until CI, Firebase/Vercel, signing, and device acceptance tests pass.
