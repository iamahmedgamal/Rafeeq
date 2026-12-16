import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_BUSES} from '../src/data/transit.js'
import {sanitizeRows, rowProblem} from '../src/utils/packValidation.js'

// The gate before any transit row is written to Firestore or published as a pack: every bundled row has to survive the
// validator the app runs on the rows it reads. If this fails, a published pack would be filtered on the device and the
// user would lose the line silently - so it fails here instead.
test('every bundled transit row passes the validator the app runs on a pack', () => {
  const {docs, dropped, droppedRows} = sanitizeRows('transitData', PUBLIC_BUSES)
  const reasons = {}
  for (const row of droppedRows) reasons[row.reason] = (reasons[row.reason] || 0) + 1
  assert.equal(PUBLIC_BUSES.length, 640)
  assert.equal(dropped, 0, `dropped ${dropped} of ${PUBLIC_BUSES.length}: ${JSON.stringify(reasons)}; first ${JSON.stringify(droppedRows.slice(0, 3))}`)
  assert.equal(docs.length, PUBLIC_BUSES.length)
})

test('a row with no document date needs the row to say the date was not recorded', () => {
  const base = {id: 'x', type: 'bus', no: '1', route: 'a - b'}
  assert.notEqual(rowProblem('transitData', {...base, sourceDocumentDate: '2026-03-12'}), 'rule')
  assert.equal(rowProblem('transitData', {...base}), 'rule')
  assert.notEqual(rowProblem('transitData', {...base, sourceDateUnrecorded: true}), 'rule')
})
