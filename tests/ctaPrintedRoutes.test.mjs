import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CTA_PRINTED_ROUTES,
  CTA_PRINTED_STOP_INDEX,
  CTA_PRINTED_ROUTE_SOURCE,
  CTA_PRINTED_ROUTE_STATS,
} from '../src/data/ctaPrintedRoutes.js'
import {
  ctaPrintedRoutes,
  ctaPrintedRoutesByNo,
  ctaPrintedStopsAt,
  ctaPrintedStopNames,
  ctaPrintedTerminusStops,
  ctaPrintedRouteStats,
} from '../src/utils/ctaPrintedRoutes.js'

// Same normalisation the read applied: no kashida, the ligature restored, even spacing, unified dashes.
const norm = (s) => String(s || '')
  .replace(/\u0640/g, '')
  .replace(/هللا/g, 'الله')
  .replace(/[\u2013\u2014]/g, '-')
  .replace(/\s*-\s*/g, ' - ')
  .replace(/\s+/g, ' ')
  .trim()
const tight = (s) => norm(s).replace(/\s+/g, '')

test('the table carries every row the eighteen pages print', () => {
  assert.equal(CTA_PRINTED_ROUTES.length, 239)
  assert.equal(CTA_PRINTED_ROUTE_STATS.rows, 239)
  assert.equal(CTA_PRINTED_ROUTE_STATS.pages, 18)
  assert.equal(CTA_PRINTED_ROUTE_STATS.rowsWithANumber, 232)
  assert.equal(CTA_PRINTED_ROUTE_STATS.serviceRows, 7)
  const perPage = {}
  for (const row of CTA_PRINTED_ROUTES) perPage[row.page] = (perPage[row.page] || 0) + 1
  assert.deepEqual(perPage, Object.fromEntries(Object.entries(CTA_PRINTED_ROUTE_STATS.routesPerPage).map(([k, v]) => [Number(k), v])))
  for (const row of CTA_PRINTED_ROUTES) {
    assert.ok(row.page >= 1 && row.page <= 18)
    assert.ok(row.path.length > 0, `${row.id} has no path`)
    assert.equal(row.service, row.no.startsWith('خدمة'))
  }
})

test('a row is its printed path split on the printed dashes, and no segment was invented', () => {
  for (const row of CTA_PRINTED_ROUTES) {
    assert.ok(row.segments.length >= 2, `${row.id} has fewer than two segments`)
    for (const segment of row.segments) {
      assert.ok(row.path.includes(segment), `${segment} is not printed in ${row.id}`)
    }
    let cursor = -1
    for (const segment of row.segments) {
      const at = row.path.indexOf(segment, cursor + 1)
      assert.ok(at > cursor, `${row.id} segments are out of order`)
      cursor = at
    }
    assert.equal(row.from, row.segments[0])
    assert.equal(row.to, row.segments[row.segments.length - 1])
    assert.equal(row.coordinates, null)
    assert.equal(row.currentOperationConfirmed, false)
  }
  assert.equal(CTA_PRINTED_ROUTE_STATS.printedStops, CTA_PRINTED_ROUTES.reduce((n, row) => n + row.segments.length, 0))
})

test('the rows the document prints twice are kept and marked, not merged away', () => {
  const byId = new Map(CTA_PRINTED_ROUTES.map((row) => [row.id, row]))
  const dupes = CTA_PRINTED_ROUTES.filter((row) => row.duplicateOf)
  assert.equal(dupes.length, 10)
  assert.equal(CTA_PRINTED_ROUTE_STATS.duplicatedRows, 10)
  for (const row of dupes) {
    const first = byId.get(row.duplicateOf)
    assert.ok(first, `${row.id} points at a row that is not in the file`)
    assert.equal(first.no, row.no)
    assert.equal(tight(first.path), tight(row.path))
    assert.ok(first.page <= row.page)
  }
})

