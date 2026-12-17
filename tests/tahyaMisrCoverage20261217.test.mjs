// «تحيا مصر» coverage is generated from the railway's operating timetable
// (scripts/gen-tahya-misr-trains.mjs): the whole Improver family, not one Suez row.
// The table publishes no fare, so every generated row must keep price «غير مؤكد».
import test from 'node:test'
import assert from 'node:assert/strict'
import { TRAINS, TAHYA_MISR_TRAIN_NUMBERS } from '../src/data/transit.js'
import { TAHYA_MISR_TRAINS } from '../src/data/tahyaMisrTrains.js'
import { readFileSync } from 'node:fs'

test('the Tahya Misr family is covered, not a single row', () => {
  assert.ok(TAHYA_MISR_TRAINS.length >= 500, `generated rows ${TAHYA_MISR_TRAINS.length}`)
  assert.equal(TAHYA_MISR_TRAIN_NUMBERS.length, TAHYA_MISR_TRAINS.length + 3)
  assert.equal(new Set(TAHYA_MISR_TRAIN_NUMBERS).size, TAHYA_MISR_TRAIN_NUMBERS.length, 'no duplicate numbers')
})

// The file's register line — how many rows it carries and the family total — is written by
// the generator from the row count, so it can never drift from the data. This pins it: a
// hand-typed number in that header fails here instead of being noticed months later.
test('the register line in the generated file matches the rows it carries', () => {
  const text = readFileSync(new URL('../src/data/tahyaMisrTrains.js', import.meta.url), 'utf8')
  const rows = text.match(/^\/\/ (\d+) «تحيا مصر»/m)
  const total = text.match(/family total is (\d+)/)
  assert.ok(rows, 'the register line (row count) is missing from the header')
  assert.ok(total, 'the register line (family total) is missing from the header')
  assert.equal(Number(rows[1]), TAHYA_MISR_TRAINS.length)
  assert.equal(Number(total[1]), TAHYA_MISR_TRAINS.length + 3)
})

test('every generated row has official times/stops and no invented fare', () => {
  for (const r of TAHYA_MISR_TRAINS) {
    assert.equal(r.type, 'تحيا مصر')
    assert.equal(r.price, 'غير مؤكد', `train ${r.no} price`)
    assert.ok(r.source.startsWith('https://obs.enr.gov.eg/'), `train ${r.no} source`)
    assert.ok(r.stops.length >= 2 && r.line.includes('←'), `train ${r.no} stops`)
    assert.match(r.dep, /^\d{2}:\d{2} [صم]$/, `train ${r.no} dep`)
    assert.match(r.arr, /^\d{2}:\d{2} [صم]$/, `train ${r.no} arr`)
  }
})

test('known Tahya Misr trains from the official table are present', () => {
  const byNo = new Map(TRAINS.filter(r => r.type === 'تحيا مصر').map(r => [r.no, r]))
  assert.equal(byNo.get('143').dep, '07:30 ص') // الفيوم ← الواسطي
  assert.equal(byNo.get('4603').dep, '05:00 ص') // عدلي منصور ← السويس
  assert.ok(byNo.has('744'), 'نجع حمادي ← الأقصر')
})
