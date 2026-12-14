import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES, CTA_FARE_SECTION_NOTE } from '../src/data/transit.js'
import { fareDisplay } from '../src/utils/fareDisplay.js'

// A placeholder is not a price. A row whose fare is not printed by any document keeps no amount at
// all, says so, and the sentence that used to sit in its fare field travels as a note so nothing is
// lost. «السعر غير مؤكد» in the fare field was a number-shaped hole that read like a value.
const NOT_AN_AMOUNT = /غير مؤكد|غير معلن|غير متاح|حسب التعريفة/

test('no row carries a fare field that is not an amount', () => {
  for (const row of PUBLIC_BUSES) {
    const fare = String(row.fare ?? '').trim()
    if (!fare) continue
    assert.equal(NOT_AN_AMOUNT.test(fare), false, `${row.id} still holds «${fare}» in its fare field`)
    assert.match(fare, /\d/, `${row.id} prints a fare with no number`)
  }
})

test('a row with no published fare says so and prints no price', () => {
  const unpublished = PUBLIC_BUSES.filter(row => row.fareUnpublished === true && !row.hidden)
  // Corridor 910 was merged into 912 because the 2021 and 2025 editions printed the same route twice, removed rather than hidden.
  assert.equal(unpublished.length, 206)
  // plus the hidden rows, which are out of the list and carry no amount either
  assert.equal(PUBLIC_BUSES.filter(row => row.fareUnpublished === true && row.hidden).length, 16)
  for (const row of unpublished) {
    assert.equal(row.fare, undefined, `${row.id} keeps a fare while marked unpublished`)
    const shown = fareDisplay(row)
    assert.equal(shown.state, 'unpublished', row.id)
    assert.equal(shown.text, 'السعر غير منشور', row.id)
    assert.equal(shown.amount, '', row.id)
    assert.equal(shown.fare, '', row.id)
    // nothing numeric leaks out of the note into the printed price
    assert.equal(/\d/.test(shown.text), false, row.id)
  }
})

test('the missing fare is explained once for the section, not once per row', () => {
  assert.ok(typeof CTA_FARE_SECTION_NOTE === 'string' && CTA_FARE_SECTION_NOTE.length > 40)
  assert.match(CTA_FARE_SECTION_NOTE, /لا تطبع أجرة/)
  // Only the rows whose note says something the section line cannot say keep a per-row sentence.
  const noted = PUBLIC_BUSES.filter(row => row.fareUnpublished === true && row.fareNote && !row.hidden)
  assert.deepEqual(noted.map(row => row.id).sort(), ['pubbus_057', 'pubbus_058', 'pubbus_060'])
  for (const row of noted) assert.equal(/السعر غير مؤكد/.test(row.fareNote), false, row.id)
})

test('a row whose page prints no fare is absent too, and prints the same honest sentence', () => {
  const ROUTES_DOCUMENT = 'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf'
  const bare = PUBLIC_BUSES.filter(row => row.fare === undefined && row.fareUnpublished !== true)
  // Two kinds of row print no fare: the Giza neighbourhood rows, whose pages print routes and no fare at all,
  // and the transport companies, whose March 2026 tariff expired on 9-10 December 2026 and was taken out
  // rather than printed stale. Both keep the document they came from and print no price.
  for (const row of bare) {
    const giza = String(row.type || '').includes('خطوط محافظة الجيزة (')
    const expired = row.type === 'شركات النقل الجماعي' && row.source === ROUTES_DOCUMENT
    assert.ok(giza || expired, `${row.no}: a row with no fare is a Giza neighbourhood row or a transport company whose tariff expired`)
    const shown = fareDisplay(row)
    assert.equal(shown.state, 'unpublished', row.id)
    assert.equal(shown.text, 'السعر غير منشور', row.id)
    assert.equal(shown.amount, '', row.id)
  }
  assert.ok(bare.some(row => String(row.type || '').includes('خطوط محافظة الجيزة (')), 'the Giza neighbourhood rows are still here')
  assert.ok(bare.some(row => row.type === 'شركات النقل الجماعي'), 'and so are the transport companies')
})
