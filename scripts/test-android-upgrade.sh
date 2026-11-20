#!/usr/bin/env bash
set -eEuo pipefail
trap 'echo "::error title=Signed APK upgrade failed::See the previous upgrade verification command."' ERR
package=eg.rafeeq.app
adb="${ANDROID_HOME:?Android SDK is required}/platform-tools/adb"
test -x "$adb"
baseline=${1:?}
candidate=${2:?}
plan=${3:?}
baseline_build=$(node -p 'require(process.argv[1]).baselineBuild' "$plan")
candidate_build=$(node -p 'require(process.argv[1]).build' "$plan")
candidate_version=$(node -p 'require(process.argv[1]).version' "$plan")
[[ "$candidate_build" =~ ^[0-9]+$ && "$baseline_build" =~ ^[0-9]+$ && "$candidate_build" -gt "$baseline_build" ]]
echo "Installing published build $baseline_build."
"$adb" install "$baseline"
before=$("$adb" shell dumpsys package "$package" | tr -d '\r')
grep -Eq "versionCode=$baseline_build([[:space:]]|$)" <<< "$before"
test "$("$adb" shell id -u | tr -d '\r')" = 0
marker="/data/user/0/$package/files/.rafeeq-upgrade-test"
"$adb" shell "mkdir -p /data/user/0/$package/files && printf 'rafeeq-upgrade-ok' > '$marker'"
echo "Installing build $candidate_build in place."
"$adb" install -r "$candidate"
after=$("$adb" shell dumpsys package "$package" | tr -d '\r')
grep -Eq "versionCode=$candidate_build([[:space:]]|$)" <<< "$after"
grep -Fq "versionName=$candidate_version" <<< "$after"
test "$("$adb" shell cat "$marker" | tr -d '\r')" = rafeeq-upgrade-ok
echo "Verified signed install-in-place: $baseline_build → $candidate_build; private data retained."
