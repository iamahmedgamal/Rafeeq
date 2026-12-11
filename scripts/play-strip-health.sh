#!/usr/bin/env bash
# Play flavour: removes the medication home-screen widget from the generated android/ project, so the
# Play bundle carries no health feature. Usage (repo root, android/ generated, after cap copy):
#   play-strip-health.sh apply | restore
# apply moves the widget files into android/.play-health-bak and edits the manifest and the widget
# bridge; restore puts everything back so the direct-APK steps that follow still ship the full app.
set -euo pipefail
MAIN=android/app/src/main
MANIFEST=$MAIN/AndroidManifest.xml
BRIDGE=$MAIN/java/eg/rafeeq/app/WidgetBridgePlugin.java
BAK=android/.play-health-bak
FILES=(
  java/eg/rafeeq/app/MedWidgetProvider.java
  res/xml/widget_med_info.xml
  res/layout/wg_med_card.xml
  res/layout/wg_med_compact.xml
  res/drawable/wg_bg_med.xml
)
case "${1:-}" in
  apply)
    [ -d "$BAK" ] && { echo "already applied" >&2; exit 1; }
    mkdir -p "$BAK"
    cp "$MANIFEST" "$BAK/AndroidManifest.xml"
    cp "$BRIDGE" "$BAK/WidgetBridgePlugin.java"
    for f in "${FILES[@]}"; do
      if [ -f "$MAIN/$f" ]; then mkdir -p "$BAK/files/$(dirname "$f")"; mv "$MAIN/$f" "$BAK/files/$f"; fi
    done
    python3 - "$MANIFEST" "$BRIDGE" <<'PY'
import re, sys
m, b = sys.argv[1], sys.argv[2]
t = open(m, encoding='utf8').read()
t2 = re.sub(r'\s*<receiver[^>]*MedWidgetProvider.*?</receiver>', '', t, flags=re.S)
# Idempotent: on a tree where the widget is already gone there is nothing to strip, and that is the wanted end state.
assert 'MedWidgetProvider' not in t2, 'MedWidgetProvider receiver still registered'
open(m, 'w', encoding='utf8').write(t2)
j = open(b, encoding='utf8').read()
j2 = j.replace('MedWidgetProvider.class, ', '')
j2 = re.sub(r'\n\s*"medTitle","medMain","medSub",', '', j2)
assert 'MedWidgetProvider' not in j2, 'bridge still references MedWidgetProvider'
assert 'medTitle' not in j2 and 'medMain' not in j2 and 'medSub' not in j2, 'bridge still carries med keys'
open(b, 'w', encoding='utf8').write(j2)
PY
    if grep -rIl "MedWidgetProvider\|widget_med_info\|wg_med_\|medTitle\|medMain\|medSub" android/app/src 2>/dev/null; then
      echo "ERROR: medication widget references remain" >&2; exit 1
    fi
    echo "play-strip-health: medication widget removed"
    ;;
  restore)
    [ -d "$BAK" ] || exit 0
    cp "$BAK/AndroidManifest.xml" "$MANIFEST"
    cp "$BAK/WidgetBridgePlugin.java" "$BRIDGE"
    for f in "${FILES[@]}"; do [ -f "$BAK/files/$f" ] && mv "$BAK/files/$f" "$MAIN/$f"; done
    rm -rf "$BAK"
    ;;
  *) echo "usage: $0 apply|restore" >&2; exit 2 ;;
esac
