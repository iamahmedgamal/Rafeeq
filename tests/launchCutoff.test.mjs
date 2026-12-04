import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LAUNCH_CUTOFF_DATE,
  LAUNCH_CUTOFF_ISO,
  LAUNCH_CUTOFF_MS,
  LAUNCH_DOWNLOAD_CUTOFF_MS,
  sinceLaunch,
} from '../src/admin/launchCutoff.js'
import { apkDownloadsSince } from '../src/admin/metricCounts.js'

test('launch eligibility is inclusive and consistent across supported timestamps', () => {
  assert.equal(LAUNCH_CUTOFF_ISO, '2026-12-02T19:43:00.000Z')
  assert.equal(LAUNCH_CUTOFF_DATE.getTime(), LAUNCH_CUTOFF_MS)
  assert.equal(sinceLaunch('2026-12-02T21:43:00+02:00'), true)
  assert.equal(sinceLaunch('2026-12-02T21:42:59.999+02:00'), false)

  const encoders = [
    ['milliseconds', ms => ms],
    ['ISO string', ms => new Date(ms).toISOString()],
    ['Date', ms => new Date(ms)],
    ['timestamp-like object', ms => ({ toMillis: () => ms })],
  ]
  for (const [label, encode] of encoders) {
    assert.equal(sinceLaunch(encode(LAUNCH_CUTOFF_MS - 1)), false, label)
    assert.equal(sinceLaunch(encode(LAUNCH_CUTOFF_MS)), true, label)
    assert.equal(sinceLaunch(encode(LAUNCH_CUTOFF_MS + 1)), true, label)
  }
})

test('missing and malformed timestamps are not counted as post-launch', () => {
  for (const value of [
    null, undefined, '', 'not-a-timestamp', NaN, Infinity, new Date(NaN),
    {}, { toMillis: 'not-a-function' },
    { toMillis: () => String(LAUNCH_CUTOFF_MS) },
    { toMillis: () => NaN },
  ]) {
    assert.equal(sinceLaunch(value), false)
  }
})

test('the APK cutoff includes its exact release boundary, not the record cutoff', () => {
  const makeRelease = (ms, count) => ({
    published_at: new Date(ms).toISOString(),
    assets: [{ name: 'rafeeq.apk', download_count: count }],
  })
  const downloadCutoff = Date.parse('2026-12-02T17:11:06Z')
  assert.equal(LAUNCH_DOWNLOAD_CUTOFF_MS, downloadCutoff)
  const releases = [
    makeRelease(downloadCutoff - 1, 11),
    makeRelease(downloadCutoff, 7),
    makeRelease(LAUNCH_CUTOFF_MS, 3),
  ]
  assert.equal(apkDownloadsSince(releases, LAUNCH_DOWNLOAD_CUTOFF_MS), 10)
  assert.equal(apkDownloadsSince(releases, LAUNCH_CUTOFF_MS), 3)
})
