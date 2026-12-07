import test from 'node:test'
import assert from 'node:assert/strict'
import { RETIRED_SERVICE_IDS } from '../src/data/servicesRetiredIds.js'
import { REMOVED_SERVICES } from '../src/data/servicesRemoved.js'

// The app imports only the ids; the record keeps its prose for the middleware map and its test.
// These two files state the same fact twice, so this holds them to each other in both directions.
test('the retired id list is exactly the ids of the removal record, in order, with no duplicates', () => {
  assert.deepEqual(RETIRED_SERVICE_IDS, REMOVED_SERVICES.map(row => row.id))
  assert.equal(new Set(RETIRED_SERVICE_IDS).size, RETIRED_SERVICE_IDS.length)
  for (const id of RETIRED_SERVICE_IDS) assert.equal(typeof id, 'string')
})
