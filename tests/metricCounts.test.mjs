import test from 'node:test'
import assert from 'node:assert/strict'
import { requireMetricCount, apkAssetsOf, releaseApkDownloads, apkDownloadsSince, latestPublishedRelease, newestBuildTag, isVersionLabel } from '../src/admin/metricCounts.js'
import { readAdminSource } from '../src/admin/sourceStatus.js'

test('provider counters preserve confirmed zero and reject missing, negative, fractional and unsafe counts', async () => {
  for (const value of [0, 1, Number.MAX_SAFE_INTEGER]) assert.equal(requireMetricCount(value), value)
  for (const value of [null, undefined, '0', -1, .5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, {}, []]) {
    assert.throws(() => requireMetricCount(value))
    assert.deepEqual(await readAdminSource(() => requireMetricCount(value)), { state: 'invalid', value: null })
  }
  assert.deepEqual(await readAdminSource(() => requireMetricCount(0)), { state: 'ready', value: 0 })
})

// 2026-12-11: the counter used to demand exactly one asset named `rafeeq.apk` in every release. The release list now
// carries test builds named `Rafeeq-2.10.73-build-433-signed.apk`, so one differently-named file made the whole total
// unreadable and the tile printed «لسه» over a number GitHub was publishing all along.
test('every APK file a release published is counted, whatever it is called', () => {
  const rel = (names) => ({ published_at: '2026-12-06T16:08:10Z', assets: names.map(([name, count]) => ({ name, download_count: count })) })
  assert.deepEqual(apkAssetsOf(rel([['rafeeq.apk', 5], ['notes.txt', 9]])).map(a => a.name), ['rafeeq.apk'])
  assert.equal(releaseApkDownloads(rel([['rafeeq.apk', 51]])), 51)
  assert.equal(releaseApkDownloads(rel([['Rafeeq-2.10.73-build-433-signed.apk', 4]])), 4)
  assert.equal(releaseApkDownloads(rel([['a.apk', 2], ['b.APK', 3]])), 5, 'a release with several builds reports what was downloaded from it')
  assert.equal(releaseApkDownloads(rel([['notes.txt', 9]])), null, 'no APK file is nothing to count, not zero')
  assert.equal(releaseApkDownloads(rel([['rafeeq.apk', 5], ['bad.apk', -1]])), 5, 'one malformed counter does not void the release')
  assert.equal(releaseApkDownloads(null), null)
  assert.deepEqual(apkAssetsOf({ assets: [null, { name: 'x.apk' }] }).map(a => a.name), ['x.apk'])
})

test('downloads since launch add up and skip what cannot be placed after launch', () => {
  const rel = (at, name, count) => ({ published_at: at, assets: [{ name, download_count: count }] })
  const cut = Date.parse('2026-12-02T17:11:06Z')
  assert.equal(apkDownloadsSince([
    rel('2026-12-06T16:08:10Z', 'rafeeq.apk', 51),
    rel('2026-12-10T13:58:14Z', 'Rafeeq-2.10.73-build-433-signed.apk', 4),
    rel('2026-12-03T19:32:54Z', 'rafeeq.apk', 34),
    rel('2026-12-02T00:16:31Z', 'rafeeq.apk', 17)
  ], cut), 89)
  // An undated release, and one with no APK file, are left out instead of stopping the count.
  assert.equal(apkDownloadsSince([{ published_at: 'x', assets: [] }, rel('2026-12-06T16:08:10Z', 'rafeeq.apk', 51)], cut), 51)
  assert.equal(apkDownloadsSince([], cut), 0)
  assert.throws(() => apkDownloadsSince(null, cut))
})

test('the published release is the newest one that is not a draft and not a pre-release', () => {
  const list = [
    { tag_name: 'v2.10.73-test433', prerelease: true, draft: false, published_at: '2026-12-10T13:58:14Z' },
    { tag_name: 'v2.10.56', prerelease: false, draft: false, published_at: '2026-12-06T16:08:10Z' },
    { tag_name: 'v2.10.55', prerelease: false, draft: false, published_at: '2026-12-05T16:48:00Z' },
    { tag_name: 'v9.9.9', prerelease: false, draft: true, published_at: '2026-12-11T00:00:00Z' }
  ]
  assert.equal(latestPublishedRelease(list).version, '2.10.56')
  assert.equal(latestPublishedRelease(list).tag, 'v2.10.56')
  assert.equal(latestPublishedRelease([]), null)
  assert.equal(latestPublishedRelease(null), null)
  // A tag that carries no version cannot be compared with what people run, so it is not a candidate.
  assert.equal(latestPublishedRelease([{ tag_name: 'nightly', published_at: '2026-12-06T16:08:10Z' }]), null)
})

test('the newest build is named separately so a pre-release is never read as the published release', () => {
  const list = [
    { tag_name: 'v2.10.73-test433', prerelease: true, published_at: '2026-12-10T13:58:14Z' },
    { tag_name: 'v2.10.56', prerelease: false, published_at: '2026-12-06T16:08:10Z' }
  ]
  assert.deepEqual(newestBuildTag(list).tag, 'v2.10.73-test433')
  assert.equal(newestBuildTag(list).prerelease, true)
  assert.equal(newestBuildTag([]), null)
})

test('all server aggregate entry points use the strict counter boundary', async () => {
  const { readFile } = await import('node:fs/promises')
  for (const file of ['src/Admin.jsx', 'src/AdminHealth.jsx', 'src/admin/AdminOverview.jsx', 'src/admin/AdminProducts.jsx']) {
    const text = await readFile(new URL('../' + file, import.meta.url), 'utf8')
    const calls = [...text.matchAll(/\(await getCountFromServer\([^\n]+?\.data\(\)\.count/g)]
    assert.ok(calls.length, file)
    for (const call of calls) assert.equal(text.slice(call.index - 19, call.index), 'requireMetricCount(', file)
  }
})

test('the APK download counter is called with the launch cutoff, not with all-time downloads', async () => {
  const { readFile } = await import('node:fs/promises')
  const text = await readFile(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
  const calls = [...text.matchAll(/apkDownloadsSince\((?:[^()]|\([^()]*\))*\)/g)].map(m => m[0])
  assert.ok(calls.length)
  for (const call of calls) assert.match(call, /,\s*LAUNCH_DOWNLOAD_CUTOFF_MS\)$/, call)
})

// 2026-12-11: the version card carries a bucket for everything it cannot name («غير ذلك»). Checked against the release
// list it read as an unpublished release that "needs review", so the amber warning fired on the live dashboard.
test('a bucket label is not a version, so it is never read as an unpublished release', () => {
  for (const v of ['2.10.58', '2.10', '3', ' 2.10.58 ']) assert.equal(isVersionLabel(v), true, String(v))
  for (const v of ['غير ذلك', '', null, undefined, 'v2.10.58', '2.10.58-beta', 'unknown']) assert.equal(isVersionLabel(v), false, String(v))
})