test('the stop index is the printed stops with the rows that print them', () => {
  assert.equal(ctaPrintedStopNames().length, CTA_PRINTED_ROUTE_STATS.distinctPrintedStops)
  assert.equal(ctaPrintedStopNames().length, 516)
  const byId = new Map(CTA_PRINTED_ROUTES.map((row) => [row.id, row]))
  let entries = 0
  for (const [stop, list] of Object.entries(CTA_PRINTED_STOP_INDEX)) {
    assert.ok(list.length > 0, `${stop} has no rows`)
    for (const entry of list) {
      entries += 1
      const row = byId.get(entry.route)
      assert.ok(row, `${stop} points at a row that is not in the file`)
      assert.equal(row.segments[entry.position - 1], stop, `${stop} is not at position ${entry.position} of ${entry.route}`)
      assert.equal(entry.of, row.segments.length)
      assert.equal(entry.terminus, entry.position === 1 || entry.position === entry.of)
      assert.equal(entry.page, row.page)
      assert.equal(entry.no, row.no)
    }
  }
  assert.equal(entries, CTA_PRINTED_ROUTE_STATS.printedStops)
  assert.equal(ctaPrintedTerminusStops().length > 0, true)
})

test('the source says what it is and carries no printed date', () => {
  assert.equal(CTA_PRINTED_ROUTE_SOURCE.printedDate, null)
  assert.equal(CTA_PRINTED_ROUTE_SOURCE.currentOperationConfirmed, false)
  assert.equal(CTA_PRINTED_ROUTE_SOURCE.pages, 18)
  assert.match(CTA_PRINTED_ROUTE_SOURCE.url, /^https:\/\/www\.cairo\.gov\.eg\//)
  assert.match(CTA_PRINTED_ROUTE_SOURCE.md5, /^[0-9a-f]{32}$/)
})

test('the read path returns the rows and looks stops up by their printed spelling', () => {
  const rows = ctaPrintedRoutes()
  assert.equal(rows.length, CTA_PRINTED_ROUTES.length)
  assert.equal(ctaPrintedRouteStats().rows, CTA_PRINTED_ROUTES.length)
  const sevens = ctaPrintedRoutesByNo('7')
  assert.equal(sevens.length, 2)
  assert.equal(sevens[0].service, false)
  assert.equal(ctaPrintedRoutesByNo('لا يوجد').length, 0)
  const atMenib = ctaPrintedStopsAt('المنيب')
  assert.ok(atMenib.length > 10)
  assert.ok(atMenib.every((entry) => typeof entry.position === 'number'))
  assert.deepEqual(ctaPrintedStopsAt('المنيبب'), [])
  for (const row of rows) assert.equal(row.coordinates, null)
})

// A route number that leaks into the printed text is the one corruption this read has actually produced:
// on pages 11 and 15 three rows print a place name that begins with a number ("مدينة 6 أكتوبر", "15 مايو"),
// the number inside the name was taken for the row's number, and the printed row number was left in the
// path. These two guards fail on that shape instead of on a hand-written list of the three rows.
test('no route number leaks into a printed name', () => {
  const numberedPlaceName = /^(15 مايو|6 أكتوبر|26 يوليو|مدينة 6 أكتوبر|مدينة 15 مايو)/
  const leaked = []
  for (const row of CTA_PRINTED_ROUTES) {
    for (const seg of row.segments) {
      if (/\b\d{3,4}\b/.test(seg)) leaked.push([row.id, seg])
      if (/^\d/.test(seg) && !numberedPlaceName.test(seg)) leaked.push([row.id, seg])
    }
  }
  assert.deepEqual(leaked, [])
})

test('a row numbered in the thousands is numbered in the thousands, and the page reads upward', () => {
  const pages = new Map()
  for (const row of CTA_PRINTED_ROUTES) {
    if (row.service) continue
    const n = Number(String(row.no).replace(/[^\d]/g, ''))
    if (!Number.isFinite(n)) continue
    if (!pages.has(row.page)) pages.set(row.page, [])
    pages.get(row.page).push(n)
  }
  for (const [page, nums] of pages) {
    // Page 6 prints the same block twice on purpose; every other page reads upward.
    if (page === 6) continue
    for (let i = 1; i < nums.length; i += 1) {
      assert.ok(nums[i] >= nums[i - 1], `page ${page} prints ${nums[i - 1]} then ${nums[i]}`)
    }
  }
  const thousands = CTA_PRINTED_ROUTES.filter((r) => Number(String(r.no).replace(/[^\d]/g, '')) >= 1000)
  assert.ok(thousands.length >= 30, `only ${thousands.length} rows numbered 1000 or more`)
})
