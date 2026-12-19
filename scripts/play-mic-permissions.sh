#!/usr/bin/env bash
# The Play manifest carries the voice-dictation mic pair. The «بالصوت» button in مصروفاتك is in every build
# again (Ahmed, 19 Dec 2026), so the store bundle needs the same two permissions the direct APK has: Capacitor's
# BridgeWebChromeClient asks for RECORD_AUDIO and MODIFY_AUDIO_SETTINGS on AUDIO_CAPTURE. Idempotent.
# Run it after the Play strips and before verify-play-manifest.sh.
# Usage: play-mic-permissions.sh [path/to/AndroidManifest.xml]
set -euo pipefail
M="${1:-android/app/src/main/AndroidManifest.xml}"
ANCHOR='<uses-permission android:name="android.permission.INTERNET" />'
grep -qF "$ANCHOR" "$M" || { echo "INTERNET anchor missing in $M" >&2; exit 1; }
for p in RECORD_AUDIO MODIFY_AUDIO_SETTINGS; do
  grep -q "android.permission.$p\"" "$M" || sed -i "s#$ANCHOR#$ANCHOR\n    <uses-permission android:name=\"android.permission.$p\" />#" "$M"
  grep -q "android.permission.$p\"" "$M" || { echo "failed to add $p" >&2; exit 1; }
done
echo "play-mic-permissions: RECORD_AUDIO and MODIFY_AUDIO_SETTINGS present"
