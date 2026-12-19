// The two live tables (19 Dec 2026): the prayer figures the device computes with, and the transport prices the
// screen prints. What is checked here is the contract the panel publishes under: only a row the build ships, only
// a shape the arithmetic can use, only with a source and a date that is not in the future.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CONTENT_KINDS, mergeTransportPriceRows, prayerMethodOverrideMap, validateOverrideItem
} from '../src/utils/appContent.js'
import { PRAYER_METHOD_PARAMS } from '../src/data/prayerMethodParams.js'

const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const SOURCE = 'https://www.dar-alifta.org/ar/fatwa/1890'

const prayerItem = (patch, extra = {}) => ({ kind: 'prayerMethod', itemId: '5', patch, sourceUrl: SOURCE, sourceDate: TODAY, ...extra })
const priceItem = (patch, extra = {}) => ({ kind: 'transportPriceRow', itemId: 'superjet-209-6-5stars-2026-12-19', patch, sourceUrl: 'https://superjet-eg.com/api/booking/search-trips', sourceDate: TODAY, ...extra })

test('both tables are content kinds the publication accepts', () => {
  assert.ok(CONTENT_KINDS.prayerMethod, 'prayerMethod is a kind')
  assert.ok(CONTENT_KINDS.transportPriceRow, 'transportPriceRow is a kind')
  assert.deepEqual(CONTENT_KINDS.prayerMethod.key, ['itemId'])
  assert.deepEqual(CONTENT_KINDS.transportPriceRow.key, ['itemId'])
})

test('a prayer row is accepted when it carries the angle the arithmetic needs', () => {
  const out = validateOverrideItem(prayerItem({ fajrAngle: 19.6, ishaAngle: 17.6 }))
  assert.ok(out, 'a valid row is accepted')
  assert.equal(out.kind, 'prayerMethod')
  assert.equal(out.itemId, '5')
  assert.equal(out.patch.fajrAngle, 19.6)
  assert.equal(out.sourceUrl, SOURCE)
  assert.equal(out.sourceDate, TODAY)
})

test('the angle is rounded to the tenth the provider publishes, never to a longer number', () => {
  assert.equal(validateOverrideItem(prayerItem({ fajrAngle: 19.64, ishaAngle: 17.6 })).patch.fajrAngle, 19.6)
})

test('a prayer row without a shipped method id is refused', () => {
  assert.equal(validateOverrideItem({ ...prayerItem({ fajrAngle: 19, ishaAngle: 17 }), itemId: '1234' }), null, 'no such method')
  assert.equal(validateOverrideItem({ ...prayerItem({ fajrAngle: 19, ishaAngle: 17 }), itemId: '15' }), null, 'a method the build leaves to the provider')
  assert.equal(validateOverrideItem({ ...prayerItem({ fajrAngle: 19, ishaAngle: 17 }), itemId: '5; drop' }), null, 'not a safe id')
})

test('a prayer row has to keep a computable shape', () => {
  assert.equal(validateOverrideItem(prayerItem({ ishaAngle: 17.5 })), null, 'no Fajr angle')
  assert.equal(validateOverrideItem(prayerItem({ fajrAngle: 19.5 })), null, 'an Isha that is neither an angle nor minutes')
  assert.equal(validateOverrideItem(prayerItem({ fajrAngle: 31, ishaAngle: 17.5 })), null, 'an angle above 30 degrees')
  assert.equal(validateOverrideItem(prayerItem({ fajrAngle: -1, ishaAngle: 17.5 })), null, 'a negative angle')
  assert.equal(validateOverrideItem(prayerItem({ fajrAngle: 19.5, ishaMinutes: 90.5 })), null, 'half a minute is not a count')
  assert.equal(validateOverrideItem(prayerItem({ fajrAngle: 19.5, offsetDhuhr: 31 })), null, 'a correction past half an hour')
  assert.ok(validateOverrideItem(prayerItem({ fajrAngle: 19.5, ishaMinutes: 90 })), 'minutes alone are a valid Isha')
  assert.ok(validateOverrideItem(prayerItem({ fajrAngle: 19.5, ishaAngle: 17.5, offsetDhuhr: -3 })), 'a negative correction inside the limit is valid')
})

test('a prayer row carries its own source and a date that is not in the future', () => {
  assert.equal(validateOverrideItem({ ...prayerItem({ fajrAngle: 19.5, ishaAngle: 17.5 }), sourceUrl: 'http://www.dar-alifta.org/' }), null, 'plain HTTP')
  assert.equal(validateOverrideItem({ ...prayerItem({ fajrAngle: 19.5, ishaAngle: 17.5 }), sourceDate: '2099-01-01' }), null, 'a future date')
  assert.equal(validateOverrideItem({ ...prayerItem({ fajrAngle: 19.5, ishaAngle: 17.5 }), sourceUrl: '' }), null, 'no source')
})

