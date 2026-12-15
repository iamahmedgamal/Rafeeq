#!/usr/bin/env bash
# Frames from the installed trial build. The app is a WebView, so its text never
# reaches uiautomator: every tap here is a coordinate taken from a frame that was
# already captured, and each step keeps its own screenshot so a wrong tap shows.
set -uo pipefail
PKG=${PKG:-eg.rafeeq.app}
OUT=${OUT:-shots}
mkdir -p "$OUT"
shot() { adb shell screencap -p /sdcard/s.png >/dev/null 2>&1; adb pull /sdcard/s.png "$OUT/$1.png" >/dev/null 2>&1; echo "shot $1"; }
tap() { adb shell input tap "$1" "$2" >/dev/null 2>&1; sleep "${3:-4}"; echo "tap $1 $2"; }

adb install -r /tmp/apk/app-release.apk
adb shell am start -n "$PKG/.MainActivity" >/dev/null 2>&1 || adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 14
shot 00-launch

# the first-run intro: its skip button sits at the top-right of the card
tap 936 706 5
shot 01-after-intro

# a second setup sheet follows ("خلينا نظبط رفيق على موبايلك"); its تخطّي sits bottom-right
adb shell input keyevent 4 >/dev/null 2>&1
sleep 2
shot 02-after-back
tap 901 2033 4
shot 03-after-setup-skip
adb shell input keyevent 4 >/dev/null 2>&1
sleep 2
shot 04-home

tap 540 2253 5
shot 05-transit
tap 739 2253 5
shot 06-products
tap 113 2253 4
shot 07-account
tap 938 2253 4
shot 08-home-again
ls -l "$OUT"
