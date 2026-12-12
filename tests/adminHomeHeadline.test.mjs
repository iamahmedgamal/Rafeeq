// The three numbers the home screen leads with. The owner asked for them in one order: total downloads since launch,
// how many installs are on the latest published build, how many are on the build before it. What is tested here is
// the decision, not the markup: a count nobody read stays null (the tile says «لسه»), a published build the count
// sample does not list is a measured zero rather than an unread count, a share is never computed over an unread
// denominator, and a missing previous version is not a zero.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { headlineNumbers, DOWNLOADS_FOOT, HEADLINE_SCOPE } from '../src/admin/homeHeadline.js'

const read = (downloads, versionCompare) => headlineNumbers({ downloads, versionCompare })

test('every number that was read comes through as it was read', () => {
  const out = read(
    { state: 'ready', value: 4212 },
    { latestV: '2.10.58', latestCount: 340, previous: { v: '2.10.57', n: 96 }, installs: 500 }
  )
  assert.equal(out.downloads, 4212)
  assert.equal(out.latest, 340)
  assert.equal(out.previous, 96)
  assert.equal(out.latestFoot, 'من 500 سجل مثبّت عليه التطبيق · 68%')
  assert.equal(out.previousFoot, 'v2.10.57')
  assert.equal(out.downloadsFoot, DOWNLOADS_FOOT)
})

test('a count that was not read is null, never a zero, and the tile is told so', () => {
  const out = read({ state: 'loading', value: null }, null)
  assert.equal(out.downloads, null)
  assert.equal(out.latest, null)
  assert.equal(out.previous, null)
  assert.equal(out.latestFoot, 'العدّ لسه ما اتقراش')
  assert.equal(out.previousFoot, 'مفيش إصدار أقدم مسجل')
})

test('a published build the count sample does not list is zero installs on it, and the foot says which build', () => {
  const out = read({ value: null }, { latestV: '2.10.56', latestCount: null, previous: { v: '2.10.55', n: 199 }, installs: 500 })
  assert.equal(out.latest, 0, 'a read count that does not list the published build is a zero, not an unread count')
  assert.match(out.latestFoot, /مفيش سجل مثبّت على آخر إصدار منشور/)
  assert.match(out.latestFoot, /من 500 سجل مثبّت عليه التطبيق/)
  assert.doesNotMatch(out.latestFoot, /0%/)
  assert.equal(out.previous, 199)
})

test('the published version and the newest build are named, so a test build is never read as the published one', () => {
  const out = headlineNumbers({
    downloads: { value: 89 },
    versionCompare: { latestV: '2.10.56', latestCount: null, previous: { v: '2.10.55', n: 199 }, installs: 930 },
    published: { version: '2.10.56', tag: 'v2.10.56' },
    newestBuild: { tag: 'v2.10.73-test433', prerelease: true }
  })
  assert.equal(out.latest, 0)
  assert.match(out.latestFoot, /مفيش سجل مثبّت على آخر إصدار منشور \(v2\.10\.56\)/)
  assert.match(out.latestFoot, /من 930 سجل مثبّت عليه التطبيق/)
  assert.match(out.latestFoot, /أحدث بناء على GitHub v2\.10\.73-test433 \(تجريبي\)/)
  assert.doesNotMatch(out.latestFoot, /%/)
})

test('a newest build that is not a pre-release is named without the test-build note', () => {
  const out = headlineNumbers({
    versionCompare: { latestCount: null, installs: 10 },
    published: { version: '2.10.56' },
    newestBuild: { tag: 'v2.10.56', prerelease: false }
  })
  assert.match(out.latestFoot, /أحدث بناء على GitHub v2\.10\.56$/)
  assert.doesNotMatch(out.latestFoot, /تجريبي/)
})

test('a share is only printed when both sides were read', () => {
  // No install count means no denominator, so no share - not a share of zero.
  const noDenominator = headlineNumbers({ versionCompare: { latestCount: 10, installs: null } })
  assert.equal(noDenominator.latest, 10)
  assert.equal(noDenominator.latestFoot.includes('%'), false)
  assert.match(noDenominator.latestFoot, /من — سجل مثبّت عليه التطبيق/)
  // Both sides read: the share is stated once, rounded to a whole percent.
  const share = headlineNumbers({ versionCompare: { latestCount: 1, installs: 3 } })
  assert.match(share.latestFoot, / · 33%$/)
})

test('malformed counts are dropped instead of printed', () => {
  for (const bad of [-1, NaN, Infinity, '12', null, undefined]) {
    const out = read({ value: bad }, { latestCount: bad, previous: { v: '2.10.57', n: bad }, installs: bad })
    assert.equal(out.downloads, null, String(bad))
    assert.equal(out.latest, null, String(bad))
    assert.equal(out.previous, null, String(bad))
  }
})

test('the previous version keeps its own label so the two install counts can be told apart', () => {
  const out = read({ value: 1 }, { latestCount: 5, previous: { v: '2.10.57', n: 3 }, installs: 20 })
  assert.equal(out.previousFoot, 'v2.10.57')
  assert.notEqual(out.latestFoot, out.previousFoot)
})

test('a previous row without a version string is still a count, and names the gap instead of inventing a name', () => {
  const out = read({ value: 1 }, { latestCount: 5, previous: { n: 3 }, installs: 20 })
  assert.equal(out.previous, 3)
  assert.equal(out.previousFoot, 'إصدار أقدم من غير رقم مسجل')
})

// The sampled version names come from the last PAGE_SIZE users, so a published build nobody among them is on is
// absent from the list. Absence is not a measurement: the tile must say it has no number rather than print a zero.
test('a published build the sample never listed is unread, not zero installs', () => {
  const out = read({ value: null }, { latestV: '2.11.0', latestCount: null, latestSampled: false, previous: { v: '2.10.57', n: 96 }, installs: 500 }, { version: '2.11.0' })
  assert.equal(out.latest, null, 'a version the sample never listed was never counted')
  assert.match(out.latestFoot, /مش في عينة الإصدارات المقروءة/, 'the foot says why there is no number')
  assert.match(out.latestFoot, /من 500 سجل مثبّت عليه التطبيق/, 'and still names the denominator it does have')
})

test('a version the sample did list, with no installs, stays a zero', () => {
  const out = read({ value: null }, { latestV: '2.11.0', latestCount: null, latestSampled: true, previous: { v: '2.10.57', n: 96 }, installs: 500 }, { version: '2.11.0' })
  assert.equal(out.latest, 0)
})

// The three numbers share a screen with the period filter. The owner read them as filter-dependent because nothing
// said otherwise, so the row now carries its own scope line and the screen renders it above the cards.
test('the headline row says it is a since-launch total, not a filtered figure', () => {
  assert.match(HEADLINE_SCOPE, /إجمالي من الإطلاق/)
  assert.match(HEADLINE_SCOPE, /مش بتتأثر بفلتر مدة الرسم/)
  const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
  assert.match(src, /\{HEADLINE_SCOPE\}/)
})
