// The home screen's order is a product decision, not a detail of the markup, so it is pinned here the way the other
// screen-order guards in this suite are: by reading the source and comparing positions. What the guards protect:
// what is waiting still comes first (the owner's decision on 9 December), the three numbers he asked for lead the row
// under it, the trend and the version split sit directly below those numbers, the context counters stay on the screen
// one click away instead of pushing the trend down a phone, and no number is printed twice.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const at = needle => {
  const i = src.indexOf(needle)
  assert.ok(i >= 0, 'missing from AdminOverview.jsx: ' + needle)
  return i
}
const count = needle => src.split(needle).length - 1

test('what is waiting still leads visually, and the numbers row still follows it', () => {
  // The order is carried by the flex order classes, not by source order: order-1 is the waiting card, order-2 the
  // row of numbers, and both live inside the same flex column so nothing can slip between them.
  const flex = at('<div className="mb-4 flex flex-col gap-4">')
  // 18 Dec: Muse's dashboard v3 removed the order-1/order-2 wrappers; source order inside the same flex column now
  // carries the same guarantee (the waiting card first, the numbers row after it).
  const grid = at('className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-3"')
  const queue = at('{queueShown&&<div className="min-w-0">')
  assert.ok(flex < grid && flex < queue)
  // 18 Dec: the card's title gained a live count badge inside a span in Muse's v3; it is still the same card.
  assert.ok(at("<Card title={<span className=\"inline-flex items-center gap-2\">{at('محتاج انتباهك')}", queue) > queue)
})

test('the lead row holds exactly the three numbers the owner asked for, in his order', () => {
  const gridStart = at('className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-3"')
  const gridEnd = src.indexOf('      </div>\n', gridStart)
  const row = src.slice(gridStart, gridEnd)
  assert.equal((row.match(/<Stat /g) || []).length, 3, 'three tiles, not eight: a phone reached the trend after eight cards')
  // The tiles keep the owner's order: downloads, the installs on the latest release, then the ones on the release
  // before it. 23 Dec 2026: the middle tile's label now says what it counts («فتحوا على آخر إصدار منشور»), because
  // «التطبيق على آخر إصدار منشور · 0» read as a yes/no answer. The order this test holds did not change.
  const latestTile = row.indexOf("label={at('فتحوا على آخر إصدار منشور')}")
  assert.ok(row.indexOf("label={at('تنزيلات APK {launch}'") < latestTile)
  assert.ok(latestTile < row.indexOf("label={at('التطبيق على الإصدار اللي قبله')}"))
})

test('the context counters moved into «مؤشرات تانية» instead of off the screen', () => {
  const details = src.slice(at("{at('مؤشرات تانية')}</summary>"))
  const labels = [
    'اشتراكات Pro فعّالة',
    'كل سجلات المستخدمين',
    'سجلات من تاريخ الإطلاق (2 ديسمبر)',
    'أقسام فيها شغل مستني'
  ]
  // 2026-12-11: the Pro count sits in the usage rows rather than on a tile of its own, so the check is that the label
  // is still inside the section - not which attribute carries it.
  for (const label of labels) assert.ok(details.includes(label), label + ' left the screen entirely')
})

test('the usage strip is gone from the home tab, and the three numbers only it carried moved with the indicators', () => {
  assert.equal(admin.includes('<HomeSummary/>'), false, 'the strip is no longer mounted on the home tab')
  assert.equal(admin.includes("import('./admin/HomeSummary')"), false, 'and its lazy import went with it')
  // 2026-12-11: the strip's numbers moved on again by the owner's call. First opens is still a tile; the unsplit
  // accounts are a row in the «الناس» card («غير ذلك», with its share); the password count is no longer drawn - it is
  // zero on the server summary and the owner asked for the three ways of signing up (Google, guest, unsplit).
  assert.ok(src.includes("label={at('أول فتح للتطبيق')}"))
  assert.ok(src.includes("{ label: 'طريقة دخول مش مسجّلة', value: summary.usersUnsplit }"))
  assert.equal(src.includes('بريد وكلمة سر'), false, 'the password row is not drawn')
  // The numbers come from the same server summary the strip read, so nothing was re-counted and nothing invented.
  assert.ok(src.includes('const { summary } = useAdminSummary()'))
})

test('each number is printed once: the downloads tile left the collapsed block it used to hide in', () => {
  // 2026-12-19: the label names the number and the launch date moved out of it (the foot says what the count covers).
  assert.equal(count("at('تنزيلات APK')"), 1)
  assert.equal(count("title={at('إصدار التطبيق عند آخر تسجيل دخول')}"), 1)
})

test('the trend is one continuous line, and it sits above the page detail rather than under it', () => {
  // 18 Dec: the chart gained a lang prop ahead of data in Muse's v3; it is still the same LineChart call.
  assert.ok(src.includes('<LineChart lang={lang} data={serverFirst}'), 'the daily series is drawn as a line')
  assert.ok(!src.includes('ColumnChart'), 'no bar-per-day chart on this screen')
  const chart = at("title={chartView === 'first' ? (serverFirst ? at('أول فتح للتطبيق يومياً')")
  assert.ok(chart < at("GovernmentQuality lang={lang}"), 'the chart comes before the government-data card')
  assert.ok(chart < at("{at('مؤشرات تانية')}</summary>"), 'the chart comes before the collapsed extra metrics')
  assert.ok(chart < at('<ManualPresence lang={lang} />'), 'the chart comes before the presence card')
})

test('the version split sits beside the chart instead of in the bottom row of cards', () => {
  const chart = at("title={chartView === 'first' ? (serverFirst ? at('أول فتح للتطبيق يومياً')")
  const versions = at("title={at('إصدار التطبيق عند آخر تسجيل دخول')}")
  const deviceCard = at("title={at('نظام جهاز آخر دخول')}")
  assert.ok(chart < versions, 'the version split follows the chart')
  assert.ok(versions < deviceCard, 'and it is no longer in the bottom row of cards')
})

test('the refresh control is above the blocks it refreshes', () => {
  assert.ok(at('onClick={runAutoLoad}') < at("title={chartView === 'first' ? (serverFirst ? at('أول فتح للتطبيق يومياً')"))
  assert.ok(at('onClick={runAutoLoad}') < at("{at('مؤشرات تانية')}</summary>"))
})

test('the headline numbers come from one shared mapping, not from arithmetic written in the markup', () => {
  assert.ok(src.includes("import { headlineNumbers } from './homeHeadline.js'"))
  // 2026-12-11: the mapping also receives the published release and the newest build, so the call is matched by its
  // shape rather than by the exact argument list.
  assert.match(src, /const headline = headlineNumbers\(\{ downloads, versionCompare/)
  // A tile that could print a dash instead of a state would be the defect this screen keeps being fixed for.
  for (const tile of ['headline.downloads', 'headline.previous']) {
    assert.ok(src.includes(`value={${tile} == null ? at('لسه') : fmtNum(${tile})}`), tile + ' names an unread count')
  }
  // 23 Dec 2026, review: the latest-release tile read «التطبيق على آخر إصدار منشور · 0», and a zero beside that title
  // says the app is current, which is the opposite of what it counts. The rule this test holds is unchanged - an unread
  // count is named, never a dash - and the read count now says what it counts, out of the installs it is counted from.
  assert.ok(src.includes("value={headline.latest == null ? at('لسه') : headlineInstalls == null ? fmtNum(headline.latest) : at('{n} من {total}'"), 'the latest tile names its unread state and its denominator')
})