test('a transport row is corrected with whole pounds and a real clock time', () => {
  const out = validateOverrideItem(priceItem({ price: 275, departure: '06:45' }))
  assert.ok(out)
  assert.equal(out.patch.price, 275)
  assert.equal(out.patch.departure, '06:45')
  assert.equal(validateOverrideItem(priceItem({ price: 0 })), null, 'a free trip is not a fare')
  assert.equal(validateOverrideItem(priceItem({ price: 275.5 })), null, 'half a pound is a misread unit')
  assert.equal(validateOverrideItem(priceItem({ price: 275, departure: '25:10' })), null, 'not a clock time')
  assert.equal(validateOverrideItem(priceItem({ price: 275, departure: '7:30' })), null, 'a clock time is two digits')
  assert.equal(validateOverrideItem(priceItem({ note: 'السعر اتغيّر' })), null, 'a note alone is not a price correction')
})

test('a transport row carries its own source and a date that is not in the future', () => {
  assert.equal(validateOverrideItem({ ...priceItem({ price: 275 }), sourceUrl: 'http://go-bus.com/' }), null)
  assert.equal(validateOverrideItem({ ...priceItem({ price: 275 }), sourceDate: '2099-01-01' }), null)
  assert.equal(validateOverrideItem({ ...priceItem({ price: 275 }), itemId: 'a'.repeat(65) }), null, 'an id longer than the limit')
})

test('the published prayer rows are keyed by method and a damaged row is dropped', () => {
  const map = prayerMethodOverrideMap([
    prayerItem({ fajrAngle: 19.6, ishaAngle: 17.6 }),
    { kind: 'prayerMethod', itemId: '3', patch: { fajrAngle: 99 }, sourceUrl: SOURCE, sourceDate: TODAY },
    { kind: 'variants', serviceId: 'x', variantId: 'y', patch: { name: 'n' }, sourceUrl: SOURCE, sourceDate: TODAY }
  ])
  assert.deepEqual(Object.keys(map), ['5'])
  assert.equal(map['5'].fajrAngle, 19.6)
})

test('the shipped table is what an empty publication leaves in place', () => {
  assert.deepEqual(prayerMethodOverrideMap([]), {})
  assert.deepEqual(prayerMethodOverrideMap(null), {})
  assert.equal(PRAYER_METHOD_PARAMS[5].fajrAngle, 19.5, 'the repo row is untouched by anything here')
})

test('a corrected fare replaces the snapshot price and keeps the row identity', () => {
  const rows = [
    { id: 'superjet-209-6-5stars-2026-12-19', startFrom: 250, earliestDeparture: '00:45', operator: 'Super Jet', originAr: 'ابو قرقاص', destinationAr: 'الجيزة', priceTravelDate: '2026-12-19' },
    { id: 'gobus-1-2', startFrom: 180, earliestDeparture: '07:00' }
  ]
  const merged = mergeTransportPriceRows(rows, [priceItem({ price: 275, departure: '06:45', note: 'زيادة وقود' })])
  assert.equal(merged[0].startFrom, 275)
  assert.equal(merged[0].earliestDeparture, '06:45')
  assert.equal(merged[0].priceNote, 'زيادة وقود')
  assert.equal(merged[0].operator, 'Super Jet', 'the operator is not touched by a price edit')
  assert.equal(merged[0].priceTravelDate, '2026-12-19', 'the travel day the price belongs to is not touched')
  assert.deepEqual(merged[0].priceSource, { url: 'https://superjet-eg.com/api/booking/search-trips', date: TODAY })
  assert.equal(merged[1].startFrom, 180, 'a row nobody corrected keeps its price')
  assert.equal(rows[0].startFrom, 250, 'the snapshot rows are never mutated')
})

test('a damaged correction leaves the snapshot price in place', () => {
  const rows = [{ id: 'superjet-209-6-5stars-2026-12-19', startFrom: 250 }]
  const merged = mergeTransportPriceRows(rows, [{ kind: 'transportPriceRow', itemId: 'superjet-209-6-5stars-2026-12-19', patch: { price: -5 }, sourceUrl: SOURCE, sourceDate: TODAY }])
  assert.equal(merged[0].startFrom, 250)
  assert.equal(merged[0].priceSource, undefined)
})

test('no corrections is the same list, not a copy with new objects', () => {
  const rows = [{ id: 'a', startFrom: 10 }]
  assert.equal(mergeTransportPriceRows(rows, []), rows)
  assert.equal(mergeTransportPriceRows(rows, null), rows)
})
