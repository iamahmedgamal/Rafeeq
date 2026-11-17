# Rafeeq V1.6.1 — Release Report

## What changed
- Refined the public landing page layout using the existing Rafeeq visual language: wider responsive hero, clearer feature cards, improved spacing, and a sticky translucent navigation bar.
- Refined the Admin console presentation: branded deep-teal navigation rail, grouped navigation surfaces, active-tab accessibility state, sticky desktop header, and cleaner cards.
- Updated core brand tokens toward the approved Rafeeq palette: Deep Teal `#123F46`, Emerald `#168B78`, Mint `#BDE5D9`, Gold `#F4B942`, warm white `#F7F8F4`, and dark teal `#0B2529`.
- Fixed three theme definitions (`emerald_calm`, `nile_mist`, `warm_night`) that previously supplied hex values where Tailwind alpha utilities expected RGB triplets. This could cause theme color utilities to render invalid.
- Aligned all current release metadata to V1.6.1 / Build 161.
- Bumped the app-shell service-worker cache to force updated UI assets to load. The dedicated Mushaf cache key was deliberately left unchanged.

## Preserved
- No edits to `Worship.jsx`, `mushafCache.js`, Mushaf page assets, Adhan scheduling logic, notification channel logic, or the three bundled audio files.
- No edits to points, payments, AI, Firebase rules, API business logic, family, transit, community, or admin data operations.
- Existing avatar catalog and avatar/profile behavior were left intact.
- Existing Admin tab access checks and role presets were not changed.

## Tests and checks
- Original archive integrity: passed.
- Original test suite before edits: 143/143 passed.
- Updated test suite: **147/147 passed**.
- JS/JSX syntax parse across project source using the installed TypeScript parser: passed (no syntax diagnostics).
- Version consistency tests: passed.
- Theme token tests: passed.
- Landing/Admin styling wiring tests: passed.
- Mushaf cache and Adhan preservation regression tests: passed.

## Not run / cannot claim
- `npm run build`, `npm run lint`, and `npm audit`: not run. The archive did not include `node_modules`; offline dependency installation failed because a package tarball was not cached, and dependency installation could not be completed in this environment.
- Firebase Emulator / live Firebase / Vercel deployment: not run.
- Android APK build and physical-device notification tests: not run.
- Browser visual QA at mobile/desktop breakpoints: not run in a real browser.

## Important Adhan note
The audio files and notification implementation were intentionally preserved. The local bundled MP3s are approximately 8.54 seconds and act as short fallback tones; browser preview prefers remote audio streams while online, and the Android CI workflow attempts to fetch the configured MP3s when building the APK. Please test a real scheduled, locked-screen notification on the Android device before release. This report does not claim the bundled local MP3s are complete Adhan recordings.

## Before production release
1. Run `npm ci`, then `npm test`, `npm run lint`, `npm run build`, and `npm run audit:prod`.
2. Test each theme in light and dark mode on desktop and mobile.
3. Open every application tab and test its main flows, especially Worship, Adhan, Mushaf offline pages/bookmarks, Vault, Family, Transit, Community, Profile, and Admin.
4. Test Adhan notifications with the device locked and after reboot, checking Android notification permissions and exact-alarm settings.
5. Verify production and Capacitor CORS origins against the deployed environment.
6. Verify the website download/social URLs configured in Firebase settings.
