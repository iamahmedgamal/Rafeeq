import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { CTA_PRINTED_ROUTES } from '../src/data/ctaPrintedRoutes.js'
import { isCtaBusRow, printedRouteForBusRow } from '../src/utils/cairoPrinted.js'

const readById = new Map(CTA_PRINTED_ROUTES.map((row) => [row.id, row]))

test('only a CTA row joins to the CTA document, whatever its number says', () => {
  assert.equal(isCtaBusRow({ type: 'هيئة النقل العام (CTA)', no: '111' }), true)
  assert.equal(isCtaBusRow({ type: 'نقل عام (CTA)', no: '111' }), true)
  assert.equal(isCtaBusRow({ type: 'شركات النقل الجماعي', no: '111' }), false)
  assert.equal(isCtaBusRow({ type: 'ميني باص', no: '72' }), false)
  // A row whose source is the CTA document is a CTA row even if its type label says something else.
  assert.equal(isCtaBusRow({ type: 'نقل جماعي', no: '1', source: 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf' }), true)
  assert.equal(isCtaBusRow(null), false)
})

test('a company row numbered like a CTA line does not borrow its printed path', () => {
  // 72 exists in the catalog as a company line and in the read as a CTA line. They are different lines.
  const company = PUBLIC_BUSES.find((row) => /شركات النقل الجماعي/.test(row.type) && /72$/.test(String(row.no)))
  assert.ok(company, 'the catalog should carry a company line numbered 72')
  assert.equal(printedRouteForBusRow(company), null)
  const cta = { type: 'هيئة النقل العام (CTA)', no: '72', route: 'أي مسار' }
  const printed = printedRouteForBusRow(cta)
  assert.ok(printed, 'a CTA row numbered 72 should join')
  assert.equal(readById.get(printed.id).page, 2)
})

test('the join returns the printed path and its page, and never an invented one', () => {
  const printed = printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: '111', route: 'مسار مختلف تمامًا' })
  assert.ok(printed)
  assert.equal(printed.path, readById.get(printed.id).path)
  assert.ok(printed.page >= 1 && printed.page <= 18)
  assert.equal(printed.pathDiffersFromCatalog, true)
  assert.equal(printed.printedNumberDiffers, false)
  // A number the document does not print gets nothing, not a near match.
  assert.equal(printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: '99999' }), null)
  assert.equal(printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: 'غير مرقم' }), null)
})

test('a printed number form is preferred over a row that merely shares the digits', () => {
  // The document prints /1032 and 1032 as two different rows. The slash is part of the number.
  const slash = printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: '/1032' })
  const plain = printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: '1032' })
  assert.ok(slash && plain)
  assert.equal(slash.printedNumber, '/1032')
  assert.equal(plain.printedNumber, '1032')
  assert.notEqual(slash.id, plain.id)
  assert.equal(slash.printedNumberDiffers, false)
})

test('the same path in two spellings is reported as the same, not as a difference', () => {
  const printed = printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: '111' })
  const same = printedRouteForBusRow({ type: 'هيئة النقل العام (CTA)', no: '111', route: printed.path.replace(/–/g, '-') })
  assert.equal(same.pathDiffersFromCatalog, false)
})

test('how much of the catalog the document reaches, so a change in either file shows up here', () => {
  const ctaRows = PUBLIC_BUSES.filter((row) => isCtaBusRow(row))
  const joined = ctaRows.filter((row) => printedRouteForBusRow(row))
  const numbers = new Set(joined.map((row) => String(row.no).replace(/[^\d]/g, '')))
  // 202 became 201 on 2026-12-07: cta_910 was merged into cta_912, so line 910 is no longer a row of
  // its own and no longer joins. The printed document still prints 910; the catalogue now answers it
  // with the row that carries both editions.
  // 201 became 200 on 26 Dec 2026 (main): «صفين ١٠١٨ و١١٢٢ مش يتربطوا بالوثيقة رغم إن الرقم بيتطابق — لأن المسار
  // مختلف تمامًا. الرقم مش دليل.» 1122 still joins through the row the document really prints; 1018 does not join at
  // all, so one distinct number leaves the table.
  assert.equal(numbers.size, 200, `joined ${numbers.size} distinct CTA numbers, expected 200`)
  // Corridor 910 was merged into 912 because the 2021 and 2025 editions printed the same route twice, removed rather than hidden.
  assert.ok(joined.length >= 201)
})
