#!/usr/bin/env bash
# Build a release APK on this machine, signed with the existing Rafeeq release key, and verify it
# against the approved signer before anything is handed to anyone.
#
#   KEYSTORE_FILE=/path/release.p12 KEYSTORE_PASS=... KEY_ALIAS=rafeeq KEY_PASS=... \
#     bash scripts/build-local-release.sh <version> <build>
#
# The keystore and its three values come from the environment and are never read from the repo,
# never echoed, and never written anywhere except a 0600 temp file that is removed on exit.
# The certificate fingerprint is checked against android-src/release-signer.sha256 BEFORE the
# first build step, so a wrong key stops the run instead of producing an APK that cannot install
# over the build already on his phone.
#
# Requires JAVA_HOME (JDK 17) and ANDROID_HOME (SDK with build-tools 34.0.0 and platform 34).
# Mirrors the CI job steps in .github/workflows/android-apk.yml, minus the emulator smoke test,
# which needs a rooted emulator this machine does not run.
set -eu

# With no arguments it builds what package.json declares, which is what `npm run android:local` needs.
VERSION="${1:-$(node -p "require('./package.json').version")}"
BUILD="${2:-$(node -p "require('./package.json').buildNumber")}"
: "${KEYSTORE_FILE:?path to the release keystore}"
: "${KEYSTORE_PASS:?release keystore password}"
: "${KEY_ALIAS:?release key alias}"
: "${KEY_PASS:?release key password}"
: "${JAVA_HOME:?JDK 17 home}"
: "${ANDROID_HOME:?Android SDK home}"

export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
export ANDROID_SDK_ROOT="$ANDROID_HOME"

fail() { echo "$1" >&2; exit 1; }

[ -f capacitor.config.json ] || fail "run this from the repo root"
[ -f "$KEYSTORE_FILE" ] || fail "keystore not found: $KEYSTORE_FILE"
[ -d "$ANDROID_HOME/build-tools/34.0.0" ] || fail "build-tools 34.0.0 missing under $ANDROID_HOME"
[ -d "$ANDROID_HOME/platforms/android-34" ] || fail "platform android-34 missing under $ANDROID_HOME"
command -v keytool >/dev/null || fail "keytool is not on PATH (set JAVA_HOME to a JDK)"

# 1. The build number must be the next unused one. A repeated versionCode is rejected by Android
#    and a stale one silently shadows the release.
node -e '
const fs=require("fs");
const floor=JSON.parse(fs.readFileSync("public/version.json","utf8"));
const dist=JSON.parse(fs.readFileSync("android-src/distributed-builds.json","utf8"));
const maxUsed=Math.max(0,...(dist.builds||[]),dist.highestVerifiedSignedBuild||0);
const want=Number(process.argv[1]), version=process.argv[2];
if(!Number.isSafeInteger(want)||want<1) throw new Error("build must be a positive integer");
if(want<=maxUsed) throw new Error("build "+want+" is not above the highest distributed build "+maxUsed);
if(want<floor.build) throw new Error("build "+want+" is below the floor in public/version.json ("+floor.build+")");
console.log("plan: version "+version+" build "+want+" (highest distributed "+maxUsed+", floor "+floor.build+")");
' "$BUILD" "$VERSION" || fail "release numbering check failed"

# 2. Prove the key is the approved key before building anything with it. The store type is named
#    because keytool otherwise guesses JKS and refuses a PKCS12 store, which reads as a wrong password.
approved=$(tr -d '[:space:]' < android-src/release-signer.sha256)
actual=$(keytool -list -v -keystore "$KEYSTORE_FILE" -storetype PKCS12 -storepass "$KEYSTORE_PASS" 2>/dev/null \
  | sed -n 's/^[[:space:]]*SHA256:[[:space:]]*//p' | head -1 | tr -d ':' | tr 'A-Z' 'a-z')
[ -n "$actual" ] || fail "could not read the keystore with the supplied password"
[ "$actual" = "$approved" ] || fail "keystore certificate does not match the approved signer"
echo "signer: matches android-src/release-signer.sha256"

# 3. Web bundle, stamped with the release version the APK will report.
VITE_ANDROID_RELEASE_VERSION="$VERSION" VITE_ANDROID_RELEASE_BUILD="$BUILD" npm run build \
  || fail "web build failed"
node -e '
const fs=require("fs");
const v=JSON.parse(fs.readFileSync("public/version.json","utf8"));
v.version=process.argv[1]; v.build=Number(process.argv[2]);
fs.writeFileSync("dist/version.json", JSON.stringify(v));
' "$VERSION" "$BUILD"

# The web bundle has to be complete before anything copies it into the APK. A dist that vite was still
# writing ships with missing artwork and missing JS: three builds went out that way on 2026-12-08.
node scripts/check-apk-assets.mjs dist || fail "dist is incomplete: nothing was packaged or signed"

# 4. Android project, patched exactly as CI patches it.
bash scripts/prepare-android-project.sh "$VERSION" "$BUILD" || fail "android project preparation failed"
bash scripts/direct-apk-permissions.sh android/app/src/main/AndroidManifest.xml
grep -q POST_NOTIFICATIONS android/app/src/main/AndroidManifest.xml || fail "self-update permission missing"

# 5. Sign. The keystore is copied to a private temp file so the build never touches the original.
umask 077
keystore_copy="$(mktemp "${TMPDIR:-/tmp}/rafeeq-keystore.XXXXXX")"
trap 'rm -f "$keystore_copy"' EXIT
cp "$KEYSTORE_FILE" "$keystore_copy"
( cd android && ./gradlew assembleRelease \
    -Pandroid.injected.signing.store.file="$keystore_copy" \
    -Pandroid.injected.signing.store.password="$KEYSTORE_PASS" \
    -Pandroid.injected.signing.key.alias="$KEY_ALIAS" \
    -Pandroid.injected.signing.key.password="$KEY_PASS" ) || fail "gradle assembleRelease failed"

apk=android/app/build/outputs/apk/release/app-release.apk
[ -s "$apk" ] || fail "no APK produced"

# 6. Verify what came out, the same two checks CI makes.
apksigner="$(find "$ANDROID_HOME/build-tools" -type f -name apksigner | sort -V | tail -n 1)"
bash scripts/verify-apk-signer.sh "$apksigner" android-src/release-signer.sha256 "$apk" \
  || fail "APK is not signed by the approved certificate"
metadata="$("$(dirname "$apksigner")/aapt" dump badging "$apk" | awk -F"'" '/^package: / {print $2, $4, $6}')"
read -r package built version <<< "$metadata"
[ "$package" = eg.rafeeq.app ] || fail "wrong package: $package"
[ "$built" = "$BUILD" ] || fail "wrong versionCode: $built (wanted $BUILD)"
[ "$version" = "$VERSION" ] || fail "wrong versionName: $version (wanted $VERSION)"

cp "$apk" "Rafeeq-$VERSION-build-$BUILD-signed.apk"
echo "built: Rafeeq-$VERSION-build-$BUILD-signed.apk"
echo "sha256: $(sha256sum "Rafeeq-$VERSION-build-$BUILD-signed.apk" | cut -d' ' -f1)"
echo "size: $(wc -c < "Rafeeq-$VERSION-build-$BUILD-signed.apk") bytes"
echo "not verified here: the emulator smoke test (launch, navigation, upgrade over the previous build)."
