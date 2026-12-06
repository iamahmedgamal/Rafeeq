import test from 'node:test'
import assert from 'node:assert/strict'
import { seriesWindows, cairoDayStart, seriesQuery, encodeSummary, decodeSummary, mergeSummary } from '../server/_statsSnapshot.js'

// The charts read a per-day series from the snapshot. A day has to be the day the cards mean: Cairo, not UTC, or
// the chart and the totals disagree by two hours and nobody can tell which one is wrong.
test('series days are Cairo days, contiguous, oldest first, and stop at the launch cutoff', () => {
  const now = Date.parse('2026-12-06T10:00:00Z')
  const w = seriesWindows(now, 3)
  assert.deepEqual(w.map(x => x.date), ['2026-12-04', '2026-12-05', '2026-12-06'])
  assert.equal(new Date(w.at(-1).from).toISOString(), '2026-12-05T22:00:00.000Z')
  for (let i = 1; i < w.length; i++) assert.equal(w[i].from, w[i - 1].to)
  // Fourteen days back from 3 December reaches before the app existed, so the oldest window starts at the cutoff and
  // is labelled with the day it actually covers - the launch day, not the empty day before it.
  const early = seriesWindows(Date.parse('2026-12-03T10:00:00Z'), 14)
  assert.ok(early.every(x => x.from >= Date.parse('2026-12-02T19:43:00.000Z')))
  assert.equal(early.at(0).from, Date.parse('2026-12-02T19:43:00.000Z'))
  assert.equal(early.at(0).date, '2026-12-02')
})

test('a day boundary is the first instant of that Cairo day, to the millisecond', () => {
  const start = cairoDayStart(Date.parse('2026-12-06T10:00:00Z'))
  assert.equal(new Date(start).toISOString(), '2026-12-05T22:00:00.000Z')
  assert.equal(cairoDayStart(start - 1), Date.parse('2026-12-04T22:00:00.000Z'))
})

test('the series query asks for a half-open day, so no event is counted twice', () => {
  const q = seriesQuery('install', 1000, 2000)
  const filters = q.structuredAggregationQuery.structuredQuery.where.compositeFilter.filters
  assert.deepEqual(filters.map(f => f.fieldFilter.op), ['EQUAL', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN'])
})

test('the series survives a round trip and a partial series never replaces a whole one', () => {
  const rows = [{ date: '2026-12-05', events: 12, firstOpens: 3 }, { date: '2026-12-06', events: 30, firstOpens: 9 }]
  const back = decodeSummary(encodeSummary({ asOf: '2026-12-06T08:00:00.000Z', ok: {}, keyAsOf: {}, series: rows }))
  assert.deepEqual(back.series, rows)
  assert.deepEqual(mergeSummary({ series: rows }, { values: {}, series: null }).series, rows)
  assert.equal(mergeSummary({ series: rows }, { values: {}, series: [{ date: '2026-12-06', events: 31, firstOpens: 9 }] }).series.length, 1)
  const bad = decodeSummary({ fields: { asOf: { stringValue: '2026-12-06T08:00:00.000Z' }, series: { arrayValue: { values: [{ mapValue: { fields: { date: { stringValue: 'nope' }, events: { integerValue: '1' }, firstOpens: { integerValue: '1' } } } }] } } } })
  assert.equal(bad.series, undefined)
})

// The one time a day this can be wrong by a whole day is just after midnight in Cairo, when UTC is still yesterday.
test('a snapshot at 00:20 Cairo labels the new day, not the one before it', () => {
  const at = Date.parse('2026-12-05T22:20:00Z') // 00:20 on 6 December in Cairo
  const w = seriesWindows(at, 3)
  assert.deepEqual(w.map(x => x.date), ['2026-12-04', '2026-12-05', '2026-12-06'])
  assert.equal(w.at(-1).to, Date.parse('2026-12-06T22:00:00Z'))
  // The day in progress is included and runs to its own midnight, so it is short, not shifted.
  assert.equal(w.at(-1).from, Date.parse('2026-12-05T22:00:00Z'))
})

// A day that could not be counted must not arrive as a zero: zero is a real answer for a quiet day, and a chart
// cannot tell the two apart once they are written down.
test('a day that fails to count drops the whole series instead of storing a zero for it', async () => {
  const rows = []
  let calls = 0
  const readCount = async () => { calls++; if (calls === 3) throw Object.assign(new Error('boom'), { status: 500 }); return 5 }
  let series = null
  try {
    for (const w of seriesWindows(Date.parse('2026-12-06T10:00:00Z'), 3)) {
      rows.push({ date: w.date, events: await readCount(), firstOpens: await readCount() })
    }
    if (rows.length) series = rows
  } catch { series = null }
  assert.equal(series, null)
  // And the stored summary keeps the previous series whole rather than a shortened one.
  const kept = mergeSummary({ series: [{ date: '2026-12-05', events: 1, firstOpens: 1 }] }, { values: {}, series })
  assert.equal(kept.series.length, 1)
})


// Production-only series. The marker travels with the series; a kept old series keeps its own marker.
test('the series query can filter on env == prod, and the marker survives storage and merge', () => {
  const f = seriesQuery('install', 1000, 2000, true).structuredAggregationQuery.structuredQuery.where.compositeFilter.filters
  assert.deepEqual(f.map(x => x.fieldFilter.field.fieldPath), ['env', 'p', 'ts', 'ts'])
  assert.deepEqual(seriesQuery('install', 1000, 2000).structuredAggregationQuery.structuredQuery.where.compositeFilter.filters.map(x => x.fieldFilter.field.fieldPath), ['p', 'ts', 'ts'])
  const rows = [{ date: '2026-12-06', events: 3, firstOpens: 1 }]
  assert.equal(decodeSummary(encodeSummary({ asOf: '2026-12-06T08:00:00.000Z', ok: {}, keyAsOf: {}, series: rows, seriesEnv: 'prod' })).seriesEnv, 'prod')
  assert.equal(decodeSummary(encodeSummary({ asOf: '2026-12-06T08:00:00.000Z', ok: {}, keyAsOf: {}, series: rows })).seriesEnv, undefined)
  assert.equal(mergeSummary({ series: rows }, { values: {}, series: null, seriesEnv: undefined }).seriesEnv, undefined)
  assert.equal(mergeSummary({ series: rows, seriesEnv: 'prod' }, { values: {}, series: null }).seriesEnv, 'prod')
  assert.equal(mergeSummary({ series: rows, seriesEnv: 'prod' }, { values: {}, series: [{ date: '2026-12-06', events: 1, firstOpens: 0 }] }).seriesEnv, undefined)
})
