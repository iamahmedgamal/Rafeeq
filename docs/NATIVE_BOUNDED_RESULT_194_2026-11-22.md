# Corrected bounded native navigation result, 22 November 2026

Run194: https://github.com/iamahmedgamal/Rafeeq/actions/runs/45053130961

The one corrected smoke run used helper revision `c73039ddac5d2a8534e77698a30ccef7efd24b0d` and the already-existing signed APK from run45044142745, source `0f1ae0ab21436ede94fb3c9cff0109bf3912cfa3`, version2.10.8/build300. It did not build or publish a new APK. APK and public-publication jobs were skipped.

The downloaded final captures were visually inspected, individually arranged in two contact sheets. Each matches the intended page: Home, Services, Transit, Family, Worship, Bills and cold relaunch. Per-screen hierarchy checks also matched distinct page titles. Every captured page retained a live process. Collected logcat has no fatal exception. Actual IPv4 and IPv6 isolation rules were verified before and after. No fallback or diagnostic warning occurred.

The corrected helper avoids home-card tap overlap with fixed navigation, checks page identity before naming a verified capture, bounds hierarchy collection, captures pixels first and reports preflight/final failures honestly. Four simulated-ADB regression tests separately exercise successful identities, hierarchy-free unverified continuation, failed preflight and failed final isolation. Those simulations are not emulator evidence themselves.

## Limits

- Offline emulator navigation and cold relaunch, not complete feature interaction tests.
- This APK is older than r49-r52 source, not a final source-matched artifact.
- Bills was opened, not fully recalculated. Its old capture shows narrow energy labels wrapping within words; current-source reconciliation remains an A1 lead, not a new native-run request.
- No new physical-device notification, camera, audio, widget, background or full migration claim.
- The broader random-freeze report remains open. The earlier accessibility timeout was a test-harness failure of unestablished device-side cause, not proof of an app crash.
- A final matching signed build and its bounded validation remain release work. No automatic follow-on smoke run or active monitor remains.
