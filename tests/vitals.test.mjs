import test from 'node:test'
import assert from 'node:assert/strict'
import { addReading, classifyReading, formatReading, normalizeReading, readingsFor, seriesOf, pruneMember, formatReadingTime } from '../src/utils/vitals.js'

const R = o => normalizeReading({ memberId: 'self', at: 1, ...o })
test('rejects invalid and out-of-range readings', () => {
  assert.equal(R({ type: 'bp', sys: 'abc', dia: 80 }), null)
  assert.equal(R({ type: 'bp', sys: 120 }), null)
  assert.equal(R({ type: 'temp', v: 50 }), null)
  assert.equal(R({ type: 'nope', v: 1 }), null)
  assert.equal(normalizeReading({ type: 'temp', v: 37 }), null)
})
test('accepts comma decimals and rounds', () => {
  assert.equal(R({ type: 'temp', v: '38,64' }).v, 38.6)
  assert.equal(R({ type: 'sugar', v: '95.4', ctx: 'weird' }).ctx, 'random')
})
test('blood pressure levels', () => {
  const lv = (s, d) => classifyReading(R({ type: 'bp', sys: s, dia: d })).level
  assert.equal(lv(118, 76), 'ok'); assert.equal(lv(135, 82), 'watch'); assert.equal(lv(150, 95), 'high')
  assert.equal(lv(185, 100), 'red'); assert.equal(lv(170, 121), 'red'); assert.equal(lv(75, 50), 'red'); assert.equal(lv(88, 62), 'watch')
})
test('sugar levels by context', () => {
  const lv = (v, ctx) => classifyReading(R({ type: 'sugar', v, ctx })).level
  assert.equal(lv(90, 'fasting'), 'ok'); assert.equal(lv(110, 'fasting'), 'watch'); assert.equal(lv(130, 'fasting'), 'high')
  assert.equal(lv(130, 'after'), 'ok'); assert.equal(lv(160, 'after'), 'watch'); assert.equal(lv(210, 'after'), 'high')
  assert.equal(lv(65, 'fasting'), 'red'); assert.equal(lv(350, 'after'), 'red')
  assert.ok(classifyReading(R({ type: 'sugar', v: 60, ctx: 'fasting' })).red.length > 0)
})
test('temperature, spo2, pulse', () => {
  assert.equal(classifyReading(R({ type: 'temp', v: 36.8 })).level, 'ok')
  assert.equal(classifyReading(R({ type: 'temp', v: 38.2 })).level, 'watch')
  assert.equal(classifyReading(R({ type: 'temp', v: 39.2 })).level, 'high')
  assert.equal(classifyReading(R({ type: 'temp', v: 40.1 })).level, 'red')
  assert.equal(classifyReading(R({ type: 'spo2', v: 97 })).level, 'ok')
  assert.equal(classifyReading(R({ type: 'spo2', v: 93 })).level, 'watch')
  assert.equal(classifyReading(R({ type: 'spo2', v: 90 })).level, 'red')
  assert.equal(classifyReading(R({ type: 'pulse', v: 72 })).level, 'ok')
  assert.equal(classifyReading(R({ type: 'pulse', v: 120 })).level, 'watch')
  assert.equal(classifyReading(R({ type: 'pulse', v: 35 })).level, 'red')
})
test('children get no adult judgment at all, temperature and oxygen included', () => {
  assert.equal(classifyReading(R({ type: 'bp', sys: 150, dia: 95 }), { adult: false }).level, 'none')
  assert.equal(classifyReading(R({ type: 'temp', v: 40.5 }), { adult: false }).level, 'none')
  assert.equal(classifyReading(R({ type: 'spo2', v: 89 }), { adult: false }).level, 'none')
})
test('list helpers: sorted, capped, per member, latin digits', () => {
  let list = []
  list = addReading(list, { memberId: 'a', type: 'temp', v: 37, at: 3000 })
  list = addReading(list, { memberId: 'a', type: 'temp', v: 38, at: 1000 })
  list = addReading(list, { memberId: 'b', type: 'temp', v: 36.5, at: 2000 })
  assert.equal(addReading(list, { memberId: 'a', type: 'temp', v: 'x' }), null)
  assert.deepEqual(readingsFor(list, 'a', 'temp').map(r => r.v), [37, 38])
  assert.deepEqual(seriesOf(readingsFor(list, 'a', 'temp')), [38, 37])
  assert.equal(pruneMember(list, 'a').length, 1)
  assert.equal(formatReading(R({ type: 'bp', sys: 120, dia: 80 })), '120/80')
  assert.match(formatReadingTime(new Date(2026, 10, 30, 9, 5).getTime()), /^30\/11\/2026 09:05$/)
  const many = Array.from({ length: 1005 }, (_, i) => ({ memberId: 'a', type: 'pulse', v: 70, at: i }))
  let big = []; for (const m of many) big = addReading(big, m)
  assert.equal(big.length, 1000)
})
test('oxygen: 92 or less is red, 93 is not (NHS England home oximeter leaflet)', () => {
  const lv = v => classifyReading(R({ type: 'spo2', v })).level
  assert.equal(lv(91), 'red'); assert.equal(lv(92), 'red'); assert.equal(lv(93), 'watch'); assert.equal(lv(94), 'watch')
  assert.equal(lv(95), 'ok'); assert.equal(lv(98), 'ok')
  assert.ok(classifyReading(R({ type: 'spo2', v: 92 })).red.length > 0)
})
