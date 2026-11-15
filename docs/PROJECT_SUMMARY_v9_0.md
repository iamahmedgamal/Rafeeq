# Rafeeq — Project Handover v9.0

## Release focus

This release continues from the supplied `rafeeq-super-app-v8_1.zip`. It focuses on the approved Option 1 logo, Alexandria-only typography, a complete public landing page, local goals and achievements, and targeted fixes in the current application.

## Implemented in v9.0

1. **Brand assets**
   - Extracted the exact Option 1 horizontal lockup from the supplied SVG using a viewBox crop; original logo paths, wordmark, tagline, and colors were not redrawn.
   - Rebuilt the app mark and PNG icons from the exact `R_l` vector symbol.
   - Separated `any` and `maskable` PWA icon purposes.
   - Updated manifest metadata, page title, description and Open Graph metadata.
2. **Public website**
   - Replaced the minimal landing page with a responsive product website: hero, feature overview, how-it-works, install instructions, privacy note, and support links.
   - Preserved the existing InstaPay and PayPal URLs from `src/config.js`.
3. **Design system**
   - Alexandria remains the only font family.
   - Standardized legacy emerald references to the approved `#168B78` brand color.
   - Added responsive landing-page styles, keyboard focus states, and shared visual tokens.
4. **Goals and achievements**
   - Added a local-only goals area with categories, optional target dates, completion progress, and milestone achievements.
   - Added it to the home feature cards and global search.
   - Data is stored in the user's browser local storage and is not synced to Firebase.
5. **Quran reader**
   - Kept the Madinah Mushaf page image as the primary reading surface.
   - Improved the top reading header to show surah, juz, and page number.
   - Removed the text-only Quran fallback; failed page-image loads now show a retry state rather than silently changing the reading format.
   - Corrected the prayer log date key to use the device's local calendar date rather than UTC.
6. **Reminders**
   - Added validation for scheduled reminder dates.
   - Native notification scheduling errors are no longer silently swallowed; the Family screen can show a meaningful failure message.
   - Web reminders remain best-effort while the app is open; reliable closed-app reminders require the installed native APK and supported Android permissions.
7. **Transit**
   - Replaced the short route summary with a horizontally scrollable station-by-station route strip, highlighting boarding, alighting, and interchange stations.
8. **Privacy in admin**
   - Removed IP addresses from the admin customer search/detail/export surfaces. Ticket records can still contain historical IP fields if they were stored previously; this change stops exposing them in these UI surfaces.
9. **Admin language toggle**
   - The dashboard shell direction and navigation labels now switch between Arabic and English and the preference persists locally.
   - Several deeper forms and feature panels remain Arabic; this is a partial bilingual pass, not a fully translated admin dashboard.
10. **PWA cache**
    - Bumped the service-worker cache name to `rafeeq-v9-1` and precached the new brand assets.

## Existing functionality retained

- Firebase Auth / Firestore, admin role checks, support tickets, audience messaging, service pricing, governance records, local vault, family profiles, school and embassy sections, emergency numbers, and the current public API routes remain in place.
- No new paid service, subscription, billing integration, or AI API was introduced.
- The existing owner identity and support links in `src/config.js` were not changed.

## Known gaps / next work

1. **Admin full English localization**: navigation and shell are translated; all forms, labels, support workflows, and secondary panels still need a complete translation audit.
2. **Price-change radar**: `/api/radar` is still an RSS/news discovery tool. It does not prove a price changed and must not be treated as a structured price-diff engine. A real radar needs official, stable source pages/APIs, snapshots, parsed values, source timestamps, and human approval before publishing.
3. **Official data audit**: government fees, train schedules/fares, school availability, and coordinates still require manual review against primary sources. Existing static records were preserved.
4. **Family Pro sync**: shared medication dose logs with parent identity and encrypted cloud vault sync are not implemented in this release.
5. **Android delivery**: Capacitor project configuration and workflow remain, but an actual Android build and device notification tests were not possible in this environment.
6. **External APIs**: Quran page SVGs, audio, prayer times, weather, and exchange-rate services still depend on their external providers and internet access.

## Validation performed

- Parsed all **39 JavaScript/JSX files** with the installed TypeScript parser: no syntax diagnostics.
- Parsed `package.json`, `vercel.json`, `public/manifest.json`, and `capacitor.config.json`: all valid JSON.
- Generated PNG app icons from the SVG assets and verified the horizontal brand lockup render.
- Checked that the supplied owner/support configuration remained unchanged.

## Validation not completed

- `npm ci` timed out repeatedly in this environment, so dependencies could not be installed.
- Consequently `npm run build`, Vite production bundling, browser interaction tests, and Firebase live integration tests were **not run**.
- No live Android device, APK, or Vercel deployment test was available.

## Before deployment

1. Run `npm ci` in a network-enabled environment, then `npm run build`.
2. Test installed PWA on Android and desktop browsers in both light and dark modes.
3. Test medication and vaccine reminders on an actual Android build with battery optimization and exact-alarm permissions reviewed.
4. Confirm Firestore rules and Vercel environment variables remain correctly deployed.
5. Review all displayed fees, coordinates, and train schedule records against current official sources.
