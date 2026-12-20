import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { busOperatorsInWindow, markBusDayComplete } from '../scripts/transport-fetch.mjs'

// 19 December 2026 was published as complete with two companies on it. Blue Bus reports three origins, so its absence
// cost the day 3 rows out of 1,272 and the 90% row-share test waved it through. Ahmed, 20 Dec 2026: a day is complete
// only when every operator that appears on any day of the window appears on it too, and a day where a company really
// did not run is allowed to read incomplete.

const set = (total, operators) => ({
  total,
  origins: operators.map((operator, i) => ({ operator, origin: `${operator}-${i}`, rows: 1 })),
})

test('an operator missing from one day makes that day incomplete, however few rows it brings', () => {
  const sets = {
    '2026-12-19': set(1272, ['Go Bus', 'Super Jet']),
    '2026-12-20': set(1169, ['Go Bus', 'Super Jet', 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', 'Super Jet', 'Blue Bus']),
  }
  markBusDayComplete(sets)
  assert.equal(sets['2026-12-19'].complete, false, 'Blue Bus is missing, so 19 December is not a whole day')
  assert.equal(sets['2026-12-21'].complete, true)
})

test('the row share still has to hold: a covered day that is a sample is not complete', () => {
  const sets = {
    '2026-12-20': set(1169, ['Go Bus', 'Super Jet', 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', 'Super Jet', 'Blue Bus']),
  }
  markBusDayComplete(sets)
  assert.equal(sets['2026-12-20'].complete, false, '83% of the widest day is a running day, not a complete one')
  assert.equal(sets['2026-12-21'].complete, true)
})

test('every day carrying every operator and the share is complete, so the rule does not just say no', () => {
  const sets = {
    '2026-12-20': set(1400, ['Go Bus', 'Super Jet', 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', 'Super Jet', 'Blue Bus']),
  }
  markBusDayComplete(sets)
  assert.equal(sets['2026-12-20'].complete, true)
  assert.equal(sets['2026-12-21'].complete, true)
})

test('the window is every operator on any day, sorted, and nothing else', () => {
  const sets = {
    '2026-12-19': set(10, ['Go Bus']),
    '2026-12-20': set(10, ['Super Jet', 'Blue Bus']),
  }
  assert.deepEqual(busOperatorsInWindow(sets), ['Blue Bus', 'Go Bus', 'Super Jet'])
})

test('a set with no operator at all is not complete', () => {
  const sets = { '2026-12-21': { total: 50, origins: [{ origin: 'x', rows: 50 }] } }
  markBusDayComplete(sets)
  assert.equal(sets['2026-12-21'].complete, false)
})

test('the fetcher uses this rule and not a second copy of it', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(src, /markBusDayComplete\(block\.sets\)/)
  assert.equal((src.match(/>= widestBus \* COMPLETE_SHARE/g) || []).length, 0, 'the old share-only flag is gone')
  const migration = readFileSync(new URL('../scripts/add-train-files-to-sets.mjs', import.meta.url), 'utf8')
  assert.match(migration, /markBusDayComplete\(busSets\)/)
})
