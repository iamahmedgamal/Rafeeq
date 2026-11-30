#!/usr/bin/env bash
# Final-bundle check for the Play flavour. Looks inside the built .aab (manifest, dex, resources),
# not at the UI. Usage: verify-aab-contents.sh path/to/app-release.aab
# Fails when a direct-APK-only or health-related permission, component or resource name is present.
set -euo pipefail
AAB="${1:?usage: verify-aab-contents.sh app-release.aab}"
test -s "$AAB" || { echo "missing bundle: $AAB" >&2; exit 2; }
FORBIDDEN=(
  android.permission.REQUEST_INSTALL_PACKAGES
  android.permission.USE_EXACT_ALARM
  ApkInstallerPlugin
  android.permission.ACTIVITY_RECOGNITION
  android.permission.BODY_SENSORS
  android.permission.health
  MedWidgetProvider
  widget_med_info
  wg_med_
)
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
unzip -q -o "$AAB" 'base/manifest/*' 'base/dex/*' 'base/res/*' 'base/resources.pb' -d "$TMP" 2>/dev/null || true
bad=0
for needle in "${FORBIDDEN[@]}"; do
  if grep -rIlaF -- "$needle" "$TMP" >/dev/null 2>&1 || grep -rlaF -- "$needle" "$TMP" >/dev/null 2>&1; then
    echo "FORBIDDEN in bundle: $needle" >&2; bad=1
  fi
done
[ -f "$TMP/base/manifest/AndroidManifest.xml" ] || { echo "no base manifest in bundle" >&2; exit 2; }
[ "$bad" = 0 ] && echo "aab-contents OK: $(basename "$AAB")"
exit "$bad"
