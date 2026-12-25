// The completeness rule can only judge the operators it is given, and it was given two of four.
//
// 25 Dec 2026: meta.busesNetwork named Go Bus (57) and Super Jet (56) and nothing else, so High Jet (7) and Blue Bus (3)
// were in nobody's arithmetic: a day could lose the whole company and still clear every check. The numbers now come
// from each operator's own source at read time - High Jet from the distinct stop names in routes.php, Blue Bus from the
// city list it sells from - and the total is one number with the fallback floor, not two numbers meaning the same thing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { KNOWN_BUS_OPERATORS } from '../scripts/busOperators.mjs'
import { BUS_ASSETS_FLOOR } from '../scripts/dayBaseline.mjs'

const index = JSON.parse(readFileSync(new URL('../public/data/transport-prices.index.json', import.meta.url), 'utf8'))
const network = index?.meta?.busesNetwork?.operators || null

test('the published network names every operator the tree knows', () => {
  assert.ok(network, 'the index publishes no per-operator network')
  const named = Object.keys(network).sort()
  const known = KNOWN_BUS_OPERATORS.map(o => o.operator).sort()
  assert.deepEqual(named, known, 'an operator in the list is missing from the network, so nothing measures it')
})

test('every operator in the network carries a count the rule can use', () => {
  for (const [operator, count] of Object.entries(network || {})) {
    assert.ok(Number(count) > 0, `${operator} has no station count`)
  }
})

test('the network total is the sum of its operators, and one number with the fallback floor', () => {
  const sum = Object.values(network || {}).reduce((n, v) => n + Number(v), 0)
  assert.equal(index.meta.busesNetwork.total, sum, 'total and the operators disagree')
  // BUS_ASSETS_FLOOR is the fallback the rule uses when an index carries no network at all: it has to be the same
  // network, or a fresh index would be judged against a different size than a published one.
  assert.equal(sum, BUS_ASSETS_FLOOR, `the network sums to ${sum} while the fallback floor is ${BUS_ASSETS_FLOOR}`)
})
