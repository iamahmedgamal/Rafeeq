// 27 Dec 2026 (main): «كامل» = every station the operator actually serves that day, not every station in the flat
// baseline. The baseline lists 123 names while the real ceiling is 106-111, so counting the difference made every day
// read short for ever - a false alarm that costs the flag its meaning. A station no operator lists is `not_served`.
import test from 'node:test'
import assert from 'node:assert/strict'
import { busDayGaps, servedStations } from '../scripts/busCompleteness.mjs'

const names = {
  'Go Bus': ['القاهرة', 'الجيزة', 'دهب'],
  'Super Jet (Arab Union for Land Transport)': ['القاهرة', 'الإسكندرية'],
}
const day = (origins) => ({ complete: false, origins: origins.map((origin) => ({ origin, rows: 3 })) })

test('the served list is the union of what the operators publish, not a flat baseline', () => {
  const served = servedStations(names)
  assert.equal(served.size, 4, 'القاهرة is served by two operators and is one station')
  assert.ok(served.has('دهب') && served.has('الإسكندرية'))
})

test('a station no operator serves is not a gap', () => {
  const gaps = busDayGaps(day(['القاهرة', 'الجيزة', 'دهب', 'الإسكندرية', 'مدينة نصر']), names)
  assert.deepEqual(gaps.missing, [], 'the day holds every served station')
  assert.deepEqual(gaps.notServed, ['مدينة نصر'], 'held but served by nobody: marked, not counted as missing')
})

test('a real gap stays a gap: what the operator serves and the day does not hold', () => {
  const gaps = busDayGaps(day(['القاهرة', 'الجيزة']), names)
  assert.deepEqual(gaps.missing, ['الإسكندرية', 'دهب'])
  assert.equal(gaps.served, 4)
  assert.equal(gaps.held, 2)
})

test('with no published lists nothing is declared not_served, so the doubt never hides a gap', () => {
  const gaps = busDayGaps(day(['القاهرة']), {})
  assert.equal(gaps.served, 0)
  assert.deepEqual(gaps.notServed, [])
})
