// A fare is an amount; the unit is the screen's job. A row that carries a bare number has to print «ج.م» exactly
// like the printed rows beside it, and the editor has to store the amount alone, so «30» and «30 ج.م» are one
// value in the document and one thing on the screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fareDisplay, fareAmountOnly } from '../src/utils/fareDisplay.js'
import { changedBusFareRows, busFareDrafts } from '../src/admin/busFareDrafts.js'
import { cairoTariffBusRows } from '../src/utils/cairoTariffBuses.js'
import { CAIRO_BUS_TARIFF_LINES } from '../src/data/cairoBusTariffLines.js'

const row = fare => ({ fare, source: 'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf', sourceDocumentDate: '2026-03-12', readAt: '2026-12-06' })

test('a bare amount prints with its currency, the same as an amount that names it', () => {
  const bare = fareDisplay(row('30'))
  const named = fareDisplay(row('30 ج.م'))
  assert.equal(bare.amount, '30 ج.م')
  assert.equal(bare.amount, named.amount, '«30» and «30 ج.م» must look the same on the screen')
  assert.equal(bare.state, named.state)
  assert.equal(bare.date, named.date)
})

test('a range with no unit gets one, and a fare that already reads as a sentence is left alone', () => {
  assert.equal(fareDisplay(row('25 - 13')).amount, '25 - 13 ج.م')
  const sentence = 'من 601 ج إلى 1,047 ج حسب الرحلة'
  assert.equal(fareDisplay(row(sentence)).amount, sentence, 'a fare that names its own units is not rewritten')
})

test('the editor stores the amount only', () => {
  assert.equal(fareAmountOnly('30'), '30')
  assert.equal(fareAmountOnly('30 ج.م'), '30')
  assert.equal(fareAmountOnly(' 30  ج.م '), '30')
  assert.equal(fareAmountOnly('30 جنيه'), '30')
  const draft = { ...busFareDrafts(null)[0], fare: '30 ج.م', source: 'https://x.example/f.pdf', checkedAt: '2026-12-08' }
  const { rows, invalid } = changedBusFareRows([draft], '2026-12-09')
  assert.equal(invalid.length, 0)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].fare, '30', 'the document keeps a number, not a number with a unit')
})

test('a published fare reaches the screen with its currency', () => {
  const key = CAIRO_BUS_TARIFF_LINES[0].id
  const rows = cairoTariffBusRows({ table: 'cairoBusTariff', rows: [{ key, fare: '30', source: 'https://www.cairo.gov.eg/media/fares-2027.pdf', checkedAt: '2026-12-08' }] })
  assert.equal(fareDisplay(rows[0]).amount, '30 ج.م', 'a published number must not print bare beside printed rows')
  const bundled = cairoTariffBusRows(null)[0]
  assert.match(fareDisplay(bundled).amount, /ج\.م$/)
})
