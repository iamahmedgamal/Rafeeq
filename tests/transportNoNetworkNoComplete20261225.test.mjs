import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeWebSet } from '../scripts/transport-fetch.mjs'
import { KNOWN_BUS_OPERATORS } from '../scripts/busOperators.mjs'

// Ahmed, 25 Dec 2026: the writer must not refuse the day - that would stop the whole day's publish - but it must never
// claim completeness without the operator network. Without it the only test left is the row share, and that is exactly
// what flagged 25 Dec complete from 04:05 to 11:38 while Go Bus sat at 41 origins of 57 and Super Jet at 41 of 56.
const PER_OPERATOR = { 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }
const origin = (operator, name, rows) => ({ operator, origin: name, file: `${operator}.json`, rows })
function wholeDay(rowsPerOrigin = 3) {
  const out = []
  for (const o of KNOWN_BUS_OPERATORS) {
    for (let i = 0; i < (PER_OPERATOR[o.operator] || 0); i += 1) out.push(origin(o.operator, `stop-${o.operator}-${i}`, rowsPerOrigin))
  }
  return out
}

function withStderr(fn) {
  const lines = []
  const real = console.error
  console.error = (...args) => lines.push(args.join(' '))
  try { fn() } finally { console.error = real }
  return lines.join('\n')
}

test('a day that is whole on the numbers is still written complete:false when the index carries no operator network', () => {
  const index = { meta: {} }
  const log = withStderr(() => mergeWebSet(index, 'bus', '2026-12-26', wholeDay(), '2026-12-26'))
  assert.equal(index.buses.sets['2026-12-26'].complete, false, 'no network means no completeness claim')
  assert.equal(index.meta.sets.busesByDate['2026-12-26'].complete, false, 'the map the parser reads says the same')
  assert.match(log, /no operator network/, 'the reason is in the log, with the day')
  assert.match(log, /2026-12-26/)
})

test('the same day is complete once the network is there', () => {
  const index = { meta: { busesNetwork: { operators: PER_OPERATOR, total: 123 } } }
  const log = withStderr(() => mergeWebSet(index, 'bus', '2026-12-26', wholeDay(), '2026-12-26'))
  assert.equal(index.buses.sets['2026-12-26'].complete, true, 'with the network, every operator reached its own count')
  assert.doesNotMatch(log, /no operator network/)
})
