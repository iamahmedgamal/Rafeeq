#!/usr/bin/env bash
set -euo pipefail
apk=${1:?Expected download path}
tools=$(find "$ANDROID_HOME/build-tools" -type f -name apksigner | sort -V | tail -n 1)
test -x "$tools"
curl --fail --silent --show-error --location --retry 3 --connect-timeout 15 --max-time 130 --proto '=https' --proto-redir '=https' \
  -H 'Cache-Control: no-cache' -H 'Pragma: no-cache' \
  'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk' -o "$apk"
bash scripts/verify-apk-signer.sh "$tools" android-src/release-signer.sha256 "$apk" >&2
"$(dirname "$tools")/aapt" dump badging "$apk" | awk -F"'" '/^package: / {print $2, $4, $6}'
