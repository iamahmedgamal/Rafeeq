import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { gizaBusRows } from '../src/utils/gizaLines.js'
import { busBadge, badgeIsPublishedNumber } from '../src/utils/busBadge.js'

const allBuses = [...PUBLIC_BUSES, ...gizaBusRows()].filter((b) => !b.hidden)
const documentRows = allBuses.filter((b) => String(b.id || '').startsWith('gizadoc_'))

test('a document row index never reaches the badge', () => {
  assert.equal(documentRows.length, 303)
  for (const row of documentRows) {
    assert.equal(badgeIsPublishedNumber(row), false, row.id)
    assert.doesNotMatch(String(busBadge(row)), /\d/, `${row.id} prints a digit as its badge`)
    assert.equal(busBadge(row), row.type)
  }
})

test('a published line number keeps its badge', () => {
  const lineRows = allBuses.filter((b) => !String(b.id || '').startsWith('gizadoc_'))
  for (const row of lineRows) {
    assert.equal(badgeIsPublishedNumber(row), true, row.id)
    assert.equal(busBadge(row), String(row.no))
  }
})

test('a document row that does carry a published number keeps it', () => {
  const row = { id: 'gizadoc_x/y/1', no: '482', type: 'نقل جماعي', publishedNumber: true }
  assert.equal(badgeIsPublishedNumber(row), true)
  assert.equal(busBadge(row), '482')
})

test('the two unsourced rows are flagged and no other row is', () => {
  const flagged = allBuses.filter((b) => b.sourceStatus === 'unsourced')
  assert.deepEqual(flagged.map((r) => r.id).sort(), ['giza_omrania_342', 'giza_omrania_820'])
  for (const row of flagged) {
    assert.equal(row.currentOperationConfirmed, false)
    assert.equal(String(row.source || '').includes('giza.gov.eg'), true, 'the row still cites a page that does not print it')
  }
})
