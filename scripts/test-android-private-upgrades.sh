#!/usr/bin/env bash
set -eEuo pipefail
: "${GITHUB_REPOSITORY:?}" "${RUNNER_TEMP:?}" "${ANDROID_HOME:?}"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
candidate=${1:?};plan=${2:?}
signer=$(find "$ANDROID_HOME/build-tools" -type f -name apksigner | sort -V | tail -1)
aapt="$(dirname "$signer")/aapt"
# Clean synthetic emulator ONLY between independent baselines, never an owner's device.
[[ "${ANDROID_SERIAL:-}" == emulator-5554 ]]
mkdir -p "$RUNNER_TEMP/private-upgrade-matrix"
completed=0
skipped=0
while IFS='|' read -r -u 3 build run name hash; do
  dir="$RUNNER_TEMP/private-upgrade-matrix/$build";mkdir -p "$dir"
  if [[ "$run" == public ]];then
    gh release download "$name" --repo iamahmedgamal/Rafeeq-eg --pattern rafeeq.apk --output "$dir/app-release.apk"
  else
    # Only an expired baseline (the run or its artifact answers HTTP 404) is skipped, loudly. Any other failure fails the run.
    if probe=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run/artifacts" 2>&1 >/dev/null) ;then :
    elif grep -q 'HTTP 404' <<< "$probe";then
      echo "SKIPPED expired baseline $build"
      printf 'SKIPPED expired baseline %s (run %s artifact no longer available, HTTP 404).\n' "$build" "$run" | tee -a "$GITHUB_STEP_SUMMARY" >> "$RUNNER_TEMP/private-upgrade-matrix/skipped.log"
      skipped=$((skipped+1));continue
    else echo "$probe" >&2;exit 1;fi
    gh run download "$run" --repo "$GITHUB_REPOSITORY" --name "$name" --dir "$dir"
  fi
  apk="$dir/app-release.apk"
  printf '%s  %s\n' "$hash" "$apk" | sha256sum --check --strict
  bash scripts/verify-apk-signer.sh "$signer" android-src/release-signer.sha256 "$apk"
  metadata=$("$aapt" dump badging "$apk")
  grep -F "name='eg.rafeeq.app' versionCode='$build'" <<< "$metadata"
  node - "$plan" "$dir/plan.json" "$build" <<'JS'
const fs=require('fs');const [input,out,build]=process.argv.slice(2);const p=JSON.parse(fs.readFileSync(input));if(p.build<=Number(build))throw Error('Non-monotonic upgrade');fs.writeFileSync(out,JSON.stringify({...p,baselineBuild:Number(build)}))
JS
  adb uninstall eg.rafeeq.app >/dev/null
  bash scripts/test-android-upgrade.sh "$apk" "$candidate" "$dir/plan.json" | tee "$dir/result.log"
  completed=$((completed+1))
  printf 'Verified private %s → candidate; synthetic app-data marker retained.\n' "$build" >> "$GITHUB_STEP_SUMMARY"
done 3<<'BASELINES'
305|public|v2.10.13|7f62cd66c7947ffda4c0b58cb04d051c680a83b91102665be1b5f373962a7089
312|45360474985|Rafeeq-v2.10.14-Build-312-Signed-APK|bc83c32b5582ffcfcb965bb593adcdd64c849f36b9db4c69b6535049e27d4a08
313|45369283175|Rafeeq-v2.10.14-Build-313-Signed-APK|21f2058937d890ed53c380e4088ef146096241f12ec30d49a95a92f2deab123e
315|45394177686|Rafeeq-v2.10.14-Build-315-Signed-APK|0964a0f94eb0eccb5d137557e1d281e7af4b5ca816ea2566f79819a4a4eb0ea2
317|45486068324|Rafeeq-PRIVATE-NONRADIO-v2.10.14-Build-317-Signed-APK|93092fee7c8b4f49273745b922d39627b422b446d0265e65a9edd01fb8f84f5d
BASELINES
test "$((completed+skipped))" -eq 5
test "$completed" -ge 1
echo "Baselines tested: $completed, skipped expired: $skipped" | tee -a "$GITHUB_STEP_SUMMARY"
