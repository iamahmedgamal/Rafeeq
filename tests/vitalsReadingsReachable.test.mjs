import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { READINGS_PAGE, readingsFor, visibleReadings } from '../src/utils/vitals.js'

// The log printed «السجل (31)» over 30 rows with no control, so the header promised a reading the screen could not
// show. Raising 30 to 50 would only move the cliff, so the test asserts reachability: with 31 stored readings the
// 31st is on screen after the control is used, and the first page is a page rather than the whole story.
const readings = Array.from({ length: 31 }, (_, i) => ({
  id: 'r' + i, memberId: 'm1', type: 'bp', at: 1000 + i, sys: 120, dia: 80
}))

test('31 readings: the count, the first page and the way to the rest agree', () => {
  const rows = readingsFor(readings, 'm1', 'bp')
  assert.equal(rows.length, 31, 'the header prints this number')

  const first = visibleReadings(rows, false)
  assert.equal(first.length, READINGS_PAGE)
  assert.ok(!first.some(r => r.id === 'r0'), 'the oldest reading is not on the first page')

  const all = visibleReadings(rows, true)
  assert.equal(all.length, 31, 'the control reveals every stored reading')
  assert.ok(all.some(r => r.id === 'r0'), 'including the oldest')
})

test('the log carries the control instead of a bare cap', () => {
  const src = fs.readFileSync(new URL('../src/components/VitalsLog.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('rows.slice(0, 30)'), 'no silent cap in the render')
  assert.ok(src.includes('visibleReadings(rows, showAll)'), 'the list renders through the selector')
  assert.ok(src.includes('عرض كل القراءات'), 'and the control is on screen')
})
