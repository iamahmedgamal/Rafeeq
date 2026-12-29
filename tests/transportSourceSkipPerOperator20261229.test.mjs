// "Already read" is a fact about one operator, not about the day.
//
// 29 Dec 2026: Go Bus held 1 of its 51 origins for 2026-12-29 and the run skipped it as "already read for this date",
// because its mark said the read finished today. The day could then only be repaired by the twenty-origin gap pass,
// and the queue kept moving over a day that was never going to fill. Main's rule: skip a source only when all of its
// own origins are in the day, so a run spends its time on the operator that is short.
import test from 'node:test'
import assert from 'node:assert/strict'
import { sourcesAlreadyRead, operatorBaseline } from '../scripts/transport-fetch.mjs'

const SUPERJET = 'Super Jet (Arab Union for Land Transport)'
const marks = (at = '2026-12-29T05:00:00Z') => ({ '2026-12-29': {
  superjet: { done: true, at },
  gobus: { done: true, at },
} })
const index = () => ({
  meta: { sources: marks() },
  buses: { sets: {
    '2026-12-28': { origins: [
      { operator: SUPERJET, origin: 'A' },
      { operator: 'Go Bus', origin: 'G1' },
      { operator: 'Go Bus', origin: 'G2' },
    ] },
    '2026-12-29': { origins: [
      { operator: SUPERJET, origin: 'A' },
      { operator: 'Go Bus', origin: 'G1' },
    ] },
  } },
})

test('a whole operator is skipped and a short one is asked again', () => {
  const already = sourcesAlreadyRead(index(), '2026-12-29', '2026-12-29')
  assert.deepEqual(Object.keys(already), ['superjet'], 'Go Bus is short, so Go Bus is read again')
})

test('the baseline is each operator own origin list, from the newest day that holds it', () => {
  const baseline = operatorBaseline(index(), '2026-12-29')
  assert.equal(baseline[SUPERJET].size, 1)
  assert.equal(baseline['Go Bus'].size, 2)
})

test('a mark from another day is still not trusted', () => {
  const stale = index()
  stale.meta.sources = marks('2026-12-28T23:00:00Z')
  assert.deepEqual(sourcesAlreadyRead(stale, '2026-12-29', '2026-12-29'), {})
})

test('with no earlier day to compare against, the old behaviour stands', () => {
  const fresh = index()
  delete fresh.buses.sets['2026-12-28']
  assert.deepEqual(Object.keys(sourcesAlreadyRead(fresh, '2026-12-29', '2026-12-29')).sort(), ['gobus', 'superjet'])
})
