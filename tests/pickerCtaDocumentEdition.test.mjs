import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES, CTA_ROUTE_DOCUMENT_EDITION } from '../src/data/transit.js'

const doc = CTA_ROUTE_DOCUMENT_EDITION

test('the route document travels with the data, edition and all', () => {
  assert.equal(doc.url, 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf')
  assert.equal(doc.bytes, 308661)
  assert.match(doc.md5, /^[0-9a-f]{32}$/)
  assert.equal(doc.lastModified, '2026-05-24')
  assert.equal(doc.readAt, '2026-12-06')
  assert.equal(doc.pages, 18)
})

test('every row citing the route document cites a page the document has', () => {
  const rows = PUBLIC_BUSES.filter(row => row.source === doc.url)
  assert.equal(rows.length > 60, true)
  for (const row of rows) {
    assert.equal(Number.isInteger(row.sourcePage), true, `${row.id} has no page`)
    assert.ok(row.sourcePage >= 1 && row.sourcePage <= doc.pages, `${row.id} cites page ${row.sourcePage}`)
  }
})

test('a row citing the route document does not claim a fare from it', () => {
  // The document prints line numbers and routes, no fares. A fare on these rows must come from a
  // document of its own, named on the row.
  for (const row of PUBLIC_BUSES.filter(r => r.source === doc.url)) {
    if (row.fare === undefined) continue
    assert.ok(row.fareSource || row.fareVerifiedAt, `${row.id} carries a fare with no fare document`)
  }
})
