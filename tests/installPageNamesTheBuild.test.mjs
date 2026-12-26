// The install page has to say which build the button hands over.
//
// Ahmed, 19 Dec 2026: «يعرض الإصدار ورقم البناء جنب الزرار — عشان أحمد (وأي حد) يعرف بينزّل إيه قبل ما يدوس». The page
// already named the version, the size and the date from the published release; the build number was in the same
// android-release.json the page reads for the hash and was being dropped. A version alone cannot tell two releases
// apart, which is exactly the confusion that made the button look thirteen days stale.
import test from 'node:test'
import assert from 'node:assert/strict'
import { installMeta } from '../scripts/install-meta.mjs'

const release = { version: '2.11.1', size: 18828615, publishedAt: '2026-12-18T17:44:18Z', build: 453 }

test('the release line names the build when the manifest carries one', () => {
  const meta = installMeta({ version: '2.11.1', apkUrl: 'https://example.test/rafeeq.apk', release })
  assert.match(meta.release, /2\.11\.1/)
  assert.match(meta.release, /بناء 453/)
  assert.match(installMeta({ version: '2.11.1', apkUrl: 'https://example.test/rafeeq.apk', release }, 'en').release, /build 453/)
})

test('a release without a build number says nothing rather than a zero', () => {
  const meta = installMeta({ version: '2.11.1', apkUrl: 'https://example.test/rafeeq.apk', release: { version: '2.11.1', size: 1000 } })
  assert.doesNotMatch(meta.release, /بناء \d+/)
  assert.doesNotMatch(meta.release, /build \d+/)
})

test('the button still names what it hands over, and still works without a release read', () => {
  const withRelease = installMeta({ version: '2.11.1', apkUrl: 'https://example.test/rafeeq.apk', release })
  assert.equal(withRelease.label, 'حمّل رفيق', 'mutable fallback never asserts a version')
  const withoutRelease = installMeta({ version: '2.11.1', apkUrl: 'https://example.test/rafeeq.apk' })
  assert.equal(withoutRelease.url, 'https://example.test/rafeeq.apk', 'the download link never depends on the release read')
})
