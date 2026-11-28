#!/usr/bin/env bash
# Raises the generated Capacitor 6 Android project to the Google Play target API (36, required for
# new apps and updates from 2026-08-31) and the toolchain that can compile it.
# Usage (repo root, android/ already generated):  play-sdk-bump.sh apply | restore
set -euo pipefail
API=36
AGP=8.10.1
GRADLE=8.11.1
V=android/variables.gradle
B=android/build.gradle
W=android/gradle/wrapper/gradle-wrapper.properties
P=android/gradle.properties
case "${1:-}" in
  apply)
    for f in "$V" "$B" "$W" "$P"; do [ -f "$f" ] && cp "$f" "$f.play-bak"; done
    sed -i -E "s/(compileSdkVersion *= *)[0-9]+/\1$API/; s/(targetSdkVersion *= *)[0-9]+/\1$API/" "$V"
    sed -i -E "s#(com.android.tools.build:gradle:)[0-9.]+#\1$AGP#" "$B"
    sed -i -E "s#gradle-[0-9.]+-(bin|all).zip#gradle-$GRADLE-bin.zip#" "$W"
    grep -q suppressUnsupportedCompileSdk "$P" || echo "android.suppressUnsupportedCompileSdk=$API" >> "$P"
    grep -E "compileSdkVersion|targetSdkVersion" "$V"
    grep -q "compileSdkVersion = $API" "$V" && grep -q "targetSdkVersion = $API" "$V"
    grep -q "gradle:$AGP" "$B"
    grep -q "gradle-$GRADLE-bin.zip" "$W"
    ;;
  restore)
    for f in "$V" "$B" "$W" "$P"; do [ -f "$f.play-bak" ] && mv "$f.play-bak" "$f"; done
    ;;
  *) echo "usage: $0 apply|restore" >&2; exit 2 ;;
esac
