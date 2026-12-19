#!/usr/bin/env bash
# Reproduces the CI Play AAB build from a source checkout or the source zip.
# Single source of truth: the "Create Android project" step is read out of
# .github/workflows/android-apk.yml and run as is, so this script cannot drift from CI.
# No secrets live in this file. All inputs come from environment variables (see docs/PLAY_BUILD.md).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"

need() { [ -n "${!1:-}" ] || { echo "Missing required env var: $1" >&2; exit 1; }; }
need PLAY_VERSION_NAME        # e.g. 2.10.14, must match x.y.z
need PLAY_VERSION_CODE        # integer, must be higher than every distributed build
need GOOGLE_SERVICES_JSON     # path to the Firebase google-services.json (not in the source zip)
need ANDROID_KEYSTORE_FILE    # path to the upload/release keystore
need KEYSTORE_PASS
need KEY_ALIAS
need KEY_PASS
[[ "$PLAY_VERSION_NAME" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "PLAY_VERSION_NAME must be x.y.z" >&2; exit 1; }
[[ "$PLAY_VERSION_CODE" =~ ^[0-9]+$ ]] || { echo "PLAY_VERSION_CODE must be an integer" >&2; exit 1; }
[ -f "$GOOGLE_SERVICES_JSON" ] || { echo "GOOGLE_SERVICES_JSON file not found" >&2; exit 1; }
[ -f "$ANDROID_KEYSTORE_FILE" ] || { echo "ANDROID_KEYSTORE_FILE not found" >&2; exit 1; }
: "${ANDROID_HOME:?ANDROID_HOME must point to an Android SDK with platform android-36 and build-tools}"

export RUNNER_TEMP="${RUNNER_TEMP:-$(mktemp -d)}"
printf '{"version":"%s","build":%s,"notes":""}\n' "$PLAY_VERSION_NAME" "$PLAY_VERSION_CODE" > "$RUNNER_TEMP/android-plan.json"
export VITE_ANDROID_RELEASE_VERSION="$PLAY_VERSION_NAME" VITE_ANDROID_RELEASE_BUILD="$PLAY_VERSION_CODE"

echo "== 1/6 install"
npm ci --no-audit --no-fund
npm run play:preflight

echo "== 2/6 web build (default flavour, same as the CI project step expects)"
npm run build
cp "$RUNNER_TEMP/android-plan.json" dist/version.json

echo "== 3/6 create the Android project exactly as CI does"
[ -f "$ROOT/google-services.json" ] || cp "$GOOGLE_SERVICES_JSON" "$ROOT/google-services.json"
rm -rf android
python3 - "$RUNNER_TEMP/create-android.sh" <<'PY'
import re, sys
text = open('.github/workflows/android-apk.yml', encoding='utf8').read()
start = text.index('- name: Create Android project')
body = text[start:]
run = body.index('run: |\n') + len('run: |\n')
rest = body[run:]
end = re.search(r'\n      - name: ', rest).start()
lines = rest[:end].split('\n')
open(sys.argv[1], 'w', encoding='utf8').write('set -euo pipefail\n' + '\n'.join(l[10:] if l.startswith(' ' * 10) else l for l in lines) + '\n')
PY
bash "$RUNNER_TEMP/create-android.sh"

echo "== 4/6 Store build web bundle (VITE_STORE_BUILD=1: no in-app APK self-update, no installer)"
VITE_PLAY_BUILD=1 VITE_STORE_BUILD=1 npm run build
node scripts/play-strip-web-health.mjs dist
node scripts/verify-play-web.mjs dist
cp "$RUNNER_TEMP/android-plan.json" dist/version.json
npx cap copy android

echo "== 5/6 Play target API"
bash scripts/play-sdk-bump.sh apply
bash scripts/play-strip-health.sh apply
bash scripts/play-strip-installer.sh apply
bash scripts/play-mic-permissions.sh android/app/src/main/AndroidManifest.xml
bash scripts/verify-play-manifest.sh android/app/src/main/AndroidManifest.xml

echo "== 6/6 bundleRelease"
cd android
./gradlew bundleRelease \
  -Pandroid.injected.signing.store.file="$ANDROID_KEYSTORE_FILE" \
  -Pandroid.injected.signing.store.password="$KEYSTORE_PASS" \
  -Pandroid.injected.signing.key.alias="$KEY_ALIAS" \
  -Pandroid.injected.signing.key.password="$KEY_PASS"
cd ..

AAB=android/app/build/outputs/bundle/release/app-release.aab
test -s "$AAB"
# The manifest must not carry the direct-APK-only permissions.
MANIFEST=$(find android/app/build/intermediates -name AndroidManifest.xml -path '*bundle*release*' 2>/dev/null | head -n1 || true)
if [ -n "$MANIFEST" ] && grep -q "REQUEST_INSTALL_PACKAGES" "$MANIFEST"; then
  echo "ERROR: REQUEST_INSTALL_PACKAGES found in the bundle manifest" >&2; exit 1
fi
if grep -q "REQUEST_INSTALL_PACKAGES" android/app/src/main/AndroidManifest.xml; then
  echo "ERROR: REQUEST_INSTALL_PACKAGES found in the source manifest" >&2; exit 1
fi
bash scripts/verify-aab-contents.sh "$AAB"
echo "Built: $AAB (versionName $PLAY_VERSION_NAME, versionCode $PLAY_VERSION_CODE)"
sha256sum "$AAB" 2>/dev/null || shasum -a 256 "$AAB"
