# Play AAB build

`scripts/build-play-aab.sh` rebuilds the Play bundle from a source checkout. It runs the same
"Create Android project" steps as `.github/workflows/android-apk.yml` (read from that file), then builds the web bundle with
`VITE_PLAY_BUILD=1`, raises compile/target SDK to 36 with `scripts/play-sdk-bump.sh`, and runs `bundleRelease`.

## Required inputs (environment variables, no secrets are stored in the repo)

| Variable | Meaning |
| --- | --- |
| `PLAY_VERSION_NAME` | versionName, `x.y.z` |
| `PLAY_VERSION_CODE` | versionCode, an integer higher than every build ever distributed (GitHub, private signed builds and Play). Highest known: see `android-src/distributed-builds.json`. |
| `GOOGLE_SERVICES_JSON` | Path to the Firebase `google-services.json` (excluded from the source zip) |
| `ANDROID_KEYSTORE_FILE` | Path to the keystore that signs the app (must match `android-src/release-signer.sha256` for the direct APK; Play may use Play App Signing with this as the upload key) |
| `KEYSTORE_PASS`, `KEY_ALIAS`, `KEY_PASS` | Keystore passwords and alias |
| `ANDROID_HOME` | Android SDK with platform `android-36` and build-tools 36 |

Tools: Node 20, JDK 17, ImageMagick (`convert` or `magick`), ffmpeg, python3, `sudo apt-get` access (the project step installs imagemagick and ffmpeg).

## Output

`android/app/build/outputs/bundle/release/app-release.aab`. The script prints its SHA-256 and fails if
`REQUEST_INSTALL_PACKAGES` is in the manifest (the Play bundle never contains it, the self-update permission is only added by a later CI step for direct APKs).

## Notes

- Play flavour (`VITE_PLAY_BUILD=1`): the in-app GitHub APK update check, the download/install path and the "Check for updates" row are off.
- What the store bundle keeps (19 Dec 2026): the «بالصوت» voice expense button with RECORD_AUDIO + MODIFY_AUDIO_SETTINGS
  (`scripts/play-mic-permissions.sh`, run before `verify-play-manifest.sh`), the donation block and the support dialog, the Pro
  upsell (its "see the plans" button lands on the Play Billing plans), and the «رفيق Pro» name. What stays out of it: the
  manual payment methods (InstaPay/PayPal + proof review), the in-app admin console, the APK installer and USE_EXACT_ALARM.
- minSdk is raised to 24 in the project step (CI and script). The SDK bump is applied only to the Play build. Not compiled yet: Capacitor 6 with AGP 8.10.1, Gradle 8.11.1 and API 36 needs a first real build to confirm. At target API 36 Android enforces edge-to-edge, so check system bar overlap on a device.
- Firestore rules (`playPurchases`, `barcodeMisses`, `barcodeWatchers`) are deployed separately with Firebase, not by this script.

## Neither flavour has health features

The health features were removed from both builds on 11 Dec 2026 (`HEALTH_FEATURES` and `src/utils/features.js` are gone);
this section describes the strip that came before that. `VITE_PLAY_BUILD=1` also switched `HEALTH_FEATURES` off. The Family tab and
hub, home rows, vaccine/medication reminders and copy, widget, family backup keys and Pro medication/family perks are not in the bundle.
`scripts/play-strip-health.sh apply|restore` removes the medication widget (receiver, class, layouts) from `android/` after
`play-sdk-bump.sh apply`; `restore` runs after `bundleRelease`. `tests/playHealthStrip.test.mjs` builds both flavours and fails on any health sentinel in the Play bundle.

## 2.10.49 candidate
Run `npm run play:preflight` before building, and `node scripts/verify-play-web.mjs dist` after a Play web build. See `docs/RELEASE_2_10_49_AR.md` and the copyable draft texts in `docs/play-store/`. No source candidate build number is proof of actual distribution.
