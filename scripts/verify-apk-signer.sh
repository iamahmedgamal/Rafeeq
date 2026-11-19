#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "Usage: verify-apk-signer.sh <apksigner> <approved-fingerprint-file> <candidate.apk>" >&2
  exit 2
fi

apksigner=$1
if ! approved=$(cat -- "$2") || [[ ! "$approved" =~ ^[0-9a-f]{64}$ ]]; then
  echo "::error::Expected exactly one approved SHA-256 signing certificate fingerprint." >&2
  exit 1
fi
if ! certificates=$(LC_ALL=C "$apksigner" verify --print-certs "$3"); then
  echo "::error::Could not verify or read the APK signing certificate." >&2
  exit 1
fi

candidate=$(awk '/^Signer #[0-9]+ certificate SHA-256 digest: [0-9a-fA-F]+$/ && length($NF) == 64 { print tolower($NF) }' <<< "$certificates" | sort -u)
sha1=$(awk '/^Signer #[0-9]+ certificate SHA-1 digest: [0-9a-fA-F]+$/ && length($NF) == 40 { print tolower($NF) }' <<< "$certificates" | sort -u)
if [[ -z "$candidate" ]]; then
  echo "::error::The APK signature has no readable SHA-256 certificate fingerprint." >&2
  exit 1
fi

# The APK signer fingerprint is public metadata.
printf 'Approved APK signer SHA-256: %s\n' "$approved"
printf 'Built APK signer SHA-256: %s\n' "$candidate"
printf 'Built APK signer SHA-1: %s\n' "$sha1"

if [[ "$candidate" != "$approved" ]]; then
  echo "::error::The APK signing certificate is not approved for Rafeeq." >&2
  exit 1
fi
echo "Verified: the APK signing certificate matches Rafeeq's approved certificate."
