import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

// The bearing alone says which way to face and not how far the Kaaba is. The distance comes from the same
// coordinates as the bearing, and the test computes it a second way so a number cannot be typed in.
const KAABA = { lat: 21.4225, lng: 39.8262 }
const CAIRO = '30.0444,31.2357'
const ASWAN = '24.0889,32.8998'

function haversineKm(lat, lng) {
  const r = d => d * Math.PI / 180
  const dLat = r(KAABA.lat - lat), dLng = r(KAABA.lng - lng)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(KAABA.lat)) * Math.sin(dLng / 2) ** 2
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

test('the card states the distance to the Kaaba from its own coordinates', () => {
  const cairo = qiblaCardState({ coordTag: CAIRO })
  assert.ok(Number.isFinite(cairo.distanceKm), 'the card carries a distance')
  assert.ok(Math.abs(cairo.distanceKm - haversineKm(30.0444, 31.2357)) < 1, `Cairo ${cairo.distanceKm}`)

  const aswan = qiblaCardState({ coordTag: ASWAN })
  assert.ok(Math.abs(aswan.distanceKm - haversineKm(24.0889, 32.8998)) < 1, `Aswan ${aswan.distanceKm}`)
  assert.ok(cairo.distanceKm > aswan.distanceKm, 'Cairo is further from the Kaaba than Aswan')
})

test('the distance is written on the card, not only held in state', () => {
  const src = fs.readFileSync(new URL('../src/components/QiblaCard.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes('qibla-distance'), 'the card has a place for the distance')
  assert.ok(src.includes('كم'), 'the distance is labelled in Arabic')
})
