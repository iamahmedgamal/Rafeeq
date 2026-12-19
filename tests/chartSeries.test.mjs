import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seriesForRange, seriesPoints, cachedSeries, cachedSeriesInfo } from '../src/admin/chartSeries.js'
import { parseSummary } from '../src/admin/summaryModel.js'

const rows = Array.from({ length: 14 }, (_, i) => ({ date: `2026-11-${String(23 + i).padStart(2, '0')}`, events: 10 + i, firstOpens: i }))

// The chart used to draw only from a client sample the panel often cannot load, so it sat empty while the numbers
// above it were real. The server series fills it; the sample stays for a range the series does not cover.
test('a series is used only for a range it actually covers', () => {
  assert.equal(seriesForRange(rows, 7).length, 7)
  assert.equal(seriesForRange(rows, 7).at(-1).date, rows.at(-1).date)
  assert.equal(seriesForRange(rows, 14).length, 14)
  // Half a range must not be drawn as the whole range: that line ends early and reads as activity stopping.
  assert.equal(seriesForRange(rows, 30), null)
  assert.equal(seriesForRange(null, 7), null)
  assert.equal(seriesForRange(rows, 0), null)
})

test('points keep the shape the chart already takes', () => {
  const pts = seriesPoints([{ date: '2026-12-05', events: 4, firstOpens: 2 }], 'firstOpens')
  assert.deepEqual(pts, [{ x: '2026-12-05', y: 2 }])
  assert.deepEqual(seriesPoints(null, 'events'), [])
})

test('a series survives the summary parser, and a bad row is dropped rather than charted as zero', () => {
  const parsed = parseSummary({ asOf: 1796553492090, summary: { series: [...rows, { date: 'nope', events: 1, firstOpens: 1 }, { date: '2026-12-06', events: null, firstOpens: 3 }] } })
  assert.equal(parsed.series.length, 14)
  const none = parseSummary({ asOf: 1796553492090, summary: { series: [{ date: 'x' }] } })
  assert.equal(none.series, undefined)
})

test('the cache reader returns nothing instead of throwing when there is no summary', () => {
  assert.equal(cachedSeries({ getItem: () => null }), null)
  assert.equal(cachedSeries({ getItem: () => { throw new Error('blocked') } }), null)
  const good = cachedSeries({ getItem: () => JSON.stringify({ asOf: 1796553492090, series: rows }) })
  assert.equal(good.length, 14)
})

// A series counted before environments were stamped includes test traffic. The chart may still draw it, but it must say
// so, and a carried-forward old series must never be relabelled as production.
test('the cache reader says whether the series is production-only', () => {
  const wrap = body => ({ getItem: () => JSON.stringify({ asOf: 1796553492090, series: rows, ...body }) })
  assert.equal(cachedSeriesInfo(wrap({ seriesEnv: 'prod' })).prod, true)
  assert.equal(cachedSeriesInfo(wrap({})).prod, false)
  assert.equal(cachedSeriesInfo(wrap({ seriesEnv: 'test' })).prod, false)
  assert.equal(cachedSeriesInfo({ getItem: () => null }), null)
})

// 2026-12-11: the amber banner over the chart is gone. It repeated on every visit until the server learned to count
// production rows on its own, and a warning that never clears teaches people to ignore warnings. The fact stays on the
// screen as one clause in the line that already says where the chart came from - the same news, once, quietly.
test('the overview names what the chart counts, and an unfiltered series is said once in the footnote', () => {
  const src = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes('seriesIsProd'))
  assert.ok(src.includes('بيشمل تسجيلات من نسخ تجريبية'), 'the unfiltered window is still stated')
  assert.ok(!src.includes('الرقم ده مش محدّث'), 'no warning banner over the chart')
  assert.ok(!src.includes('text-amber-700 dark:text-amber-300">الرقم ده'), 'and nothing amber says it')
  assert.ok(src.includes('بيئة الإنتاج بس'))
  assert.ok(src.includes("e.env === 'prod'"), 'the client-sample fallback keeps only rows that say they are production')
})

// A chart titled for user records that draws first-open events is a wrong label on screen. The server series counts
// first-open events, so when it is the source the chart says first opens; the user-records title stays only for the
// user-records fallback it describes.
test('the first chart is titled for what it draws', () => {
  const src = fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes("serverFirst ? at('أول فتح للتطبيق يومياً') : at('أول ظهور في السجلات يومياً')"))
  assert.ok(src.includes("<LineChart lang={lang} data={serverFirst} label={at('أول فتح للتطبيق يومياً')} valueLabel={at('أول فتح')}"))
  assert.ok(!src.includes("<LineChart data={serverFirst} label={at('أول ظهور في السجلات يومياً')}"))
})
