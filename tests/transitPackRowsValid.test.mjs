import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_BUSES} from '../src/data/transit.js'
import {sanitizeRows, rowProblem} from '../src/utils/packValidation.js'

const blank = (v) => v === undefined || v === null || !String(v).trim()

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

test('a row that claims a document and has no date has to say why it has none', () => {
  const base = {id: 'x', type: 'bus', no: '1', route: 'a - b'}
  const cited = {...base, source: 'https://www.cairo.gov.eg/x.pdf', sourcePage: 3}
  assert.notEqual(rowProblem('transitData', {...cited, sourceDocumentDate: '2026-03-12'}), 'rule')
  // cites a document, no date, nothing said: refused
  assert.equal(rowProblem('transitData', {...cited}), 'rule')
  assert.equal(rowProblem('transitData', {...base, sourceTier: 'official'}), 'rule')
  // each of the three honest answers passes on its own
  assert.notEqual(rowProblem('transitData', {...cited, sourceDateUnrecorded: true}), 'rule')
  assert.notEqual(rowProblem('transitData', {...cited, sourceTier: 'community'}), 'rule')
  assert.notEqual(rowProblem('transitData', {...cited, hidden: true}), 'rule')
  // a hub, a station or a train claims no document and is not asked for a date
  assert.notEqual(rowProblem('transitData', {id: 'h', type: 'hub', hub: 'موقف'}), 'rule')
  assert.notEqual(rowProblem('transitData', {id: 't', type: 'train', no: '986'}), 'rule')
})

test('a row that passes only because it is hidden has no source at all and is not in the list', () => {
  const hiddenOnly = PUBLIC_BUSES.filter((r) => blank(r.sourceDocumentDate) && r.sourceDateUnrecorded !== true && r.sourceTier !== 'community')
  for (const r of hiddenOnly) {
    assert.equal(r.hidden, true, `${r.id} has no date, no flag and no community tier, yet it is shown`)
    assert.ok(!String(r.source || '').trim(), `${r.id} carries a source and was not counted as unsourced`)
  }
  console.log(`hiddenOnly=${hiddenOnly.length}`)
})

test('a community row keeps the source that does exist and says it is community', () => {
  const community = PUBLIC_BUSES.filter((r) => r.sourceTier === 'community')
  assert.ok(community.length > 0)
  for (const r of community) assert.ok(String(r.source || '').trim(), `${r.id} is community with no source`)
  console.log(`community=${community.length}`)
})

test('every operator name in the data is accepted, and a name that is not in the list is refused', () => {
  const types = [...new Set(PUBLIC_BUSES.map((r) => r.type).filter(Boolean))]
  for (const type of types) assert.notEqual(rowProblem('transitData', {id: 'y', type, no: '1', sourceDocumentDate: '2026-03-12'}), 'rule', type)
  assert.equal(rowProblem('transitData', {id: 'z', type: 'شركة مشغّل جديدة', no: '1', sourceDocumentDate: '2026-03-12'}), 'rule')
  console.log(`types=${types.length}`)
})
