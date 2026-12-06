import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGlobalSearchIndex } from '../src/utils/globalSearch.js'
import { PUBLIC_BUSES } from '../src/data/transit.js'

// A bus row used to render «M5: undefined» for every route that carries no from/to - 19 of the 638
// public-bus rows do. The row must fall back to the route string the record actually holds.
test('a bus row with no from/to shows its route and never the word undefined', () => {
  const records = buildGlobalSearchIndex({})
  const bare = PUBLIC_BUSES.filter(x => x.route && !String(x.from || '').trim() && !String(x.to || '').trim())
  assert.ok(bare.length > 0, 'the data still carries rows without from/to')
  assert.deepEqual(records.filter(r => /undefined/.test(r.title)).map(r => r.title), [])
  const target = records.find(r => r.id === 'bus:' + (bare[0].id || bare[0].no))
  assert.ok(target, 'the row is in the index')
  assert.ok(target.title.includes(String(bare[0].route).trim()), 'the route string is on the row: ' + target.title)
})
