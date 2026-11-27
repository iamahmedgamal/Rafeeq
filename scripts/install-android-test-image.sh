#!/usr/bin/env bash
set -euo pipefail

sdk_root=${ANDROID_HOME:?Android SDK is required}
api=${ANDROID_TEST_API:-34}
image="system-images;android-${api};google_apis;x86_64"
image_path="$sdk_root/system-images/android-${api}/google_apis/x86_64"
sdkmanager="$sdk_root/cmdline-tools/latest/bin/sdkmanager"
if [[ ! -x "$sdkmanager" ]]; then
  sdkmanager=$(command -v sdkmanager)
fi

for attempt in 1 2 3; do
  echo "Android test image installation attempt $attempt of 3."
  if timeout 8m "$sdkmanager" --sdk_root="$sdk_root" "platform-tools" "$image" &&
    [[ -s "$image_path/package.xml" && -s "$image_path/system.img" ]]; then
    exit 0
  fi
  # Discard only this incomplete image and the SDK manager's staged download.
  rm -rf -- "$image_path" "$sdk_root/.temp"
  if [[ "$attempt" != 3 ]]; then sleep "$((attempt * 15))"; fi
done
echo "::error::Android test image could not be installed. The signed upgrade test is required before publication." >&2
exit 1
