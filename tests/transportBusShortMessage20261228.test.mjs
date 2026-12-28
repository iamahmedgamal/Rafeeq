// 28 Dec 2026: the gate printed, for three runs in a row,
//   `the bus set for 2026-12-28 is short: 996 rows over 103 origins against 996 rows over 103 origins on 2026-12-28;
//    0 origin(s) did not come back`
// The day was being compared with itself - the stored baseline was set FROM that day - and the line called it short
// while naming nothing that was missing. The real reason was per operator: the completeness flag asks every operator
// for its own sellable-station count and Go Bus was at 51 of 57. A message that cannot name what is short is a message
// that sends the morning looking in the wrong place.
import test from 'node:test'
import assert from 'node:assert/strict'
import { busCompletenessProblems } from '../scripts/busCompleteness.mjs'

const OPS = {
  'Go Bus': 51,
  'Super Jet (Arab Union for Land Transport)': 41,
  'High Jet': 4,
  'Blue Bus': 3,
  Horus: 4,
}
const NETWORK = { operators: { 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }, total: 123 }

// The 28th as the index holds it: every baseline station came back, per operator exactly the baseline's counts.
function day28({ rows = 996, missingOperator = null, drop = 0 } = {}) {
  const origins = []
  for (const [operator, count] of Object.entries(OPS)) {
    if (operator === missingOperator) continue
    for (let i = 0; i < count; i += 1) origins.push({ operator, origin: `${operator}-${i}`, rows: 9 })
  }
  origins.splice(0, drop)
  return { total: rows, complete: false, origins }
}
const baselineOf28 = () => ({ rows: 996, assets: OPS && Object.values(OPS).reduce((a, b) => a + b, 0), day: '2026-12-28', origins: day28().origins.map(o => o.origin) })

test('a day compared with its own baseline is not called short, and the operator shortfall is named', () => {
  const lines = busCompletenessProblems({ '2026-12-28': day28() }, { require: true, baseline: baselineOf28(), requireDay: '2026-12-28', network: NETWORK })
  assert.equal(lines.length, 1)
  const line = lines[0]
  assert.ok(!line.includes('is short:'), 'the day is not short of stations, so it must not be called short')
  assert.ok(!line.includes('0 origin(s) did not come back'), 'a zero count is not a finding')
  assert.ok(!line.includes('against 996 rows over 103 origins on 2026-12-28'), 'the day is not its own reference')
  assert.match(line, /short per operator/)
  assert.match(line, /Go Bus 51 of 57/)
  assert.match(line, /Super Jet \(Arab Union for Land Transport\) 41 of 56/)
})

test('a day that is whole by both measures is reported as a flag that disagrees, never as a short day', () => {
  const whole = day28()
  // Give every operator its network count, so neither the station list nor the operator counts can find a gap.
  const extra = []
  for (const [operator, count] of Object.entries(NETWORK.operators)) {
    const have = whole.origins.filter(o => o.operator === operator).length
    for (let i = have; i < count; i += 1) extra.push({ operator, origin: `${operator}-extra-${i}`, rows: 1 })
  }
  whole.origins.push(...extra)
  const lines = busCompletenessProblems({ '2026-12-28': whole }, { require: true, baseline: baselineOf28(), requireDay: '2026-12-28', network: NETWORK })
  assert.equal(lines.length, 1)
  assert.match(lines[0], /says it is not complete, but every station came back/)
  assert.match(lines[0], /the flag disagrees/)
  assert.ok(!lines[0].includes('is short'))
})

test('a real gap still reads as it always did: the count and the names', () => {
  const lines = busCompletenessProblems({ '2026-12-28': day28({ drop: 3 }) }, { require: true, baseline: baselineOf28(), requireDay: '2026-12-28', network: NETWORK })
  const line = lines.find(l => l.includes('is short:'))
  assert.ok(line, 'a day missing stations is still a short day')
  assert.match(line, /3 origin\(s\) did not come back: /)
})

test('without a network the message keeps the old shape: the station list is all it can judge', () => {
  const lines = busCompletenessProblems({ '2026-12-28': day28() }, { require: true, baseline: baselineOf28(), requireDay: '2026-12-28' })
  assert.equal(lines.length, 1)
  assert.match(lines[0], /the flag disagrees/, 'no network means no operator claim can be made')
})
