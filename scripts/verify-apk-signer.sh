#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "Usage: verify-apk-signer.sh <apksigner> <official.apk> <candidate.apk>" >&2
  exit 2
fi

apksigner=$1
certificate_fingerprints() {
  LC_ALL=C "$apksigner" verify --print-certs "$1" |
    awk '/^Signer #[0-9]+ certificate SHA-256 digest: [0-9a-fA-F]+$/ && length($NF) == 64 { print tolower($NF) }' |
    sort -u
}

if ! official=$(certificate_fingerprints "$2") || [[ -z "$official" ]]; then
  echo "::error::Could not verify or read the published Rafeeq APK signing certificate." >&2
  exit 1
fi
if ! candidate=$(certificate_fingerprints "$3") || [[ -z "$candidate" ]]; then
  echo "::error::Could not verify or read the beta APK signing certificate." >&2
  exit 1
fi

# Certificate fingerprints are public metadata. Print only the validated SHA-256 digests.
while IFS= read -r fingerprint; do
  printf 'Published APK signer SHA-256: %s\n' "$fingerprint"
done <<< "$official"
while IFS= read -r fingerprint; do
  printf 'Beta APK signer SHA-256: %s\n' "$fingerprint"
done <<< "$candidate"

if [[ "$official" != "$candidate" ]]; then
  echo "::error::The beta APK signing certificate does not match the published Rafeeq APK." >&2
  exit 1
fi
echo "Verified: beta APK certificate SHA-256 matches the published Rafeeq APK."
