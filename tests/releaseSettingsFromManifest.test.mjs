import test from 'node:test'
import assert from 'node:assert/strict'
import { versionJsonFromReceipt } from '../scripts/write-version-json.mjs'
import { androidReleaseDoc, releaseSettingsFields, buildAndroidReleaseManifest, apkUrlFor, apkLinkProblem, RELEASE_SETTING_KEYS } from '../scripts/android-release-manifest.mjs'
import { createHash } from 'node:crypto'
import fs from 'node:fs'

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

// 23 Dec 2026: the release that is public today (v2.11.1, build 458) was published on 19 Dec, before the manifest carried
// apkUrl, so the writer refused it and settings/app stayed at 2.10.56/398. The address of a release is its own tag and
// asset name, not a guess: it is derived from the version when the manifest does not name one.
test('a manifest published before apkUrl existed still yields the release own address', () => {
  const old = { version: '2.11.1', build: 458, apkSha256: 'c'.repeat(64), packageName: 'eg.rafeeq.app', signer: 'd'.repeat(64) }
  const fields = releaseSettingsFields(old)
  assert.equal(fields.apkUrl, 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.11.1/rafeeq.apk')
  assert.equal(fields.latestVersion, '2.11.1')
  assert.equal(fields.latestBuild, 458)
  assert.throws(() => releaseSettingsFields({ ...old, apkUrl: apkUrlFor('iamahmedgamal/Rafeeq-eg', '2.11.4') }), /apkUrl/)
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

// A mandatory screen is unskippable, so the URL it points at is proved with a real download before the switch is set
// (owner, 21 Dec 2026). The bytes, not the asset's existence: a release whose asset exists but whose link 404s would
// otherwise lock every device behind a download that never starts.
const body = Buffer.from('signed apk bytes')
const digestOf = b => createHash('sha256').update(b).digest('hex')
const linked = () => ({ ...manifest(), size: body.length, apkSha256: digestOf(body) })
const answers = (init) => async () => new Response(body, init)

test('a link that serves the manifest bytes passes', async () => {
  assert.equal(await apkLinkProblem(linked(), answers({ status: 200 })), null)
})

test('a link that does not serve them is named, never assumed', async () => {
  assert.equal(await apkLinkProblem(linked(), answers({ status: 404 })), 'apk-url-status-404')
  assert.equal(await apkLinkProblem({ ...linked(), apkUrl: '' }), 'apk-url-missing')
  assert.equal(
    await apkLinkProblem({ ...linked(), size: body.length + 1 }, answers({ status: 200 })),
    `apk-url-bytes-${body.length}-not-${body.length + 1}`
  )
  assert.equal(await apkLinkProblem(linked(), async () => new Response(Buffer.from('signed apk bytez'), { status: 200 })), 'apk-url-digest-mismatch')
  const unreachable = async () => { throw new Error('getaddrinfo ENOTFOUND') }
  assert.match(await apkLinkProblem(linked(), unreachable), /^apk-url-unreachable/)
})

test('the release writer describes the same release to both endpoints', () => {
  // 27 Dec 2026: android_release kept serving build 493 under a download link that already served 531, because only its
  // own background refresh wrote that document and the refresh never landed. The writer now writes both documents from
  // one manifest, so this test pins the second document's shape and the fact that the writer commits it.
  const manifest = { version: '2.12.0', build: 531, signer: 'a'.repeat(64), apkSha256: 'b'.repeat(64), size: 17690808,
    apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.12.0/rafeeq.apk',
    commitSha: 'c'.repeat(40), workflowRunId: '52066276561' }
  const doc = androidReleaseDoc(manifest, '2026-12-27T08:30:00Z')
  assert.equal(doc.version, '2.12.0')
  assert.equal(doc.build, 531)
  assert.equal(doc.apkSha256, 'b'.repeat(64))
  assert.equal(doc.size, 17690808)
  assert.equal(doc.apkUrl, manifest.apkUrl)
  assert.equal(doc.signer, 'a'.repeat(64))
  assert.equal(doc.verifiedAt, '2026-12-27T08:30:00Z')
  assert.throws(() => androidReleaseDoc({ ...manifest, signer: 'short' }, 'x'), /signer/)
  assert.throws(() => androidReleaseDoc({ ...manifest, size: 0 }, 'x'), /size/)
  const writer = fs.readFileSync(new URL('../scripts/write-release-settings.mjs', import.meta.url), 'utf8')
  assert.match(writer, /settings\/androidRelease/, 'the writer does not commit settings/androidRelease')
  assert.match(writer, /androidReleaseDoc\(manifest, publishedAt\)/, 'the writer does not build the document from the manifest')
})

test('the web stamp follows the receipt, and leaves the copy a person writes alone', () => {
  // 27 Dec 2026: /version.json still said build 493 after 531 was published, so a web copy would have been offered the
  // build it was already running. The stamp is written from the release receipt by the same job that writes settings/app.
  const base = { version: '2.12.0', build: 493, apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk', bundleUrl: '', notes: 'نص المالك' }
  const out = versionJsonFromReceipt(base, { version: '2.12.0', build: 531, apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.12.0/rafeeq.apk', notes: 'engineering note' })
  assert.equal(out.build, 531)
  assert.equal(out.version, '2.12.0')
  assert.equal(out.apkUrl, 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.12.0/rafeeq.apk')
  assert.equal(out.notes, 'نص المالك', 'the receipt overwrote the notes a person writes')
  assert.equal(out.bundleUrl, '', 'the receipt touched a field it does not own')
  const shipped = JSON.parse(fs.readFileSync(new URL('../public/version.json', import.meta.url), 'utf8'))
  assert.ok(Number(shipped.build) > 493, 'the shipped web stamp still names the previous build')
  const workflow = fs.readFileSync(new URL('../.github/workflows/release-settings.yml', import.meta.url), 'utf8')
  assert.match(workflow, /write-version-json\.mjs/, 'the release job does not move the web stamp')
  assert.match(workflow, /contents: write/, 'the job cannot commit the stamp it writes')
})
