import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { FRESH_MS, PAGE_SIZE, countContradiction, isFresh, lastReadText, mergePage, pageFootText } from '../src/admin/pagedSources.js'

// A page is 50 because a screen shows a page. 1,000 users read to draw one table cost 1,000 reads for 50 visible rows.
test('a page is 50 rows', () => {
  assert.equal(PAGE_SIZE, 50)
})

// The loaded count and the server total are different numbers, and the foot names both. A total nobody fetched is
// unknown, never zero: «من أصل 0» reads as an empty collection.
test('the foot names what is loaded and what the server counted', () => {
  assert.equal(pageFootText({ loaded: 50, total: 426, hasMore: true }), 'محمّل 50 من أصل 426 · فيه المزيد')
  assert.equal(pageFootText({ loaded: 426, total: 426, hasMore: false, done: true }), 'محمّل 426 من أصل 426 · خلص')
  assert.equal(pageFootText({ loaded: 12, total: null, hasMore: false }), 'محمّل 12 · الإجمالي مش متاح دلوقتي')
  assert.equal(pageFootText({ loaded: 50, total: null, hasMore: true }), 'محمّل 50 · الإجمالي مش متاح دلوقتي · فيه المزيد')
})

// A count aggregation smaller than the rows already on screen is a contradiction to say out loud, not a number to
// print beside them.
test('a total below the loaded rows is a contradiction, not a rounding', () => {
  assert.equal(countContradiction({ loaded: 60, total: 40 }), true)
  assert.equal(countContradiction({ loaded: 40, total: 60 }), false)
  assert.equal(countContradiction({ loaded: 40, total: undefined }), false)
})

// A second page must not repeat a row the first page already brought.
test('merging a page keeps the rows it already had and drops duplicates', () => {
  const first = [{ uid: 'a' }, { uid: 'b' }]
  const second = [{ uid: 'b' }, { uid: 'c' }]
  assert.deepEqual(mergePage(first, second), [{ uid: 'a' }, { uid: 'b' }, { uid: 'c' }])
  assert.deepEqual(mergePage(undefined, second), [{ uid: 'b' }, { uid: 'c' }])
})

// A cache that hides its age is the problem; the cache itself is fine.
test('the last-read line prints a time, and says so when nothing was read yet', () => {
  assert.equal(lastReadText(new Date(2026, 11, 9, 7, 31).getTime()), 'آخر قراءة 07:31')
  assert.equal(lastReadText(0), 'لسه ما اتقرأش')
  assert.equal(lastReadText(undefined), 'لسه ما اتقرأش')
})

// A page read five minutes ago is still the page: switching tabs stops re-reading it, and the line says so.
test('a page is served from memory for five minutes, then read again', () => {
  const now = new Date(2026, 11, 9, 7, 31).getTime()
  assert.equal(FRESH_MS, 300000)
  assert.equal(isFresh(now - 60 * 1000, now), true)
  assert.equal(isFresh(now - FRESH_MS, now), false)
  assert.equal(isFresh(now - FRESH_MS - 1, now), false)
  assert.equal(isFresh(0, now), false)
  assert.equal(isFresh(undefined, now), false)
})

// The disclosures name the page size. When the reads moved from 1,000/300 to 50, four sentences kept promising the
// old numbers, so a reader would believe the table held a thousand records when it held fifty.
test('the sample disclosures name the page size the code actually reads', () => {
  const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  const families = read('src/admin/overviewFamilies.js')
  assert.match(families, /صفحة 50 سجل/)
  assert.ok(!/حتى 1000/.test(families), 'no family still promises 1000 rows')
  assert.match(read('src/admin/metricDefinitions.js'), /صفحة 50 سجل/)
  assert.ok(!/حتى 300 سجل/.test(read('src/admin/AdminOverview.jsx')), 'the Pro foot names the subscriptions page')
  assert.ok(!/حتى 1000\./.test(read('src/admin/AdminGrowth.jsx')), 'the releases sample foot names the users page')
})

// A reader nothing requests still gets written, still looks like it works, and the next tab that lists it pays for
// rows nobody draws. events, redemptions and staff were exactly that, and all three are gone.
test('every reader is reachable from a tab, a family or an explicit request', () => {
  const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
  const admin = read('src/Admin.jsx')
  const start = admin.indexOf('const availableSources={')
  const end = admin.indexOf('const sources=selectAdminReaders', start)
  assert.ok(start > 0 && end > start, 'the readers block is where this test expects it')
  const block = admin.slice(start, end)
  const readers = [...block.matchAll(/^ {6}([a-zA-Z]+):/gm)].map(m => m[1])
  assert.ok(readers.length > 8, 'the readers were found')
  assert.ok(!readers.includes('events'), 'the dead events reader is gone')
  assert.ok(!readers.includes('redemptions'), 'the dead redemptions reader is gone')

  const keys = text => [...text.matchAll(/'([a-zA-Z]+)'/g)].map(m => m[1])
  const tabSources = [...read('src/admin/readBudget.js').matchAll(/\[([^\]]*)\]/g)].flatMap(m => keys(m[1]))
  const familySources = [...read('src/admin/overviewFamilies.js').matchAll(/sources:\[([^\]]*)\]/g)].flatMap(m => keys(m[1]))
  const explicit = [...admin.matchAll(/loadStatic\(false,\[([^\]]*)\]/g)].flatMap(m => keys(m[1]))
  const reachable = new Set([...tabSources, ...familySources, ...explicit])
  assert.ok(!readers.includes('staff'), 'the dead staff reader is gone')
  assert.deepEqual(readers.filter(key => !reachable.has(key)), [], 'a reader nothing requests is a trap: wire it to a tab or delete it')
})
