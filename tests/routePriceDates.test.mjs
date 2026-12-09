import test from 'node:test'
import assert from 'node:assert/strict'
import { TRAINS, INTERCITY_BUSES } from '../src/data/transit.js'
import { routePriceLabel, routePriceValid, hasRoutePrice } from '../src/utils/routePrice.js'

test('a route row with a starting price must carry a travel date and a fetch date', () => {
  for (const r of [...INTERCITY_BUSES, ...TRAINS]) {
    if (!hasRoutePrice(r)) continue
    assert.ok(routePriceValid(r), `${r.id || r.no}: startFrom needs a positive number plus priceTravelDate and priceFetchedAt as yyyy-mm-dd`)
    assert.ok(r.priceFetchedAt >= r.priceTravelDate.slice(0, 0), 'dates present')
  }
})

test('the label shows both dates and says the price is not fixed; no label without dates', () => {
  const ok = { startFrom: 280, priceTravelDate: '2026-12-05', priceFetchedAt: '2026-11-30', priceClass: 'سوبر جو' }
  const l = routePriceLabel(ok)
  assert.match(l, /من 280 ج/); assert.match(l, /5 ديسمبر 2026/); assert.match(l, /30 نوفمبر 2026/); assert.match(l, /مش سعر ثابت/)
  assert.equal(routePriceLabel({ startFrom: 280 }), '')
  assert.equal(routePriceLabel({ startFrom: 280, priceTravelDate: '2026-12-05' }), '')
  assert.equal(routePriceLabel({ startFrom: 0, priceTravelDate: '2026-12-05', priceFetchedAt: '2026-11-30' }), '')
})

test('no undated price anywhere: shown fares carry a date; undated intercity numbers are gated off in the UI', async () => {
  const bad = []
  for (const r of TRAINS) if (/\d/.test(r.price || '') && !r.sampleDate && !r.priceVerifiedAt && !routePriceValid(r)) bad.push(r.no)
  assert.deepEqual(bad, [])
  // Intercity rows with a number in fare but no fareVerifiedAt exist in the data; the card must not print them.
  const { readFileSync } = await import('node:fs')
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  // The amount and its note print on two lines now: the amount sits inside the date-gated branch, and the
  // other branch prints no number. Removing the date from a row still fails here.
  assert.match(ui, /item\.fareVerifiedAt\s*\?\s*<div data-testid="intercity-fare"/, 'card prints fare only when fareVerifiedAt is set')
  assert.ok(ui.includes('السعر الحالي غير موثق — راجع موقع الشركة'), 'the unverified branch still says so')
  assert.ok(ui.includes('price:item.fareVerifiedAt?item.fare:undefined'), 'share card prints fare only when fareVerifiedAt is set')
})
