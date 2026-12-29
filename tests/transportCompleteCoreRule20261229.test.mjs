// Complete means every core origin answered - by whichever operator runs it.
//
// 29 Dec 2026: the flag was decided by each operator's WHOLE published network (Super Jet 56) while a core day only reads
// the stations the baseline carries (41 of Super Jet's), so no bus day could ever be complete. main: «complete = كل
// وجهات الـcore اتردّت ... وأى إصلاح بيخلّى ٢٧ تطلع true وهو فيه ٢٣ ناقصة مرفوض».
import test from 'node:test'
import assert from 'node:assert/strict'
import { markBusDayComplete } from '../scripts/transport-fetch.mjs'

const DAY = '2026-12-29'
const SJ = 'Super Jet (Arab Union for Land Transport)'
const GJ = 'Go Bus'
const NETWORK = { [SJ]: 56, [GJ]: 57, 'High Jet': 7, 'Blue Bus': 3 }
const CORE = Array.from({ length: 20 }, (_, i) => `محطة ${i + 1}`)

// Every operator present and the row floor cleared, so the only thing left to decide the flag is the core test: 20
// origins spread over the four operators, each carrying enough rows to pass the 90% share of the 123-station network.
const OPS = [SJ, GJ, 'High Jet', 'Blue Bus']
const origin = (name, i) => ({ origin: name, operator: OPS[i % OPS.length], file: `bus-${name}.json`, rows: 7 })
const daySet = (names) => ({
  travelDate: DAY,
  total: names.length * 7,
  complete: false,
  origins: names.map((name, i) => origin(name, i)),
})
const index = (baseline) => ({
  meta: { busesNetwork: { operators: NETWORK, total: 123 }, ...(baseline ? { busesBaseline: baseline } : {}) },
  buses: { sets: { [DAY]: daySet(CORE) } },
})

test('a day holding every core origin is complete, even though no operator reached its whole network', () => {
  // A baseline that came from an earlier day: the reference, not this day's own list.
  const doc = index({ origins: CORE, assets: CORE.length, rows: CORE.length, seededFrom: '2026-12-26' })
  markBusDayComplete(doc.buses.sets, [SJ, GJ, 'High Jet', 'Blue Bus'], doc.meta.busesBaseline, { network: NETWORK, networkRequired: true })
  assert.equal(doc.buses.sets[DAY].complete, true)
  assert.equal(doc.buses.sets[DAY].missingCore, 0)
  assert.equal(doc.buses.sets[DAY].coreOrigins, CORE.length)
})

test('a day missing two core origins is not complete, and it says which', () => {
  const doc = index({ origins: CORE, assets: CORE.length, rows: CORE.length, seededFrom: '2026-12-26' })
  doc.buses.sets[DAY] = daySet(CORE.slice(0, CORE.length - 2))
  markBusDayComplete(doc.buses.sets, [SJ, GJ, 'High Jet', 'Blue Bus'], doc.meta.busesBaseline, { network: NETWORK, networkRequired: true })
  assert.equal(doc.buses.sets[DAY].complete, false)
  assert.equal(doc.buses.sets[DAY].missingCore, 2)
  assert.deepEqual(doc.buses.sets[DAY].missingCoreNames, CORE.slice(-2))
})

test('a baseline seeded from this very day is not used to judge it', () => {
  // No published baseline: the rule falls back to the operator test, which Go Bus at 1 of 57 fails.
  const doc = index(null)
  doc.buses.sets[DAY] = { ...daySet(CORE.slice(0, 1)), travelDate: DAY }
  doc.meta.busesBaseline = { origins: CORE.slice(0, 1), assets: 1, rows: 1, seededFrom: DAY }
  markBusDayComplete(doc.buses.sets, [SJ, GJ, 'High Jet', 'Blue Bus'], doc.meta.busesBaseline, { network: NETWORK, networkRequired: true })
  assert.equal(doc.buses.sets[DAY].complete, false, 'its own list would have made it true by construction')
})
