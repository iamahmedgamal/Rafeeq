import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { versionSplit, UNKNOWN_VERSION_LABEL } from '../src/admin/versionSplit.js'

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
  assert.ok(card.includes("value={headline.previous == null ? at('لسه') : fmtNum(headline.previous)}"), 'headline.previous names an unread count')
  // 23 Dec 2026, review: the latest tile printed 0 beside «التطبيق على آخر إصدار منشور», which reads as "the app is
  // current". It still names an unread count as «لسه» - the guarantee here - and the read count now says what it counts
  // and out of what.
  assert.ok(card.includes("value={headline.latest == null ? at('لسه') : headlineInstalls == null ? fmtNum(headline.latest) : at('{n} من {total}'"), 'headline.latest names an unread count and its denominator')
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

// 22 Dec 2026, measured on the live card at fb4d065. The sentence went 886 -> 351 -> 367 tonight, and only the last
// one adds up. 886 counted 519 records whose version was never a published release (2.10.58, the web bundle's number)
// as being on an older release. 351 counted only the rows the top-N cut left visible, dropping the 16 older records
// folded into «غير ذلك». 367 is every record on a published release older than the published one, taken from the
// merged list before the cut, and it closes the sum: 367 older + 519 unknown + 357 on the published version or newer
// = 1,243, which is what the bars add up to.
test('the older-than sentence counts the split it sits above, and its parts close the sum', () => {
  const tags = ['2.11.3', '2.11.2', '2.11.1', '2.10.56', '2.10.55', '2.10.49', '2.10.47', '2.10.16']
  const userCounts = {
    withVer: 1243,
    versions: [
      { v: '2.10.58', n: 519 }, // never a published release: the card calls this «إصدار غير معروف»
      { v: '2.10.55', n: 199 },
      { v: '2.10.56', n: 62 },
      { v: '2.10.49', n: 31 },
      { v: '2.10.47', n: 30 },
      { v: '2.10.16', n: 29 },
      { v: '2.10.9', n: 16 }, // older, and small enough that the top-N cut folds it into «غير ذلك»
      { v: '2.11.1', n: 120 },
      { v: '2.11.2', n: 120 },
      { v: '2.11.3', n: 117 }
    ]
  }
  const split = versionSplit(userCounts, 6, tags, '2.11.1')
  assert.equal(split.denom, 1243)
  assert.equal(split.items.reduce((a, r) => a + r.value, 0), 1243, 'the bars add up to the denominator')
  const unknown = split.items.find(r => r.label === UNKNOWN_VERSION_LABEL).value
  assert.equal(unknown, 519)
  // 199+62+31+30+29 visible, plus the 16 the cut hid inside «غير ذلك». The unknown 519 is not older, and neither
  // is anything on 2.11.1 or newer.
  assert.equal(split.older, 367)
  // The sentence counts against the records on a published release, not against every record with a version number:
  // 367 of 724 is 50.7%, while 367 of 1,243 is 29.5% - one sentence cannot mean both.
  const known = split.denom - unknown
  assert.equal(known, 724, 'the denominator is the records on a published release')
  const newer = known - split.older
  assert.equal(newer, 357, 'what is left of the known records is on the published version or newer')
  assert.equal(split.older + newer, known, 'the sentence and its arithmetic line close the known population')
  assert.equal(known + unknown, split.denom, 'and the known records plus the unknown row are every record')

  const onLatest = versionSplit({ withVer: 5, versions: [{ v: '2.11.1', n: 5 }] }, 6, tags, '2.11.1')
  assert.equal(onLatest.older, 0, 'a record on the published version is not older')

  const noPublished = versionSplit(userCounts, 6, tags, '')
  assert.equal(noPublished.older, null, 'no readable published version means no sentence')
})
