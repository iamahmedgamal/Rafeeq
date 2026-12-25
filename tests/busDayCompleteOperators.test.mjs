import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { busOperatorsInWindow, markBusDayComplete } from '../scripts/transport-fetch.mjs'
import { expectedBusOperators } from '../scripts/busOperators.mjs'

// The expected list is passed in these tests so each one is about the rule and not about who the tree happens to read.
const SJ = 'Super Jet (Arab Union for Land Transport)'
const THREE = ['Go Bus', SJ, 'Blue Bus']
// The asset floor is the sellable-station network (123), which no fixture in this file reaches: these tests are about
// the operator rule, so they pass the floor out of the way. The floor itself is pinned in
// tests/transportFloorProvisional20261225.test.mjs, where the production default is what is under test.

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
    '2026-12-19': set(1272, ['Go Bus', SJ]),
    '2026-12-20': set(1169, ['Go Bus', SJ, 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', SJ, 'Blue Bus']),
  }
  markBusDayComplete(sets, THREE, null, { minAssets: 0 })
  assert.equal(sets['2026-12-19'].complete, false, 'Blue Bus is missing, so 19 December is not a whole day')
  assert.equal(sets['2026-12-21'].complete, true)
})

test('the row share still has to hold: a covered day that is a sample is not complete', () => {
  const sets = {
    '2026-12-20': set(1169, ['Go Bus', SJ, 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', SJ, 'Blue Bus']),
  }
  markBusDayComplete(sets, THREE, null, { minAssets: 0 })
  assert.equal(sets['2026-12-20'].complete, false, '83% of the widest day is a running day, not a complete one')
  assert.equal(sets['2026-12-21'].complete, true)
})

test('every day carrying every operator and the share is complete, so the rule does not just say no', () => {
  const sets = {
    '2026-12-20': set(1400, ['Go Bus', SJ, 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', SJ, 'Blue Bus']),
  }
  markBusDayComplete(sets, THREE, null, { minAssets: 0 })
  assert.equal(sets['2026-12-20'].complete, true)
  assert.equal(sets['2026-12-21'].complete, true)
})

test('a company known to the tree but absent from every day makes every day incomplete', () => {
  // The list cannot come from the days being judged: a company missing from all of them is invisible to a list taken
  // from them, and the window would call itself whole (Ahmed, 20 Dec 2026). This is the case that rule exists for.
  const sets = {
    '2026-12-20': set(1400, ['Go Bus', SJ, 'Blue Bus']),
    '2026-12-21': set(1401, ['Go Bus', SJ, 'Blue Bus']),
  }
  markBusDayComplete(sets, ['Go Bus', SJ, 'Blue Bus', 'High Jet'], null, { minAssets: 0 })
  assert.equal(sets['2026-12-20'].complete, false)
  assert.equal(sets['2026-12-21'].complete, false)
})

test('the expected list is written outside the days it judges, and names every operator the fetcher reads', () => {
  const known = expectedBusOperators()
  assert.ok(known.includes('Go Bus') && known.includes('Blue Bus') && known.includes('High Jet'), known.join(', '))
  // Behaviour, not the signature's text: the rule takes the stored baseline (so the share half is measured against a
  // fixed reference, not the widest day in the window) and, since 25 Dec 2026, the operator network. A test that reads
  // the signature breaks on the first legitimate change and teaches people to edit the text instead of the behaviour
  // (Ahmed, 25 Dec 2026).
  const day = set(200, ['Go Bus', SJ, 'Blue Bus', 'High Jet'])
  const sets = { '2026-12-21': JSON.parse(JSON.stringify(day)) }
  const baseline = { rows: 200, assets: 4, day: '2026-12-21', provisional: false }
  markBusDayComplete(sets, ['Go Bus', SJ, 'Blue Bus', 'High Jet'], baseline, { minAssets: 0 })
  assert.equal(sets['2026-12-21'].complete, true, 'four companies and the baseline share are enough to be whole')
  const network = { 'Go Bus': 2, [SJ]: 1, 'Blue Bus': 1, 'High Jet': 1 }
  const short = { '2026-12-21': JSON.parse(JSON.stringify(day)) }
  markBusDayComplete(short, ['Go Bus', SJ, 'Blue Bus', 'High Jet'], baseline, { minAssets: 0, network })
  assert.equal(short['2026-12-21'].complete, false, 'Go Bus below its own station count is a sample, not a whole day')
})

test('the window is every operator on any day, sorted, and nothing else', () => {
  const sets = {
    '2026-12-19': set(10, ['Go Bus']),
    '2026-12-20': set(10, [SJ, 'Blue Bus']),
  }
  assert.deepEqual(busOperatorsInWindow(sets), ['Blue Bus', 'Go Bus', SJ])
})

test('a set with no operator at all is not complete', () => {
  const sets = { '2026-12-21': { total: 50, origins: [{ origin: 'x', rows: 50 }] } }
  markBusDayComplete(sets, THREE, null, { minAssets: 0 })
  assert.equal(sets['2026-12-21'].complete, false)
})

test('the fetcher uses this rule and not a second copy of it', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  // The fetcher hands the rule the list for that date: the known operators minus any the operator itself says runs
  // nothing that day.
  assert.match(src, /markBusDayComplete\(block\.sets, expectedBusOperators\(\)\.filter/)
  assert.equal((src.match(/>= widestBus \* COMPLETE_SHARE/g) || []).length, 0, 'the old share-only flag is gone')
  // The migration script and the recompute script both hand the rule the network now; what that means in behaviour is
  // the assertion above - a day short on one operator stays a sample. The call sites themselves are covered by
  // tests/transportFlagCallSitesPassNetwork20261225.test.mjs, and the writer's own refusal to claim completeness
  // without a network by tests/transportNoNetworkNoComplete20261225.test.mjs.
})
