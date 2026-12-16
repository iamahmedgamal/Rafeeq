import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { CATALOG_TYPES } from '../src/utils/catalogImport.js'
import { catalogBusValue } from '../server/_catalogBusSafety.js'

// The import whitelist refuses a row that carries any key it does not name, so a key missing from this list is a row
// the dashboard cannot import at all - silently, as an «غير صالح» line in a report nobody counts. Every key a real
// row carries has to be named here, and a new key fails this test the day it is added instead.
const allowed = new Set(['id', 'source', 'verifiedAt', ...CATALOG_TYPES.transit.fields])

test('every key a bundled transit row carries is named in the import whitelist', () => {
  const outside = new Map()
  for (const row of PUBLIC_BUSES) {
    for (const key of Object.keys(row)) if (!allowed.has(key)) outside.set(key, (outside.get(key) || 0) + 1)
  }
  assert.deepEqual([...outside.entries()], [], `keys the whitelist would refuse: ${JSON.stringify([...outside.entries()])}`)
})

test('the five keys a row cannot be published without are in the list by name', () => {
  for (const key of ['hidden', 'sourceDateUnrecorded', 'sourceTier', 'sources', 'note']) {
    assert.ok(CATALOG_TYPES.transit.fields.includes(key), `${key} is missing from the transit whitelist`)
  }
})

test('the bus value builder keeps a hidden row hidden and keeps the flag', () => {
  const row = PUBLIC_BUSES.find((r) => r.hidden === true)
  assert.ok(row, 'no hidden row in the bundle')
  const value = catalogBusValue(row, {})
  assert.equal(value.hidden, true, 'a hidden row came out of the builder visible')
  assert.equal(value.hiddenReason, row.hiddenReason)
  const flagged = PUBLIC_BUSES.find((r) => r.sourceDateUnrecorded === true)
  assert.equal(catalogBusValue(flagged, {}).sourceDateUnrecorded, true, 'the flag did not survive the builder')
})
