#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "Usage: verify-apk-signer.sh <apksigner> <approved-fingerprint-file> <candidate.apk>" >&2
  exit 2
fi

apksigner=$1
apk=$3
if ! approved=$(cat -- "$2") || [[ ! "$approved" =~ ^[0-9a-f]{64}$ ]]; then
  echo "::error::Expected exactly one approved SHA-256 signing certificate fingerprint." >&2
  exit 1
fi
if [[ ! -r "$apk" || ! -s "$apk" ]]; then
  echo "::error::APK file is missing, empty or unreadable: $apk" >&2
  exit 1
fi
if ! certificates=$(LC_ALL=C "$apksigner" verify --print-certs "$apk"); then
  echo "::error::Could not verify or read the APK signing certificate." >&2
  exit 1
fi

# Build Tools 37 labels APK signers by scheme. Older versions use "Signer #1".
# A source stamp is separate from Android's APK signing identity.
fingerprints() {
  LC_ALL=C awk -v hash="$1" -v size="$2" '
    /^[[:space:]]*(Signer #[0-9]+|V[1-4]([.][0-9]+)*[[:space:]].*Signer([[:space:]]+#[0-9]+)?):?[[:space:]]+certificate SHA-(256|1) digest:/ {
      label = "certificate SHA-" hash " digest:"
      if (!index($0, label)) next
      digest = $0
      sub(".*" label "[[:space:]]*", "", digest)
      sub(/[[:space:]]*$/, "", digest)
      if (digest ~ /^([[:xdigit:]][[:xdigit:]]:)+[[:xdigit:]][[:xdigit:]]$/) gsub(/:/, "", digest)
      if (length(digest) == size && digest ~ /^[[:xdigit:]]+$/) print tolower(digest)
      else invalid = 1
    }
    END { if (invalid) exit 1 }
  ' <<< "$certificates" | sort -u
}

if ! candidate=$(fingerprints 256 64); then
  echo "::error::apksigner returned a malformed SHA-256 APK signer fingerprint." >&2
  exit 1
fi
if [[ -z "$candidate" ]]; then
  echo "::error::apksigner verified the APK but returned no recognized SHA-256 APK signer fingerprint." >&2
  exit 1
fi
sha1=$(fingerprints 1 40) || sha1=

# The APK signer fingerprint is public metadata.
printf 'Approved APK signer SHA-256: %s\n' "$approved"
printf 'Built APK signer SHA-256: %s\n' "$candidate"
printf 'Built APK signer SHA-1: %s\n' "${sha1:-unavailable}"

if [[ "$candidate" != "$approved" ]]; then
  echo "::error::The APK signing certificate is not approved for Rafeeq." >&2
  exit 1
fi
echo "Verified: the APK signing certificate matches Rafeeq's approved certificate."
