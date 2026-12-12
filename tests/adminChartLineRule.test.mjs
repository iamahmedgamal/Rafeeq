// The chart rule the owner set on 2026-12-11: a line only once five days in the range carry a number. Under that the
// screen shows the range's total as a number and one line saying where clean counting starts, and the line comes back
// by itself when the fifth day arrives. The default range is seven days, because that is what he tracks daily.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { MIN_LINE_DAYS, daysWithData, canDrawLine } from '../src/admin/chartSeries.js'
import { normalizeViewState } from '../src/admin/overviewViewState.js'

const overview = () => fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const rows = (...ys) => ys.map((y, i) => ({ date: `2026-12-0${i + 1}`, firstOpens: y, events: y * 10 }))

test('a line is drawn only when five days carry a number', () => {
  assert.equal(MIN_LINE_DAYS, 5)
  assert.equal(daysWithData(rows(0, 0, 0, 0), 'firstOpens'), 0)
  assert.equal(canDrawLine(rows(0, 0, 0, 0), 'firstOpens'), false)
  // Four days with activity is still four points: drawn as a line it reads as a trend that stops.
  assert.equal(daysWithData(rows(1, 0, 2, 0, 3, 0, 4), 'firstOpens'), 4)
  assert.equal(canDrawLine(rows(1, 0, 2, 0, 3, 0, 4), 'firstOpens'), false)
  // The fifth day switches it back on by itself; nobody has to remember to turn the chart back on.
  assert.equal(daysWithData(rows(1, 0, 2, 0, 3, 0, 4, 5), 'firstOpens'), 5)
  assert.equal(canDrawLine(rows(1, 0, 2, 0, 3, 0, 4, 5), 'firstOpens'), true)
  // The two views are counted on their own keys, so a busy activity series cannot put a line under a flat one.
  assert.equal(canDrawLine(rows(0, 0, 0, 0, 0), 'firstOpens'), false)
  assert.equal(canDrawLine(rows(1, 1, 1, 1, 1), 'events'), true)
})

test('a missing or malformed series is not a series with data', () => {
  assert.equal(canDrawLine(null, 'firstOpens'), false)
  assert.equal(canDrawLine(undefined, 'events'), false)
  assert.equal(canDrawLine('nope', 'events'), false)
  assert.equal(daysWithData([{ date: 'x', firstOpens: null }, { date: 'y' }, null, { date: 'z', firstOpens: -1 }], 'firstOpens'), 0)
})

test('the home screen follows the rule and opens on seven days', () => {
  const src = overview()
  // The default moved into overviewViewState.js when the period started surviving a tab change. What this line
  // protects is unchanged: a fresh session opens on seven days, never on the whole launch window.
  assert.equal(normalizeViewState(null).range, '7', 'the default range is seven days')
  assert.ok(src.includes('useState(() => readViewState().range)'), 'the screen reads that default instead of hard-coding its own')
  assert.ok(!src.includes("useState('launch')"), 'and not the whole launch window')
  assert.ok(src.includes('canDrawLine(serverRows, chartKey)'), 'the line decision comes from the tested helper')
  assert.ok(src.includes('daysWithData(serverRows, chartKey)'), 'and so does the count of days with data')
  assert.ok(src.includes('الخط بيرجع لوحده لما يبقى فيه 5 أيام'), 'the screen says the line comes back by itself')
  assert.ok(src.includes('العدّ النضيف بيبدأ من نسخة'), 'and where clean counting starts')
  assert.ok(src.includes('chartTotal'), 'the number shown is the range total, not a dash in place of a read')
  assert.ok(src.includes("chartView === 'first' ? 'firstOpens' : 'events'"), 'both views use the rule')
})
