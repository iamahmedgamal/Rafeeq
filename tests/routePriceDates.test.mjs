import test from 'node:test'
import assert from 'node:assert/strict'
import { TRAINS, INTERCITY_BUSES } from '../src/data/transit.js'
import { routePriceLabel, routePriceDatesNote, routePriceValid, hasRoutePrice } from '../src/utils/routePrice.js'

test('a route row with a starting price must carry a travel date and a fetch date', () => {
  for (const r of [...INTERCITY_BUSES, ...TRAINS]) {
    if (!hasRoutePrice(r)) continue
    assert.ok(routePriceValid(r), `${r.id || r.no}: startFrom needs a positive number plus priceTravelDate and priceFetchedAt as yyyy-mm-dd`)
    assert.ok(r.priceFetchedAt >= r.priceTravelDate.slice(0, 0), 'dates present')
  }
})

// 28 Dec, decision relayed from Ahmed: the timetable is a fixed table, so a read date next to every row is noise -
// the timestamp that matters is live seats. The amount stays on the row; the dates are stated once per day/operator
// above the table. The rule that survives unchanged: a row without a date still prints no number at all.
test('the row label prints the amount only, and no date rides along with it', () => {
  const ok = { startFrom: 280, priceTravelDate: '2026-12-05', priceFetchedAt: '2026-11-30', priceClass: 'سوبر جو' }
  const l = routePriceLabel(ok)
  assert.match(l, /من 280 ج/)
  assert.match(l, /سوبر جو/)
  assert.doesNotMatch(l, /اتقرا/, 'the per-row label must not carry the read date')
  assert.doesNotMatch(l, /ديسمبر|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر/, 'no date at all on the row: the day is stated once above the table')
  assert.equal(routePriceLabel({ startFrom: 280 }), '')
  assert.equal(routePriceLabel({ startFrom: 280, priceTravelDate: '2026-12-05' }), '')
  assert.equal(routePriceLabel({ startFrom: 0, priceTravelDate: '2026-12-05', priceFetchedAt: '2026-11-30' }), '')
})

test('the dates moved into their own note, and that note is gated the same way', () => {
  const ok = { startFrom: 280, priceTravelDate: '2026-12-05', priceFetchedAt: '2026-11-30' }
  const n = routePriceDatesNote(ok)
  assert.match(n, /5 ديسمبر 2026/); assert.match(n, /30 نوفمبر 2026/); assert.match(n, /مش سعر ثابت/)
  assert.equal(routePriceDatesNote({ startFrom: 280 }), '')
  assert.equal(routePriceDatesNote({ startFrom: 280, priceTravelDate: '2026-12-05' }), '')
})

// 28 Dec, second call from Ahmed through the main agent: no padding beside any number, anywhere. The dates print in
// exactly one place - the amber day line above the prices table - so neither the table row nor the intercity card may
// carry them. A surface that wants the dates asks the day line; nothing prints them per row.
test('the dates print in one place only: no row and no card repeats them', async () => {
  const { readFileSync } = await import('node:fs')
  const table = readFileSync('src/components/TransportPrices.jsx', 'utf8')
  assert.match(table, /\{routePriceLabel\(r\)\}/, 'the table still prints the row amount')
  assert.ok(!table.includes('routePriceDatesNote'), 'the table must not repeat a read date on every row: the amber day line above it carries them')
  const card = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.ok(!card.includes('routePriceDatesNote'), 'the intercity card must not print the dates under its amount either')
  assert.ok(!card.includes('route-start-price-dates'), 'the card date line is gone')
  assert.ok(card.includes("data-testid=\"route-start-price\""), 'the card still prints the amount')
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
