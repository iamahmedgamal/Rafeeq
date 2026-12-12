#!/usr/bin/env bash
set -euo pipefail
export PATH="${ANDROID_HOME:?}/platform-tools:$PATH"
export ANDROID_AVD_HOME="${RUNNER_TEMP:?}/rafeeq-avd"
export ANDROID_SERIAL=emulator-5554
out="$RUNNER_TEMP/rafeeq-emulator-diagnostics"
mkdir -p "$ANDROID_AVD_HOME" "$out"
emu="${ANDROID_HOME:?}/emulator/emulator"
sdk_tools="$ANDROID_HOME/cmdline-tools/latest/bin"
image='system-images;android-34;google_apis;x86_64'
pid=''

fail() {
  echo "::error title=Android emulator infrastructure::$*"
  exit 1
}
trap 'if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi' EXIT
{
  uname -m
  free -m
  df -h "$RUNNER_TEMP"
  ls -l /dev/kvm
  "$emu" -version
  "$emu" -accel-check
} 2>&1 | tee "$out/host.log" || fail 'KVM or emulator preflight failed.'
[[ -r /dev/kvm && -w /dev/kvm ]] || fail 'The runner cannot access /dev/kvm.'
timeout 20s adb start-server || fail 'ADB server failed to start.'

for attempt in 1 2; do
  name="rafeeq_upgrade_$attempt"
  printf 'Creating a clean Android 34 x86_64 AVD (attempt %s of 2).\n' "$attempt"
  # EMULATOR_DEVICE names a device profile (e.g. pixel_5) when a caller needs a real phone's resolution instead of the
  # default skin; unset keeps the release pipeline's AVD exactly as it was.
  device_args=()
  if [[ -n "${EMULATOR_DEVICE:-}" ]]; then device_args=(--device "$EMULATOR_DEVICE"); fi
  printf 'no\n' | timeout 25s "$sdk_tools/avdmanager" create avd --force --name "$name" --package "$image" "${device_args[@]}" >"$out/avd-$attempt.log" 2>&1 ||
    fail "AVD creation failed. See avd-$attempt.log."
  nohup "$emu" -avd "$name" -port 5554 -accel on -no-window -gpu swiftshader_indirect \
    -no-snapshot -no-boot-anim -no-audio -camera-back none -camera-front none \
    -memory 2048 -cores 2 -partition-size 1024 -no-metrics >"$out/emulator-$attempt.log" 2>&1 </dev/null &
  pid=$!
  deadline=$((SECONDS + 105))
  while ((SECONDS < deadline)) && kill -0 "$pid" 2>/dev/null; do
    booted=$(timeout 4s adb shell getprop sys.boot_completed 2>/dev/null || true)
    if [[ "${booted//$'\r'/}" == 1 ]] && timeout 5s adb shell pm path android >/dev/null 2>&1; then
      timeout 10s adb root >"$out/root.log" 2>&1 || fail 'ADB root request failed.'
      timeout 15s adb wait-for-device || fail 'ADB did not reconnect after restarting adbd.'
      uid=$(timeout 5s adb shell id -u | tr -d '\r') || fail 'ADB identity check failed.'
      [[ "$uid" == 0 ]] || fail 'The test image does not support adb root; private-data survival cannot be checked.'
      printf '%s\n' "$pid" >"$out/pid"
      printf 'Android emulator ready after attempt %s.\n' "$attempt"
      trap - EXIT
      exit 0
    fi
    sleep 3
  done
  timeout 8s adb logcat -d -t 300 >"$out/logcat-$attempt.log" 2>&1 || true
  tail -30 "$out/emulator-$attempt.log"
  timeout 5s adb emu kill >/dev/null 2>&1 || true
  kill "$pid" 2>/dev/null || true
  sleep 2
  kill -KILL "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  pid=''
  rm -rf "$ANDROID_AVD_HOME/${name}.avd" "$ANDROID_AVD_HOME/${name}.ini"
done
fail 'Android did not finish booting within either attempt. The signed APK remains available as a private artifact.'
