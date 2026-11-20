#!/usr/bin/env bash
set -euo pipefail
package=eg.rafeeq.app
baseline=${1:?}
candidate=${2:?}
plan=${3:?}
baseline_build=$(node -p 'require(process.argv[1]).baselineBuild' "$plan")
candidate_build=$(node -p 'require(process.argv[1]).build' "$plan")
candidate_version=$(node -p 'require(process.argv[1]).version' "$plan")
adb install "$baseline"
before=$(adb shell dumpsys package "$package" | tr -d '\r')
grep -Eq "versionCode=$baseline_build([[:space:]]|$)" <<< "$before"
adb root
adb wait-for-device
test "$(adb shell id -u | tr -d '\r')" = 0
marker="/data/user/0/$package/files/.rafeeq-upgrade-test"
adb shell "mkdir -p /data/user/0/$package/files && printf 'rafeeq-upgrade-ok' > '$marker'"
adb install -r "$candidate"
after=$(adb shell dumpsys package "$package" | tr -d '\r')
grep -Eq "versionCode=$candidate_build([[:space:]]|$)" <<< "$after"
grep -Fq "versionName=$candidate_version" <<< "$after"
test "$(adb shell cat "$marker" | tr -d '\r')" = rafeeq-upgrade-ok
echo "Verified signed install-in-place: $baseline_build → $candidate_build; private data retained."
