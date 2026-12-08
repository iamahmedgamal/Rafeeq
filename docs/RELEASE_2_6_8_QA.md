# Rafeeq 2.6.8 — Build 268

Date: 2026-11-19

## Completed and verified locally

- `api/` contains exactly 12 files. Four server-only helpers moved to `server/`; imports and tests updated. Lint includes server helpers.
- HomeHub extracted and simplified, with a responsive service grid and no duplicate header action pills. Daily organizer reduced visually, and its Quran page key/IndexedDB version corrected.
- Admin navigation extracted, searchable, and mobile-closeable. Admin panels are lazy-loaded. Main admin chunk: approximately 106 KB uncompressed (previous intermediate eager build: 289 KB); total dashboard code still downloads when its individual panels are opened.
- Shared modal stack consumes Back/Escape before shell navigation; shared hook restores body overflow/focus. Confirm dialog is portalled and labelled. Profile sheets, community profile/report, vault preview/crop, transit picker/map, admin overlays and section tutorials use the shared lifecycle. PNG preview has Back/Escape cleanup. This is not a claim that every bespoke overlay has been converted.
- Default emerald action color darkened for white-label contrast. Header controls don't shrink/wrap; mobile text inputs avoid focus zoom; reduced-motion rules apply globally.
- Family join validates 8-character codes, disables concurrent joins, reports errors locally, and clears old invite codes after joining. Copy confirmation waits for clipboard success. Family sync failures are visible.
- Dashboard/community share validated tag normalization; deleted/invalid composer selections reset when config arrives.
- Android save uses MediaStore Downloads on Android 10+, with MIME and pending-file cleanup. Older Android explicitly uses app documents without requesting broad storage access. PNG/PDF feedback reflects the destination.
- PDF export re-encodes image data to JPEG and rejects missing JPEG dimensions; browser PDF object URLs are revoked.
- Quran/radio notification publication no longer depends on browser Media Session availability. End/failure paths clear notifications. Mushaf page assets, sources, rendering and page layouts were not redesigned.
- Prayer alerts use dated one-shots from a seven-day window rather than endlessly repeating one day's times. Calendar retrieval covers current/next month, supports year rollover and Cairo DST. Startup no longer invents fixed Cairo prayer times when no data exists.
- Prayer widget stores a dated calendar and picks today's table natively, refreshes countdown once per minute, and requests refresh visibly when data expires. Medication widget now reads the actual Family storage key and syncs after medication edits.
- Manual update status handles permission/failure/success consistently, prioritizes APK links over store links, resets download state, and avoids duplicate browser fallback calls.
- Android workflow prepares/compiles debug builds on pull requests and refuses a production release upload without a signed release APK. Existing Google configuration, key data and signing fingerprints were not edited.
- Version/build/notes synchronized across package manifests, public manifest, updater, service worker and release tests. `.gitignore` restored without removing the pre-existing `gitignore` file.

## Validation results

- `npm run lint`: PASS, no reported errors or warnings.
- `npm test`: PASS, 230/230, zero failures/skips.
- `npm run build`: PASS, no emitted warnings. Output in `dist/`.
- `node scripts/smoke-ui.mjs`: PASS in isolated local Chrome, native-shell simulation, 390px and 320px widths, light/dark home, vault and worship navigation; zero uncaught JS exceptions. External requests blocked so this did not create production Firebase accounts or analytics events.
- Screenshots and smoke JSON: `artifacts/ui/`.
- Radio GET probes: primary plus all three configured radiojar fallbacks returned HTTP 200, `audio/mpeg`, approximately 113–125 KB received per capped sample. curl exits 28 when the intentional time cap ends an infinite stream. HEAD returned 404 and is not a valid stream-availability check. No listening test or native playback test was performed.

## Remaining release gates / known limitations

1. No Android SDK/adb/Java toolchain available in this session; native Java changes were not compiled locally and the updated GitHub workflow has not been run here. No APK/AAB was built, signed, published or installed.
2. `RafeeqAudioService` exists but is not connected to the WebView players. MediaNotif improvements do NOT guarantee durable background playback after Android kills/background-restricts the app. A single native playback owner/bridge and on-device lifecycle tests remain necessary.
3. Prayer notifications are intentionally bounded to seven days. Opening prayer times renews the calendar/alerts; there is no autonomous native daily fetch/rescheduling worker yet. Widgets can select dates from their saved current/next-month calendar, but do not fetch after it expires. Other widgets remain snapshot-based.
4. Authenticated create/join family, shared Pro entitlement, profile/username mutation, hashtag publishing, and admin writes were not exercised against production Firebase. Existing mocked/static tests are not a substitute for two-account emulator/staging acceptance.
5. Native PDF/PNG save/share, crop orientation, biometric vault unlock, lock-screen notification controls, Android 12–15 permissions and real in-place APK updates still need device acceptance.
6. Only the default action emerald was contrast-adjusted; no full WCAG audit of every optional theme/state or visual review of authenticated admin screens was completed.
7. API endpoint budget is locally enforced, but no Vercel deploy was performed. Firestore emulator integration tests (`npm run test:rules`) were not run locally.

## Suggested device acceptance

- Android 10/13/15: play Cairo radio and surahs; lock/unlock, background, unplug headphones, audio focus interruption, notification play/pause/stop; verify exactly one playback owner.
- Save PNG and multi-page PDF; confirm Downloads/Rafeeq, open with a separate viewer, share via content URI; test Android 9's app-document feedback.
- Two signed-in accounts: create family, copy/join once, reject expired/reused code, synchronize Pro, sign out/account switch, revoke membership.
- Edit display name and unique username; publish under custom dashboard tag; delete tag while composer is open.
- Prayer calendar across midnight/month/DST boundary; widget date/time/countdown after reboot and after calendar expiry.
- Install an update over the previous release with the same original signing key; deny/approve unknown-sources permission; interrupt download; retry.
