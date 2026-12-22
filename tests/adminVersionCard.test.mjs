import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { outdatedCount, UNKNOWN_VERSION_LABEL } from '../src/admin/versionSplit.js'

const overview = () => fs.readFileSync('src/admin/AdminOverview.jsx', 'utf8')
const admin = () => fs.readFileSync('src/Admin.jsx', 'utf8')

test('the version card and its foot read installs from one userCounts load', () => {
  const counts = admin()
  assert.ok(counts.includes("where('native','==',true),where('appVersion','==',v)"))
  assert.ok(counts.includes("where('native','==',false),where('appVersion','==',v)"))
  assert.ok(!counts.includes("where('platform','==','desktop'),where('appVersion','==',v)"))
  assert.ok(counts.includes('nativeVersions:'))
  assert.ok(counts.includes('webVersions:'))
  const card = overview()
  assert.ok(card.includes('uc.nativeVersions'))
  // 2026-12-11: the install total moved into the shared mapping that feeds the lead tiles, so the card no longer
  // names it inline. What the test owns is unchanged: the card's numbers and the tiles' numbers come from one load.
  assert.match(card, /headlineNumbers\(\{ downloads, versionCompare/)
  assert.ok(fs.readFileSync('src/admin/homeHeadline.js', 'utf8').includes('versionCompare?.installs'))
  assert.ok(!card.includes('total={uc.native}'))
})

test('web sessions are a separate number, never part of the install count', () => {
  const card = overview()
  assert.ok(card.includes('جلسات الويب (native false) مش محسوبة هنا'))
  assert.ok(card.includes('webLatest'))
})

test('a reported version that no release published stays visible on the card', () => {
  const card = overview()
  assert.ok(card.includes('data-testid="unpublished-version"'))
  // 19 Dec 2026, the owner's call: the rows stay visible and counted, but the sentence no longer prints the number
  // itself - nothing on this screen states a version that was never published - and the bars show those rows under
  // «إصدار غير معروف» instead of as a release.
  assert.ok(card.includes('إصدار مش منشور على GitHub'))
  assert.ok(!card.includes('<bdi dir="ltr">v{unpublishedVersion.v}</bdi>'), 'the unpublished number is not printed')
  assert.ok(card.includes('publishedTags.includes(String(r.v))'))
  assert.ok(fs.readFileSync('src/admin/versionSplit.js', 'utf8').includes('UNKNOWN_VERSION_LABEL'))
})

test('a missing published release or a missing count reads as unrecorded, never as zero', () => {
  const card = overview()
  // 2026-12-11: the two install counts moved to the lead row of the home screen, so the card stopped repeating them.
  // The guarantee follows them: an unread count is the tile's «لسه», never a dash and never a zero.
  for (const tile of ['headline.latest', 'headline.previous']) {
    assert.ok(card.includes(`value={${tile} == null ? at('لسه') : fmtNum(${tile})}`), tile + ' names an unread count')
  }
  // What the card keeps is what the tiles cannot say: the web sessions are a separate number, and they are named.
  assert.ok(card.includes('جلسات الويب (native false) مش محسوبة هنا'))
  assert.ok(card.includes('webLatest'))
  // And the card no longer prints the two counts a second time under the tiles.
  assert.equal(card.includes('data-testid="version-compare"'), false)
})

// 2026-12-11, on the deployed build: the web-sessions sentence was lifted out of the block that guarded it and read
// versionCompare.webLatest while the compare was still null. The home section crashed with
// "Cannot read properties of null (reading 'webLatest')" and the owner saw an error card instead of his dashboard.
test('every read of versionCompare in the markup sits behind a guard', () => {
  const card = overview()
  const reads = [...card.matchAll(/versionCompare\./g)].map(m => m.index)
  assert.ok(reads.length)
  for (const at of reads) {
    // 320, not 220: the at() wrapping lengthened the guarded sentence, so its guard sits further back.
    const before = card.slice(Math.max(0, at - 320), at)
    assert.ok(/versionCompare\s*&&/.test(before) || /versionCompare\?\./.test(before), 'unguarded read at ' + at + ': ' + before.slice(-90))
  }
})

// 22 Dec 2026, measured on the live card: the sentence read «886 من 1,243» above columns that add up to 1,243 with
// only 724 of them below the published version. The numerator counted the raw server list (which also holds web
// sessions the card excludes, and parsed an unreadable version as 0, i.e. as older). It now counts the drawn split.
test('the older-than sentence counts the bars it sits above, not a wider population', () => {
  const items = [
    { label: UNKNOWN_VERSION_LABEL, value: 519 },
    { label: 'غير ذلك', value: 373 },
    { label: 'v2.10.55', value: 199 },
    { label: 'v2.10.56', value: 62 },
    { label: 'v2.10.49', value: 31 },
    { label: 'v2.10.47', value: 30 },
    { label: 'v2.10.16', value: 29 }
  ]
  // 373 is the «غير ذلك» bucket: versions this list cannot place, so it is not called older.
  assert.equal(outdatedCount(items, '2.11.1'), 199 + 62 + 31 + 30 + 29)
  const withLatest = [...items, { label: 'v2.11.1', value: 5 }]
  assert.equal(outdatedCount(withLatest, '2.11.1'), 351, 'a record on the published version is not older')
  assert.ok(outdatedCount(withLatest, '2.11.1') < withLatest.reduce((a, r) => a + r.value, 0), 'the numerator can never exceed the bars')
  assert.equal(outdatedCount(items, ''), null, 'no readable published version means no sentence')
})
