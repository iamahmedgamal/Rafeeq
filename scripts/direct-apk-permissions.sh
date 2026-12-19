#!/usr/bin/env bash
# Direct APK flavour: adds self-update (REQUEST_INSTALL_PACKAGES) and exact prayer alarms
# (USE_EXACT_ALARM) to the generated manifest, plus voice dictation mic access (RECORD_AUDIO +
# MODIFY_AUDIO_SETTINGS, the pair Capacitor's BridgeWebChromeClient asks for on AUDIO_CAPTURE) —
# the mic pair is in both flavours since 19 Dec 2026, and stays here so the direct APK never
# depends on which Play step ran before it. Idempotent. Run it AFTER any Play strip/restore,
# right before assembleRelease, so the direct APK never depends on what the tree looked like earlier.
# Usage: direct-apk-permissions.sh [path/to/AndroidManifest.xml]
set -euo pipefail
M="${1:-android/app/src/main/AndroidManifest.xml}"
ANCHOR='<uses-permission android:name="android.permission.INTERNET" />'
grep -qF "$ANCHOR" "$M" || { echo "INTERNET anchor missing in $M" >&2; exit 1; }
for p in REQUEST_INSTALL_PACKAGES USE_EXACT_ALARM RECORD_AUDIO MODIFY_AUDIO_SETTINGS; do
  grep -q "android.permission.$p\"" "$M" || sed -i "s#$ANCHOR#$ANCHOR\n    <uses-permission android:name=\"android.permission.$p\" />#" "$M"
  grep -q "android.permission.$p\"" "$M" || { echo "failed to add $p" >&2; exit 1; }
done
grep -q "ApkInstallerPlugin" android/app/src/main/java/eg/rafeeq/app/MainActivity.java 2>/dev/null || [ -n "${SKIP_ACTIVITY_CHECK:-}" ] || { echo "MainActivity does not register ApkInstallerPlugin: run play-strip-installer.sh restore first" >&2; exit 1; }
echo "direct-apk-permissions: REQUEST_INSTALL_PACKAGES, USE_EXACT_ALARM, RECORD_AUDIO and MODIFY_AUDIO_SETTINGS present"
