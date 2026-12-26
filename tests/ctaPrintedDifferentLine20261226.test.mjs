import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { printedRouteForBusRow, CTA_PRINTED_DIFFERENT_LINE } from '../src/utils/cairoPrinted.js'

// 26 Dec 2026 (main): «صفين ١٠١٨ و١١٢٢ مش يتربطوا بالوثيقة رغم إن الرقم بيتطابق — لأن المسار مختلف تمامًا. الرقم مش
// دليل.» A number that matches is not a join: the document's page under a route it does not print tells a reader the
// authority published something it never published.

const byNo = (pattern) => PUBLIC_BUSES.filter(row => pattern.test(String(row.no || '')))

test('a row whose number matches but whose line is another line carries no document block', () => {
  for (const row of byNo(/1018|1122/)) {
    if (!CTA_PRINTED_DIFFERENT_LINE[row.id]) continue
    assert.equal(printedRouteForBusRow(row), null, row.no + ' is still linked to a document line it is not')
  }
})

test('the row the document really prints keeps its page and its edition', () => {
  const row = PUBLIC_BUSES.find(r => r.id === 'pubbus_061')
  assert.ok(row, 'the matching 1122 row is gone')
  const printed = printedRouteForBusRow(row)
  assert.ok(printed, 'the matching row lost its document block')
  assert.equal(printed.edition, '2021', 'the edition is missing, so a 2021 route reads as today')
  assert.equal(printed.page, 16)
  assert.equal(printed.documentUrl, 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf')
})

test('every exclusion names a row that exists, and says why', () => {
  for (const [id, why] of Object.entries(CTA_PRINTED_DIFFERENT_LINE)) {
    const row = PUBLIC_BUSES.find(r => r.id === id)
    assert.ok(row, id + ': the exclusion names a row that is not in the catalogue')
    assert.ok(String(why || '').length > 20, id + ': the exclusion carries no reason')
  }
})

test('an unrelated row still joins, so the rule cannot swallow the table', () => {
  const linked = PUBLIC_BUSES.filter(row => printedRouteForBusRow(row))
  assert.ok(linked.length > 200, 'the rule took most of the document links with it: ' + linked.length)
})
