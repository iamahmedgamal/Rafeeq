// The site's download button has to hand over the newest build, whichever repo published it.
//
// 19 Dec 2026: Ahmed built 2.11.1 build 459 and published it on Rafeeq-native, and the site kept serving 2.10.56 from
// 6 December - a regression he saw himself. The strict Rafeeq-eg reader verifies a published signer, and it is right to
// refuse a tag that carries no android-release.json; the fix is a second reader for the repo the builds actually come
// from, ordered by publish date (GitHub's `latest` skips every prerelease), keeping the checks that survive without
// downloading the APK: the asset name encodes version and build, and GitHub's own sha256 digest must be present.
import test from 'node:test'
import assert from 'node:assert/strict'
import { nativeAndroidRelease } from '../server/_androidRelease.js'

const ok = body => async () => ({ ok: true, json: async () => body })

const release = (tag, published, asset) => ({
  tag_name: tag, draft: false, prerelease: true, published_at: published,
  assets: asset ? [{ name: asset.name, state: 'uploaded', size: asset.size, digest: asset.digest, browser_download_url: 'https://github.com/iamahmedgamal/Rafeeq-native/releases/download/' + tag + '/' + asset.name }] : []
})

test('the newest native build wins, by date and not by tag order', async () => {
  const rows = [
    release('rafeeq-release-old', '2026-12-18T17:44:18Z', { name: 'rafeeq-native-2.11.1-build453.apk', size: 11479924, digest: 'sha256:' + 'a'.repeat(64) }),
    release('rafeeq-release-new', '2026-12-19T15:05:48Z', { name: 'rafeeq-native-2.11.1-build459.apk', size: 11676858, digest: 'sha256:' + 'b'.repeat(64) })
  ]
  const out = await nativeAndroidRelease(ok(rows))
  assert.equal(out.version, '2.11.1')
  assert.equal(out.build, 459)
  assert.equal(out.size, 11676858)
  assert.equal(out.signerVerified, false, 'the record says the key was not checked')
})

test('an asset with no digest is not served', async () => {
  const out = await nativeAndroidRelease(ok([release('r', '2026-12-19T15:05:48Z', { name: 'rafeeq-native-2.11.1-build459.apk', size: 1, digest: '' })]))
  assert.equal(out, null)
})

test('an asset name that does not carry the version and build is not served', async () => {
  const out = await nativeAndroidRelease(ok([release('r', '2026-12-19T15:05:48Z', { name: 'app-release.apk', size: 1, digest: 'sha256:' + 'c'.repeat(64) })]))
  assert.equal(out, null)
})

test('a build at or below the baseline is not served', async () => {
  const out = await nativeAndroidRelease(ok([release('r', '2026-12-19T15:05:48Z', { name: 'rafeeq-native-2.8.0-build280.apk', size: 1, digest: 'sha256:' + 'd'.repeat(64) })]))
  assert.equal(out, null)
})

test('a newer native build wins even when the verified release carries no publish date', async () => {
  const { publishedAndroidRelease } = await import('../server/_androidRelease.js')
  const routes = {
    'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/android-release.json': { version: '2.11.1', build: 458, packageName: 'eg.rafeeq.app', apkSha256: 'e'.repeat(64), signer: '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73' },
    'https://api.github.com/repos/iamahmedgamal/Rafeeq-native/releases?per_page=10': [
      { tag_name: 'r', draft: false, prerelease: false, published_at: '2026-12-19T15:05:48Z', assets: [{ name: 'rafeeq-native-2.11.1-build459.apk', state: 'uploaded', size: 11676858, digest: 'sha256:' + 'f'.repeat(64), browser_download_url: 'https://github.com/iamahmedgamal/Rafeeq-native/releases/download/r/rafeeq-native-2.11.1-build459.apk' }] }
    ]
  }
  const fetcher = async url => {
    const body = routes[url]
    return body ? { ok: true, json: async () => body } : { ok: false, status: 404 }
  }
  const out = await publishedAndroidRelease(fetcher)
  assert.equal(out.build, 459)
  assert.equal(out.sourceRepo, 'Rafeeq-native')
})

test('a native digest must belong to the exact release and asset', async () => {
  const row = release('r', '2026-12-19T15:05:48Z', {
    name: 'rafeeq-native-2.11.1-build459.apk', size: 123, digest: 'sha256:' + 'f'.repeat(64)
  })
  row.assets[0].browser_download_url = 'https://github.com/iamahmedgamal/Rafeeq-native/releases/download/r/x.apk'
  assert.equal(await nativeAndroidRelease(ok([row])), null)
})
