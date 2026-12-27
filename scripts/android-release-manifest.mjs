// The release receipt published beside the APK in iamahmedgamal/Rafeeq-eg.
//
// Three places read this file's shape:
//   - the app, src/utils/updater.js checkForAppUpdate(): packageName, semver version,
//     integer build, 64 lowercase hex apkSha256, and apkUrl pinned to the versioned
//     release URL. A manifest missing apkUrl is rejected with invalid_update_manifest.
//   - the site's API, server/_androidRelease.js readAssetRelease(), which re-serves it.
//   - scripts/publish-android-release.sh, which writes it.
//
// The writer used to omit apkUrl and nothing checked the file it produced, so the
// published asset only worked because the API derived apkUrl on the way out. Anything
// that served the asset itself handed the app a manifest it refuses. This module is
// the single writer, and it validates the bytes it wrote before the release goes public.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const PACKAGE_NAME = 'eg.rafeeq.app'

// The exact URL checkForAppUpdate() compares against. Built from the same repo and tag
// the release is published under, never from a string a human typed.
export function apkUrlFor(repo, version) {
  return `https://github.com/${repo}/releases/download/v${version}/rafeeq.apk`
}

// The six fields `settings/app` must carry for the app to be told there is an update, derived from the same manifest the
// release publishes (21 Dec 2026). They used to be typed into the dashboard by hand and had drifted to 2.10.56/398 while
// the published release was 2.12.0/462 - a stale answer that looks authoritative. One manifest in, six fields out: the
// numbers cannot disagree with the release because they are the release.
//
// `updateMode` is mandatory because that is what the owner asked for on the website channel: everyone who has the app is
// told to update, not invited to.
export const RELEASE_SETTING_KEYS = Object.freeze(['latestVersion', 'latestBuild', 'apkUrl', 'apkSha256', 'updateMode', 'minSupportedBuild'])

// The floor is a promise that a build someone is on can still be replaced. A floor above the build the public channel
// serves locks out everyone below it with nothing to move to, so the number is checked against the live channel at the
// moment of writing (21 Dec 2026). Pure, so the rule can be tested without a network.
export function floorProblem(floor, publicBuild) {
  const f = Number(floor)
  const pub = Number(publicBuild)
  if (!Number.isSafeInteger(f) || f < 0) return 'floor-not-a-build'
  if (!Number.isSafeInteger(pub) || pub <= 0) return 'public-build-unknown'
  if (f > pub) return 'floor-above-public-build'
  return null
}

// The app opens manifest.apkUrl and nothing else, so the bytes at that exact URL are what a forced update downloads. A
// mandatory screen behind a link that does not serve the build is a locked app with nothing to install, so the URL is
// fetched for real before the switch is set (owner, 21 Dec 2026): a 200 carrying the manifest's own byte count and
// digest, not the presence of an asset in the release. Returns the reason it fails, or null when the link serves it.
export async function apkLinkProblem(manifest, doFetch = fetch) {
  const url = String((manifest && manifest.apkUrl) || '')
  if (!url) return 'apk-url-missing'
  const expectedSize = Number(manifest && manifest.size)
  const expectedSha = String((manifest && manifest.apkSha256) || '')
  let res
  try {
    res = await doFetch(url, { redirect: 'follow', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } })
  } catch (e) {
    return 'apk-url-unreachable: ' + String((e && e.message) || e).slice(0, 120)
  }
  if (!res || !res.ok) return 'apk-url-status-' + (res && res.status ? res.status : 'none')
  let bytes
  try { bytes = new Uint8Array(await res.arrayBuffer()) } catch { return 'apk-url-body-unreadable' }
  if (Number.isSafeInteger(expectedSize) && expectedSize > 0 && bytes.length !== expectedSize) {
    return `apk-url-bytes-${bytes.length}-not-${expectedSize}`
  }
  if (/^[a-f0-9]{64}$/.test(expectedSha)) {
    if (createHash('sha256').update(bytes).digest('hex') !== expectedSha) return 'apk-url-digest-mismatch'
  }
  return null
}

export function releaseSettingsFields(manifest, { updateMode = 'mandatory', minSupportedBuild = 0 } = {}) {
  if (!manifest || typeof manifest !== 'object') throw new Error('no release manifest')
  if (!/^\d+\.\d+\.\d+$/.test(String(manifest.version || ''))) throw new Error('release version is not semver')
  const build = Number(manifest.build)
  if (!Number.isSafeInteger(build) || build <= 0) throw new Error('release build is not a positive integer')
  if (!/^[a-f0-9]{64}$/.test(String(manifest.apkSha256 || ''))) throw new Error('release sha256 is not 64 lowercase hex')
  // A release published before the manifest carried apkUrl (v2.11.1, 19 Dec 2026) has none. The address is not a fact
  // to guess: it is the release's own tag and asset name, which is what apkUrlFor builds, so the field is derived from
  // the version. A manifest that names a different address is still refused - that one disagrees with itself.
  const expected = apkUrlFor(manifest.repo || 'iamahmedgamal/Rafeeq-eg', manifest.version)
  if (manifest.apkUrl && manifest.apkUrl !== expected) throw new Error('release apkUrl does not point at its own version')
  if (!['mandatory', 'optional', 'silent'].includes(updateMode)) throw new Error('unknown update mode')
  const floor = Number(minSupportedBuild)
  if (!Number.isSafeInteger(floor) || floor < 0 || floor > build) throw new Error('minSupportedBuild is not a build at or below this one')
  return {
    latestVersion: manifest.version,
    latestBuild: build,
    apkUrl: expected,
    apkSha256: manifest.apkSha256,
    updateMode,
    minSupportedBuild: floor,
  }
}

