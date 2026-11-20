#!/usr/bin/env bash
set -euo pipefail

candidate=${1:?Expected the signed Release APK path}
repo=iamahmedgamal/Rafeeq-eg
test -s "$candidate"
if [[ -z "${GH_TOKEN:-}" ]]; then
  echo "::error::A public release token with write access to Rafeeq-eg is required."
  exit 1
fi

title=$(node scripts/android-release-title.mjs)
version=$(node -p "require('./public/version.json').version")
build=$(node -p "require('./public/version.json').build")
tag="v$version"
apksigner=$(find "$ANDROID_HOME/build-tools" -type f -name apksigner | sort -V | tail -n 1)
test -x "$apksigner"
aapt="$(dirname "$apksigner")/aapt"
test -x "$aapt"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/baseline" "$work/public"

metadata() {
  "$aapt" dump badging "$1" | awk -F"'" '/^package: / {print $2, $4, $6}'
}

approved=android-src/release-signer.sha256
bash scripts/verify-apk-signer.sh "$apksigner" "$approved" "$candidate"
read -r package candidate_build candidate_version <<< "$(metadata "$candidate")"
if [[ "$package" != eg.rafeeq.app || "$candidate_build" != "$build" || "$candidate_version" != "$version" ]]; then
  echo "::error::APK package, build or version does not match the release manifest."
  exit 1
fi

gh release download --repo "$repo" --pattern rafeeq.apk --dir "$work/baseline"
baseline="$work/baseline/rafeeq.apk"
bash scripts/verify-apk-signer.sh "$apksigner" "$approved" "$baseline"
read -r baseline_package baseline_build _ <<< "$(metadata "$baseline")"
if [[ "$baseline_package" != "$package" || ! "$baseline_build" =~ ^[0-9]+$ || "$build" -le "$baseline_build" ]]; then
  echo "::error::Release build must be newer than the currently published APK for $package."
  exit 1
fi

# GitHub CLI uploads the assets to a draft before publishing a new release.
asset="$work/rafeeq.apk"
cp "$candidate" "$asset"
digest=$(sha256sum "$asset" | cut -d ' ' -f 1)
signer=$(cat "$approved")
manifest="$work/android-release.json"
node -e 'const {version,build,notes}=require("./public/version.json"); console.log(JSON.stringify({version,build,notes,packageName:"eg.rafeeq.app",apkSha256:process.argv[1],signer:process.argv[2]}))' "$digest" "$signer" > "$manifest"
gh release create "$tag" "$asset" "$manifest" --repo "$repo" --title "$title" --latest \
  --notes "Android Release v$version (Build $build)"
gh release download --repo "$repo" --pattern rafeeq.apk --dir "$work/public"
cmp "$asset" "$work/public/rafeeq.apk"
gh release download "$tag" --repo "$repo" --pattern android-release.json --dir "$work/public"
cmp "$manifest" "$work/public/android-release.json"
printf '## %s\n\nhttps://github.com/%s/releases/download/%s/rafeeq.apk\n' "$title" "$repo" "$tag" >> "$GITHUB_STEP_SUMMARY"

if ! GH_TOKEN="$RELEASE_GITHUB_TOKEN" gh release create "$tag" "$asset" --repo "$GITHUB_REPOSITORY" \
  --target "$GITHUB_SHA" --title "$title" --notes "Android Release v$version (Build $build)"; then
  echo "::warning::The APK is available in Rafeeq-eg. Mirroring to the private repository failed."
fi
