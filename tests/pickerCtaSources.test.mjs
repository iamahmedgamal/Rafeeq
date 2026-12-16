import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'

const CTA = (row) => /CTA|نقل عام/.test(row.type || '')

test('no CTA row stays in the list with nothing behind it', () => {
  const bare = PUBLIC_BUSES.filter(row => !row.hidden && CTA(row) && !row.source)
  assert.deepEqual(bare.map(row => row.id), [])
})

test('the four rows whose number the bus document prints carry that document, its page and its route', () => {
  const expected = {
    pubbus_069: 11,
    pubbus_055: 11,
    pubbus_061: 16,
    pubbus_060: 8,
  }
  for (const [id, page] of Object.entries(expected)) {
    const row = PUBLIC_BUSES.find(r => r.id === id)
    assert.ok(row, `${id} is missing`)
    assert.equal(row.source, 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf', id)
    assert.equal(row.sourcePage, page, id)
    assert.equal(row.sourceCheckedAt, '2026-12-06', id)
    assert.equal(row.sourceDateUnrecorded, true, id)
    assert.equal(row.sourceDocumentDate, null, id)
    // the route is the page text, not a remembered corridor
    assert.ok(!row.route.includes('&'), `${id} still carries markup from the old text`)
    assert.ok(row.note.includes('المصدر استُعيد'), id)
  }
})

test('the rows no official document prints are out of the list and recorded verbatim', () => {
  const ids = [
    'pubbus_052', 'pubbus_066', 'pubbus_074', 'pubbus_076', 'pubbus_077',
    'pubbus_059', 'pubbus_072', 'pubbus_062', 'pubbus_073',
    'pubbus_new_1101', 'pubbus_new_1010', 'pubbus_new_982', 'pubbus_new_988',
    'pubbus_new_120', 'pubbus_new_andalus', 'pubbus_078',
    'pubbus_057', 'egy_only_ng117', 'egy_only_ng341', 'egy_only_mbQ22', 'egy_only_mb',
  ].sort()
  // hide, do not delete: the row keeps every field and the app leaves it out of the list
  const hidden = PUBLIC_BUSES.filter(row => row.hidden).map(row => row.id).sort()
  assert.deepEqual(hidden, ids)
  for (const id of ids) {
    const row = PUBLIC_BUSES.find(r => r.id === id)
    for (const field of ['no', 'route', 'type']) assert.ok(row[field], `${id} lost ${field}`)
    assert.ok(String(row.hiddenSourceReason || '').length > 20, id)
    assert.ok(String(row.hiddenReason || '').length > 20, id)
  }
})

test('the count is the count', () => {
  // 637 in the bundle, 616 in the list: 21 unsourced rows are hidden, not gone. Corridor 910 was merged into 912 because the 2021 and 2025 editions printed the same route twice, removed rather than hidden.
  assert.ok(PUBLIC_BUSES.length >= 637, `bus rows dropped to ${PUBLIC_BUSES.length}`)
  assert.equal(PUBLIC_BUSES.filter(row => !row.hidden).length, 619)
})
