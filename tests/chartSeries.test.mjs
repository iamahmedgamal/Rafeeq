import test from 'node:test'
import assert from 'node:assert/strict'
import { seriesForRange, seriesPoints, cachedSeries } from '../src/admin/chartSeries.js'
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
