import test from 'node:test'
import assert from 'node:assert/strict'
import { releaseSettingsFields, buildAndroidReleaseManifest, apkUrlFor, RELEASE_SETTING_KEYS } from '../scripts/android-release-manifest.mjs'

// 21 Dec 2026: settings/app carried 2.10.56/398 while the published release was 2.12.0/462, so app_update told devices
// about a release that was two versions old. The six fields are now derived from the manifest the release publishes, so
// they cannot disagree with it, and the mode is mandatory because that is what the owner asked for on this channel.
const manifest = () => buildAndroidReleaseManifest({
  version: '2.12.0', build: 463, notes: '', apkSha256: 'a'.repeat(64), signer: 'x', size: 1, commitSha: 'b'.repeat(40),
  workflowRunId: '1', repo: 'iamahmedgamal/Rafeeq-eg',
})

test('the six fields come out of the manifest, not out of a form', () => {
  const fields = releaseSettingsFields(manifest())
  assert.deepEqual(Object.keys(fields).sort(), [...RELEASE_SETTING_KEYS].sort())
  assert.equal(fields.latestVersion, '2.12.0')
  assert.equal(fields.latestBuild, 463)
  assert.equal(fields.apkUrl, apkUrlFor('iamahmedgamal/Rafeeq-eg', '2.12.0'))
  assert.equal(fields.apkSha256, 'a'.repeat(64))
  assert.equal(fields.updateMode, 'mandatory', 'everyone who has the app is told, not invited')
})

test('a manifest that disagrees with itself is refused, not written', () => {
  const wrongUrl = { ...manifest(), apkUrl: apkUrlFor('iamahmedgamal/Rafeeq-eg', '2.11.4') }
  assert.throws(() => releaseSettingsFields(wrongUrl), /apkUrl/)
  assert.throws(() => releaseSettingsFields({ ...manifest(), version: '2.12' }), /semver/)
  assert.throws(() => releaseSettingsFields({ ...manifest(), build: 0 }), /build/)
  assert.throws(() => releaseSettingsFields({ ...manifest(), apkSha256: 'abc' }), /sha256/)
  assert.throws(() => releaseSettingsFields(manifest(), { updateMode: 'sometimes' }), /update mode/)
})

test('the floor cannot sit above the release it is a floor for', () => {
  assert.throws(() => releaseSettingsFields(manifest(), { minSupportedBuild: 999 }), /minSupportedBuild/)
  assert.equal(releaseSettingsFields(manifest(), { minSupportedBuild: 400 }).minSupportedBuild, 400)
})

// The floor is a promise, and a promise above the public channel is a lockout (21 Dec 2026): every device below it is
// told to update with nothing to move to.
test('a floor above the build the public channel serves is refused', async () => {
  const { floorProblem } = await import('../scripts/android-release-manifest.mjs')
  assert.equal(floorProblem(462, 458), 'floor-above-public-build', 'today the channel serves 458')
  assert.equal(floorProblem(462, 464), null, 'after the build is public the floor passes')
  assert.equal(floorProblem(464, 464), null, 'a floor equal to the published build is allowed')
  assert.equal(floorProblem(-1, 464), 'floor-not-a-build')
  assert.equal(floorProblem(462, 0), 'public-build-unknown')
})
