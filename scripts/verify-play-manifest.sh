#!/usr/bin/env bash
# Prints the uses-permission list of a manifest and fails when the Play flavour would carry a
# permission Play restricts (installer, exact alarm), or lacks the permissions this build needs:
# the exact-alarm permission the prayer reminders ask for, and the voice-dictation mic pair the
# «بالصوت» expense button asks for (in the store build again since 19 Dec 2026).
# Usage: verify-play-manifest.sh path/to/AndroidManifest.xml
set -euo pipefail
M="${1:?usage: verify-play-manifest.sh AndroidManifest.xml}"
test -s "$M" || { echo "missing manifest: $M" >&2; exit 2; }
echo "uses-permission in $M:"
grep -o 'android\.permission\.[A-Z_]*' "$M" | sort -u | sed 's/^/  /'
bad=0
for p in REQUEST_INSTALL_PACKAGES USE_EXACT_ALARM; do
  grep -q "android\.permission\.$p\"" "$M" && { echo "FORBIDDEN permission in Play manifest: $p" >&2; bad=1; }
done
for p in SCHEDULE_EXACT_ALARM RECORD_AUDIO MODIFY_AUDIO_SETTINGS; do
  grep -q "android\.permission\.$p\"" "$M" || { echo "$p missing from the Play manifest" >&2; bad=1; }
done
grep -q 'ApkInstaller' "$M" && { echo "installer component in Play manifest" >&2; bad=1; }
[ "$bad" = 0 ] && echo "play-manifest OK"
exit "$bad"
