#!/usr/bin/env bash
# Play flavour: removes the direct-APK self-update installer and the permissions Play restricts.
# Usage (repo root, android/ generated, after cap copy):  play-strip-installer.sh apply | restore
# apply: deletes ApkInstallerPlugin and its registration, drops the installer FileProvider,
#   REQUEST_INSTALL_PACKAGES and USE_EXACT_ALARM from the manifest (SCHEDULE_EXACT_ALARM stays).
# restore: puts everything back so the direct-APK steps that follow still ship the full app.
# AND_ROOT can point the script at a different android/ folder (used by the test).
set -euo pipefail
ROOT="${AND_ROOT:-android}"
MAIN=$ROOT/app/src/main
MANIFEST=$MAIN/AndroidManifest.xml
ACT=$MAIN/java/eg/rafeeq/app/MainActivity.java
PLUGIN=$MAIN/java/eg/rafeeq/app/ApkInstallerPlugin.java
BAK=$ROOT/.play-installer-bak
case "${1:-}" in
  apply)
    [ -d "$BAK" ] && { echo "already applied" >&2; exit 1; }
    mkdir -p "$BAK"
    cp "$MANIFEST" "$BAK/AndroidManifest.xml"
    cp "$ACT" "$BAK/MainActivity.java"
    [ -f "$PLUGIN" ] && mv "$PLUGIN" "$BAK/ApkInstallerPlugin.java"
    python3 - "$MANIFEST" "$ACT" <<'PY'
import re, sys
m, a = sys.argv[1], sys.argv[2]
t = open(m, encoding='utf8').read()
for perm in ('REQUEST_INSTALL_PACKAGES', 'USE_EXACT_ALARM'):
    t = re.sub(r'[ \t]*<uses-permission[^>]*android\.permission\.' + perm + r'"[^>]*/>[ \t]*\n?', '', t)
t = re.sub(r'\s*<provider[^>]*androidx\.core\.content\.FileProvider.*?</provider>', '', t, flags=re.S)
assert 'REQUEST_INSTALL_PACKAGES' not in t and 'USE_EXACT_ALARM' not in t, 'restricted permission remains'
assert 'FileProvider' not in t, 'installer FileProvider remains'
open(m, 'w', encoding='utf8').write(t)
j = open(a, encoding='utf8').read()
j2 = re.sub(r'[ \t]*registerPlugin\(ApkInstallerPlugin\.class\);[ \t]*\n', '', j)
assert j2 != j and 'ApkInstaller' not in j2, 'MainActivity still registers the installer'
open(a, 'w', encoding='utf8').write(j2)
PY
    if grep -rIl "ApkInstaller" "$MAIN" 2>/dev/null; then echo "ERROR: installer references remain" >&2; exit 1; fi
    echo "play-strip-installer: installer plugin and restricted permissions removed"
    ;;
  restore)
    [ -d "$BAK" ] || exit 0
    cp "$BAK/AndroidManifest.xml" "$MANIFEST"
    cp "$BAK/MainActivity.java" "$ACT"
    [ -f "$BAK/ApkInstallerPlugin.java" ] && mv "$BAK/ApkInstallerPlugin.java" "$PLUGIN"
    rm -rf "$BAK"
    ;;
  *) echo "usage: $0 apply|restore" >&2; exit 2 ;;
esac
