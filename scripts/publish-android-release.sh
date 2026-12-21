#!/usr/bin/env bash
set -euo pipefail

candidate=${1:?Expected the signed Release APK}
plan=${2:?Expected the verified Android release plan}
repo=iamahmedgamal/Rafeeq-eg
test -s "$candidate"
if [[ -z "${GH_TOKEN:-}" ]]; then
  echo "::error::PUBLIC_RELEASE_TOKEN or GH_PAT needs write access to Rafeeq-eg releases."
  exit 1
fi

version=$(node -p 'require(process.argv[1]).version' "$plan")
build=$(node -p 'require(process.argv[1]).build' "$plan")
title="Rafeeq v$version (Build $build) — Android Release"
tag="v$version"
apksigner=$(find "$ANDROID_HOME/build-tools" -type f -name apksigner | sort -V | tail -n 1)
test -x "$apksigner"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/staged"

approved=android-src/release-signer.sha256
bash scripts/verify-apk-signer.sh "$apksigner" "$approved" "$candidate"
metadata=$("$(dirname "$apksigner")/aapt" dump badging "$candidate" | awk -F"'" '/^package: / {print $2, $4, $6}')
read -r package candidate_build candidate_version <<< "$metadata"
if [[ "$package" != eg.rafeeq.app || "$candidate_build" != "$build" || "$candidate_version" != "$version" ]]; then
  echo "::error::Signed APK does not match the release plan."
  exit 1
fi

metadata=$(bash scripts/read-public-android-apk.sh "$work/baseline.apk")
read -r previous_package previous_build previous_version <<< "$metadata"
expected_baseline=$(node -p 'require(process.argv[1]).baselineBuild' "$plan")
expected_version=$(node -p 'require(process.argv[1]).baselineVersion' "$plan")
expected_digest=$(node -p 'require(process.argv[1]).baselineSha256' "$plan")
previous_digest=$(sha256sum "$work/baseline.apk" | cut -d ' ' -f 1)
if [[ "$previous_package" != "$package" || "$previous_build" != "$expected_baseline" ||
      "$previous_version" != "$expected_version" || "$previous_digest" != "$expected_digest" || "$build" -le "$previous_build" ]]; then
  echo "::error::Public APK changed since the upgrade test; rerun against the new baseline."
  exit 1
fi
# A token that exists but cannot reach the release repo fails here first, and a bare gh error at this point reads as a
# broken script rather than as an access problem. Name it, and name the thing to check.
if ! previous_tag=$(gh release view --repo "$repo" --json tagName --jq .tagName 2>"$work/gh-release-error.txt"); then
  echo "::error::Cannot read releases in $repo. Check that PUBLIC_RELEASE_TOKEN (or GH_PAT) still has write access to that repository. gh said: $(tr '\n' ' ' < "$work/gh-release-error.txt" | cut -c1-300)"
  exit 1
fi
test "$previous_tag" = "v$previous_version"
asset="$work/rafeeq.apk"
manifest="$work/android-release.json"
cp "$candidate" "$asset"
digest=$(sha256sum "$asset" | cut -d ' ' -f 1)
size=$(wc -c < "$asset" | tr -d '[:space:]')
signer=$(cat "$approved")
# One writer for the receipt, and it validates the bytes it wrote before anything is published.
# The app refuses a manifest whose apkUrl is not the versioned release URL (src/utils/updater.js
# checkForAppUpdate), and the receipt published beside the APK carried no apkUrl at all: it only
# worked because server/_androidRelease.js derives apkUrl on the way out. Anything that served the
# asset itself handed the app a manifest it rejects, so the writer now fails the release instead.
node scripts/android-release-manifest.mjs "$plan" "$manifest" "$repo" "$digest" "$signer" "$size"

# A failed draft/upload leaves the former public alias in place.
notes="Android Release v$version (Build $build) · Source $GITHUB_SHA · SHA-256 $digest · $size bytes"
if draft=$(gh release view "$tag" --repo "$repo" --json isDraft --jq .isDraft 2>/dev/null); then
  if [[ "$draft" != true ]]; then
    echo "::error::Refusing to replace a published release: $tag."
    exit 1
  fi
  gh release edit "$tag" --repo "$repo" --title "$title" --notes "$notes"
  gh release upload "$tag" "$asset" --repo "$repo" --clobber