export function buildAndroidReleaseManifest({ version, build, notes, apkSha256, signer, size, commitSha, workflowRunId, repo }) {
  return {
    version,
    build,
    notes: typeof notes === 'string' ? notes : '',
    packageName: PACKAGE_NAME,
    apkUrl: apkUrlFor(repo, version),
    apkSha256,
    signer,
    size: Number(size),
    commitSha: commitSha || '',
    workflowRunId: workflowRunId || ''
  }
}

// The conditions src/utils/updater.js applies before it offers an update, applied to the
// file itself. Returns the list of failures; empty means the app will accept it.
// The document /api/account?action=android_release serves. It used to be written only by that endpoint's own background
// refresh, which reads the receipt back from GitHub's CDN; on 27 Dec 2026 the receipt and the APK were both replaced and
// the refresh never landed, so the endpoint kept serving build 493 with stale:true while the download link it named was
// already serving 531. The release writer now writes this document in the same commit as settings/app, from the same
// manifest, so the two endpoints cannot describe different releases.
export function androidReleaseDoc(manifest, verifiedAt) {
  if (!manifest || typeof manifest !== 'object') throw new Error('no release manifest')
  if (!/^\d+\.\d+\.\d+$/.test(String(manifest.version || ''))) throw new Error('release version is not semver')
  const build = Number(manifest.build)
  if (!Number.isSafeInteger(build) || build <= 0) throw new Error('release build is not a positive integer')
  if (!/^[a-f0-9]{64}$/.test(String(manifest.apkSha256 || ''))) throw new Error('release sha256 is not 64 lowercase hex')
  if (!/^[a-f0-9]{64}$/.test(String(manifest.signer || ''))) throw new Error('release signer is not a certificate digest')
  if (!Number.isSafeInteger(Number(manifest.size)) || Number(manifest.size) <= 0) throw new Error('release size is not a positive integer')
  if (!/^https:\/\/github\.com\//.test(String(manifest.apkUrl || ''))) throw new Error('release apkUrl is not a github download')
  return {
    version: manifest.version,
    build,
    packageName: manifest.packageName || PACKAGE_NAME,
    signer: manifest.signer,
    apkSha256: manifest.apkSha256,
    size: Number(manifest.size),
    apkUrl: manifest.apkUrl,
    ...(/^[a-f0-9]{40}$/.test(String(manifest.commitSha || '')) ? { commitSha: manifest.commitSha } : {}),
    ...(/^\d{1,20}$/.test(String(manifest.workflowRunId || '')) ? { workflowRunId: String(manifest.workflowRunId) } : {}),
    ...(typeof manifest.notes === 'string' ? { notes: manifest.notes.slice(0, 4000) } : {}),
    verifiedAt,
  }
}

export function releaseManifestProblems(manifest, { version, size, repo }) {
  const problems = []
  const data = manifest || {}
  const expected = apkUrlFor(repo, version)
  if (data.packageName !== PACKAGE_NAME) problems.push(`packageName=${JSON.stringify(data.packageName)}`)
  if (typeof data.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(data.version)) problems.push(`version=${JSON.stringify(data.version)}`)
  if (data.version !== version) problems.push(`version=${JSON.stringify(data.version)} but the release tag is v${version}`)
  if (!Number.isInteger(data.build) || data.build <= 0) problems.push(`build=${JSON.stringify(data.build)}`)
  if (!/^[a-f0-9]{64}$/.test(String(data.apkSha256 || ''))) problems.push('apkSha256 is not 64 lowercase hex')
  if (!/^[a-f0-9]{64}$/.test(String(data.signer || ''))) problems.push('signer is not 64 lowercase hex')
  if (data.apkUrl !== expected) problems.push(`apkUrl=${JSON.stringify(data.apkUrl)} expected ${expected}`)
  if (Number(data.size) !== Number(size)) problems.push(`size=${JSON.stringify(data.size)} but the uploaded APK is ${size} bytes`)
  return problems
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , planPath, outPath, repo, apkSha256, signer, size] = process.argv
  if (!planPath || !outPath || !repo || !apkSha256 || !signer || !size) {
    console.error('usage: android-release-manifest.mjs <plan.json> <out.json> <repo> <apkSha256> <signer> <size>')
    process.exit(2)
  }
  const plan = JSON.parse(readFileSync(planPath, 'utf8'))
  const manifest = buildAndroidReleaseManifest({
    version: plan.version,
    build: plan.build,
    notes: plan.notes,
    apkSha256,
    signer,
    size,
    commitSha: process.env.GITHUB_SHA,
    workflowRunId: process.env.GITHUB_RUN_ID,
    repo
  })
  writeFileSync(outPath, JSON.stringify(manifest))
  const problems = releaseManifestProblems(JSON.parse(readFileSync(outPath, 'utf8')), { version: plan.version, size, repo })
  if (problems.length) {
    console.error('::error::android-release.json would be rejected by the app updater (src/utils/updater.js): ' + problems.join('; '))
    process.exit(1)
  }
  if (!/^[a-f0-9]{40}$/.test(String(manifest.commitSha || ''))) console.error('::warning::commitSha is not a 40-character commit; GITHUB_SHA was ' + JSON.stringify(process.env.GITHUB_SHA || ''))
  console.log('android-release.json validated: v' + manifest.version + ' build ' + manifest.build + ' ' + manifest.size + ' bytes ' + manifest.apkUrl)
}
