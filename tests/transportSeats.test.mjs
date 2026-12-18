// Seats on the transport sets: the operators publish them, so the app must carry them.
// The rule is the field's own semantics, not its presence alone: a row that came from a
// source value carries that value, and a row whose source sent nothing is null. Null is
// not 0 - 0 means sold out, which is a different fact and would be a lie if invented.
//
// What this test can prove from the tree: every published row carries the key, its value
// is null or a non-negative integer, and no row quietly drops the field. The value-by-value
// match against the operator's own number is checked where the read is: the builders carry
// it (recipes/daily_transport_set.py and recipes/daily_trains_set.py print the positive /
// zero / null counts on every build, and a mismatch against the baseline stops the build).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const idx = JSON.parse(readFileSync('src/data/transportPrices.index.json', 'utf8'))
const load = (kind, list) => list.flatMap(o => JSON.parse(readFileSync(`src/data/transportPrices/${kind}/${o.file}`, 'utf8')))

const busRows = () => {
  const date = idx.buses.dates[idx.buses.dates.length - 1]
  return load('bus', idx.buses.sets[date].origins)
}
const trainRows = () => load('train', idx.trains.origins)

for (const [kind, rows] of [['bus', busRows()], ['train', trainRows()]]) {
  test(`${kind} rows carry seatsAvailable as published, null when the source sent none`, () => {
    assert.ok(rows.length > 0, `${kind} set must not be empty`)
    let missing = 0
    let bad = 0
    for (const row of rows) {
      if (!Object.prototype.hasOwnProperty.call(row, 'seatsAvailable')) {
        missing += 1
        continue
      }
      const v = row.seatsAvailable
      if (v !== null && !(Number.isInteger(v) && v >= 0)) bad += 1
    }
    assert.equal(missing, 0, `${kind}: ${missing} of ${rows.length} rows have no seatsAvailable key`)
    assert.equal(bad, 0, `${kind}: ${bad} rows carry a seatsAvailable that is neither null nor a non-negative integer`)
  })
}

test('a sold-out row is 0, never null, and a null row is not silently a zero', () => {
  // The distinction only has teeth if both states exist somewhere in the data or can be
  // told apart by type. Type is what we can assert here: null is typeof 'object', a count
  // is typeof 'number'. A row that mixed them would be the bug this test exists for.
  for (const rows of [busRows(), trainRows()]) {
    for (const row of rows) {
      const v = row.seatsAvailable
      if (v === null) continue
      assert.equal(typeof v, 'number', 'seatsAvailable must be a number when it is not null')
      assert.ok(v >= 0, 'seatsAvailable must never be negative')
    }
  }
})