else
  gh release create "$tag" "$asset" --draft --repo "$repo" --title "$title" --notes "$notes"
fi
gh release download "$tag" --repo "$repo" --pattern rafeeq.apk --dir "$work/staged"
cmp "$asset" "$work/staged/rafeeq.apk"

rollback() {
  local status=$?
  if [[ "$status" -ne 0 ]]; then
    gh release edit "$previous_tag" --repo "$repo" --latest && gh release edit "$tag" --repo "$repo" --draft ||
      echo "::error::Automatic rollback failed; restore $previous_tag as Latest from Rafeeq-eg releases."
  fi
  rm -rf "$work"
}
trap rollback EXIT
gh release edit "$tag" --repo "$repo" --draft=false --latest
official=false
max_attempts=30
for attempt in $(seq 1 "$max_attempts"); do
  latest_loc=$(curl -sIL -o /dev/null -w '%{url_effective}' -H 'Cache-Control: no-cache' -H 'Pragma: no-cache' "https://github.com/$repo/releases/latest" || true)
  # Diagnostics only (public URLs, no tokens): where the download alias points and its cache headers.
  alias_probe=$(curl -sIL -o /dev/null -w 'status=%{http_code} final=%{url_effective}' -H 'Cache-Control: no-cache' "https://github.com/$repo/releases/latest/download/rafeeq.apk" | sed 's/[?].*$//' || true)
  echo "Attempt $attempt/$max_attempts: latest=${latest_loc%%\?*} alias[$alias_probe]"
  curl -sIL -o /dev/null -D - -H 'Cache-Control: no-cache' "https://github.com/$repo/releases/latest/download/rafeeq.apk" 2>/dev/null | grep -iE '^(age|cache-control|etag|last-modified|x-cache|content-length):' | tail -6 | sed 's/^/  header: /' || true
  if [[ "$latest_loc" == *"/releases/tag/$tag"* ]]; then
    if bash scripts/read-public-android-apk.sh "$work/official.apk" && cmp -s "$asset" "$work/official.apk"; then
      official=true
      break
    fi
  else
    echo "Waiting for GitHub /releases/latest to switch to $tag (attempt $attempt/$max_attempts, currently: $latest_loc)..."
  fi
  sleep 12
done
if [[ "$official" != true ]]; then
  echo "::error::The public latest APK does not match the signed build. Restoring the previous release."
  exit 1
fi
# Rafeeq only announces this release once this receipt becomes public.
gh release upload "$tag" "$manifest" --repo "$repo"
gh release download "$tag" --repo "$repo" --pattern android-release.json --dir "$work/staged"
cmp "$manifest" "$work/staged/android-release.json"
# The app learns about this release from settings/app, read by /api/account?action=app_update. The fields come from the
# manifest that just became public - never from a form - so they cannot name a version the release is not. This runs
# before the summary line because a release the app cannot see is not published, it is only uploaded.
node scripts/write-release-settings.mjs "$manifest" "$repo"
published=$(gh release view "$tag" --repo "$repo" --json publishedAt --jq .publishedAt)
printf '## %s\n\nPublic APK verified · %s bytes · SHA-256 `%s` · %s · source `%s`\n\nhttps://github.com/%s/releases/latest/download/rafeeq.apk\n' "$title" "$size" "$digest" "$published" "$GITHUB_SHA" "$repo" >> "$GITHUB_STEP_SUMMARY"
trap 'rm -rf "$work"' EXIT

if ! GH_TOKEN="$RELEASE_GITHUB_TOKEN" gh release create "$tag" "$asset" --repo "$GITHUB_REPOSITORY" \
  --target "$GITHUB_SHA" --title "$title" --notes "Android Release v$version (Build $build)"; then
  echo "::warning::The verified public APK is available. Mirroring to the private repository failed."
fi
