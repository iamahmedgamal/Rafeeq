import test from 'node:test'
import assert from 'node:assert/strict'
import { prayerLocation, prayerSnapshotFields } from '../src/utils/prayerSchedule.js'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

// The qibla card read its coordinates from coordTag only, and coordTag is built from GPS alone. A first-time user
// who denies location and picks a governorate from the list got coordTag '' and the card returned null: no
// bearing, no distance, no button. The times on the same screen come from PRAYER_CITY_COORDS[city], so the
// coordinates are already in the app; the card just never saw them.
//
// The new field is separate on purpose. coordTag drives the calculation method (manual Egypt forces method 5),
// the timezone assertion, the «حسب موقع الجهاز» label and the reverse-geocode call, so a picked city must not
// start looking like a GPS fix.
test('a manually picked Egyptian city carries a qibla coordinate and is still not GPS', () => {
  const loc = prayerLocation('Cairo', { ok: false }, '', '')
  assert.equal(loc.coordTag, '', 'coordTag stays empty: it decides the calculation method')
  assert.match(String(loc.qiblaCoordTag), /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/, 'the card gets coordinates anyway')
  const snap = prayerSnapshotFields(loc, 'القاهرة')
  assert.equal(snap.locationIsGps, false)
  assert.equal(snap.coordTag, '')
  assert.equal(snap.qiblaCoordTag, loc.qiblaCoordTag)
})

test('a GPS fix fills both fields with the same value', () => {
  // With no city picked the screen follows the device, which is the only path that produces a coordTag.
  const loc = prayerLocation('', { ok: true, lat: 30.1, lng: 31.2 }, '', '')
  assert.equal(loc.coordTag, '30.10,31.20')
  assert.equal(loc.qiblaCoordTag, loc.coordTag)
  assert.equal(prayerSnapshotFields(loc, '').locationIsGps, true)
})

test('the card renders for a manually picked Cairo with no heading', () => {
  const loc = prayerLocation('Cairo', { ok: false }, '', '')
  const s = qiblaCardState({ coordTag: loc.qiblaCoordTag })
  assert.equal(s.ok, true)
  assert.equal(s.bearing, 136)
  assert.ok(Math.abs(s.distanceKm - 1287) <= 3, `distance ${s.distanceKm}`)
  assert.equal(s.mode, 'no-heading', 'no needle without a sensor, but the card is there')
})
