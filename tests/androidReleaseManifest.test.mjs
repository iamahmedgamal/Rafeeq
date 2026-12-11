import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAndroidReleaseManifest, releaseManifestProblems, apkUrlFor } from '../scripts/android-release-manifest.mjs'

const repo = 'iamahmedgamal/Rafeeq-eg'
// The numbers of the release published on Dec 8 2026 (v2.10.56, build 398).
const published = {
  version: '2.10.56',
  build: 398,
  notes: '',
  apkSha256: 'e53bd6235e2e5c23643dcec575d48795774d22200405ec1fc4092a597bec07a2',
  signer: '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73',
  size: 18828615,
  commitSha: '7b6f79b3ba22c39739ee1c836c63b4d5203d72fd',
  workflowRunId: '1234567890',
  repo
}
// The shape publish-android-release.sh shipped until this patch: same fields, no apkUrl.
const withoutApkUrl = (() => {
  const { apkUrl, ...rest } = buildAndroidReleaseManifest(published)
  return rest
})()

const olderBuild = { version: '2.10.53', build: 388 }

test('the manifest carries the pinned apkUrl the app compares against', () => {
  const manifest = buildAndroidReleaseManifest(published)
  assert.equal(manifest.apkUrl, 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.10.56/rafeeq.apk')
  assert.equal(manifest.apkUrl, apkUrlFor(repo, manifest.version))
  assert.deepEqual(releaseManifestProblems(manifest, { version: '2.10.56', size: published.size, repo }), [])
})

test('a manifest published without the pinned apkUrl is rejected by the release check', () => {
  // 2026-12-11: the app no longer fetches this manifest (the in-app install path is deleted), so the check that
  // matters is the one the publisher runs. The old shape - same fields, no apkUrl - must still be named as a
  // problem, because the install page and the dashboard read the same file.
  const problems = releaseManifestProblems(withoutApkUrl, { version: published.version, size: published.size, repo })
  assert.ok(problems.some(problem => problem.startsWith('apkUrl=')), 'the missing pinned apkUrl is named: ' + problems.join(', '))
})

test('the writer rejects a manifest whose apkUrl points at another tag', () => {
  const manifest = { ...buildAndroidReleaseManifest(published), apkUrl: apkUrlFor(repo, '2.10.57') }
  const problems = releaseManifestProblems(manifest, { version: '2.10.56', size: published.size, repo })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /apkUrl=/)
})

test('the writer rejects a manifest with no apkUrl at all', () => {
  const problems = releaseManifestProblems(withoutApkUrl, { version: '2.10.56', size: published.size, repo })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /apkUrl=undefined/)
})

test('the writer rejects fields the updater cannot read', () => {
  const base = buildAndroidReleaseManifest(published)
  const cases = [
    [{ ...base, apkSha256: published.apkSha256.toUpperCase() }, /apkSha256/],
    [{ ...base, apkSha256: published.apkSha256.slice(0, 63) }, /apkSha256/],
    [{ ...base, build: '398' }, /build=/],
    [{ ...base, build: 0 }, /build=/],
    [{ ...base, version: '2.10' }, /version=/],
    [{ ...base, packageName: 'com.rafeeq.app' }, /packageName=/],
    [{ ...base, signer: 'not-a-digest' }, /signer/],
    [{ ...base, size: 1 }, /size=/]
  ]
  for (const [manifest, expected] of cases) {
    const problems = releaseManifestProblems(manifest, { version: manifest.version, size: published.size, repo })
    assert.ok(problems.some(problem => expected.test(problem)), `expected a problem matching ${expected} for ${JSON.stringify(manifest)}`)
  }
})
