# Rafeeq publish-day checklist

> **Ordering rule: publish the GitHub APK release first, then build the website.** The website build renders `install.html` from the latest published release and bakes its version, file size, publish date, download URL, and available verification hashes into the page. Building the website before the GitHub release leaves the public install page describing the previous APK.

Use this checklist only after Ahmed says to publish. All Android builds are local. Never use GitHub Actions to build. Do not change the app ID, signing keys, or Google services keys.

**Temporary channel until Play ships:** Ahmed's decision is to put the APK on the website as a temporary download, and only after Muse says the build is 100% ready and cleared for publishing. Nothing in this checklist authorizes a build or a release before that word; the install page stays as it is until then.

## 1. Freeze and identify the exact candidate

- Pick one reviewed source commit. Record its full commit SHA and confirm the test sign-offs refer to that exact SHA.
- Keep the exact tested files: the signed website APK and, if Play is in scope, the Play AAB. For each file record its SHA-256, byte size, package name, `versionName`, `versionCode`, and signer/upload-certificate evidence appropriate to that distribution channel.
- Compare the local tested APK's bytes with the APK that is later staged for the GitHub release. Compare the Play AAB's bytes with the AAB later uploaded to Play. A tag, filename, source commit, or version number by itself does not prove binary identity.
- If the exact artifact that passed the agreed checks is missing, the candidate changed, or any sign-off names a different source SHA, stop. Rebuild locally and repeat the required checks before publishing.

## 2. Build and validate the website APK locally

- Use the approved release plan and `scripts/build-local-release.sh <versionName> <versionCode>` with the existing approved release signing setup. Never expose or replace signing secrets or keys.
- Read the output APK's actual package, `versionName`, `versionCode`, signer fingerprint, SHA-256, and size from the file. Confirm package `eg.rafeeq.app`, that the signer matches `android-src/release-signer.sha256`, and that the version fields match the approved plan.
- Run the release checks and any required install/update smoke checks against the exact output. Preserve that exact APK and its measurements for step 3.

## 3. Publish and verify the GitHub release

- In `iamahmedgamal/Rafeeq-eg`, publish the approved version tag `v<versionName>` with the exact APK from step 2 named `rafeeq.apk`. The GitHub release must be a real published release, not a test tag, draft, or prerelease.
- Publish `android-release.json` beside the APK. It must describe those exact bytes and include: `version`, `build`, `packageName`, versioned `apkUrl`, `apkSha256`, `signer`, `size`, `commitSha`, and `workflowRunId` (empty is acceptable for a local build).
- Use `scripts/publish-android-release.sh`'s validation sequence when applicable: verify candidate signer/package/version/build, verify the previous public baseline has not changed, stage the release, download and compare the staged file byte-for-byte, set it as latest, then verify that `/releases/latest/download/rafeeq.apk` resolves to the same bytes and that the receipt is served.
- If any public alias, receipt, digest, signer, or byte comparison fails, do not proceed to the website build or announce an update. Restore the previous GitHub release as Latest if the release script did not do so.

## 4. Update the website version source, then build and deploy it

- After step 3 succeeds, write the approved release's website `versionName` and website `versionCode` into `public/version.json`. Keep `apkUrl` pointed at the public `rafeeq.apk` latest-download alias. The website version code may intentionally differ from the Play version code; use the approved release plan, not an assumed shared number.
- Use `scripts/write-release-version.mjs <android-plan.json>` where appropriate to keep `public/version.json`, `package.json`, and the `public/sw.js` cache name in sync. Regenerate `public/licences/index.html` with `node licences/build.mjs`; run the licence/generated-file checks and release gate. Confirm the release number fields and cache version before deploying.
- Build the website locally. `vite.config.js` calls `scripts/install-meta.mjs` during the Vite build; it reads the latest published GitHub release and renders the release-specific version, APK size, publish date, download URL, and available SHA-256/signer section into `dist/install.html`.
- Update the `rafeeq-eg` Cloudflare Pages environment variables `VITE_ANDROID_RELEASE_BUILD` and `VITE_ANDROID_RELEASE_VERSION` to the approved release's build and version in the same moment as the deploy. They live outside the repo and no script in the release plan writes them; left stale they announce a build that does not exist.
- Deploy the verified website build to the Rafeeq Cloudflare Pages production project using its approved deployment path. Then read the live `/install.html` and `/version.json`, follow the actual download link, and verify the displayed version, metadata, and APK bytes match the GitHub release from step 3. Do not assume a successful deploy means its generated install page is correct.

## 5. Reconcile runtime update settings and dashboard metrics

- Read the served release manifest at `/api/account?action=android_release`. Confirm its version, build, package, APK URL, APK SHA-256, and signer match the published `android-release.json` and public APK.
- Review Firestore `settings/app` release fields (`latestVersion`, `latestBuild`, `apkUrl`, `apkSha256`, `minSupportedBuild`, `updateMode`, and release notes) through the approved dashboard workflow. The app uses the verified published manifest first; stored values are fallbacks/settings, so do not replace them mechanically. If a fallback or minimum supported build must change, stage and review those exact values before saving. Saving settings does not publish the APK or send an update notification.
- The dashboard download headline reads GitHub's APK asset `download_count` values from published releases; it is not a manually entered total. Refresh and confirm the new published release appears separately from any newer test tag. Preserve the wording that GitHub download counts include owner/test downloads and cannot be split by date. Do not describe downloads as installs.
- If an update notification is part of the approved release, send it only after the verified public APK and live website are correct. Check its wording and audience against the owner's authorization; a published release alone is not permission to notify.

## 6. Publish the Play AAB only if it is in scope and approved

- Build the Play variant locally from the approved source commit with `scripts/build-play-aab.sh` and the approved plan. Confirm `versionName`, Play `versionCode`, package `eg.rafeeq.app`, expected Play content exclusions (including health/medical content), and artifact integrity. Keep Play version numbering distinct from the website APK numbering where the release plan intentionally does so.
- Read the last consumed `versionCode` from Play Console before uploading. The number in `android-src/distributed-builds.json` is a repo ledger, not Console evidence, and Play refuses a code lower than the one already served; that mistake cannot be undone.
- Upload the exact verified AAB to the approved Play track. Verify the active track and serving version code in Play Console after review/rollout. Do not infer a serving release from a source tag, a draft, an AAB sitting locally, or a Console upload that is still in review.
- Production access, test-track status, product activation, and any purchase test are separate gates. Do not activate a Play product or change its catalog as part of publishing an APK unless that action is separately approved.

## Evidence to retain for the handoff

Record the tested source commit; each artifact's path/identity, size, SHA-256, package, versionName, versionCode, and signer evidence; the GitHub release URL and asset URLs; the manifest values; the live install-page and version endpoint checks; the Cloudflare deployment identifier/status; and the Play track/version if applicable. Keep build credentials out of logs, notes, and chat. Report what actually shipped and any remaining verification gap.
