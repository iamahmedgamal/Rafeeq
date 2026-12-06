import test from 'node:test'
import assert from 'node:assert/strict'
import { declinationDeg } from '../src/utils/geomag.js'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

// The needle subtracts a magnetic heading from a true-north bearing. Without a declination the two references
// are mixed and every reading is off by the local declination, which is 4.8 degrees east in Cairo. The model is
// the NOAA/NCEI World Magnetic Model 2025 (degree 12), so the number comes from the field and not from a table
// someone typed for one city.
const CAIRO = { lat: 30.0444, lng: 31.2357 }
const ASWAN = { lat: 24.0889, lng: 32.8998 }

test('the declination model reproduces the published field for Egypt', () => {
  const cairo = declinationDeg(CAIRO.lat, CAIRO.lng, 2026.9)
  // Published WMM2025 values for 2026.9: Cairo about 4.8E, Aswan about 4.2E, both east.
  assert.ok(cairo > 4 && cairo < 5.6, `Cairo declination ${cairo} is in the east-of-north band the model gives`)
  const aswan = declinationDeg(ASWAN.lat, ASWAN.lng, 2026.9)
  assert.ok(aswan > 3.4 && aswan < 5, `Aswan declination ${aswan} is east of north`)
  assert.notEqual(Math.round(cairo * 10), Math.round(aswan * 10), 'the model varies with place, so it is a model and not a constant')
})

test('a magnetic heading of 90 becomes a different number once the declination is applied', () => {
  const D = declinationDeg(CAIRO.lat, CAIRO.lng, 2026.9)
  const corrected = qiblaCardState({ coordTag: `${CAIRO.lat},${CAIRO.lng}`, heading: 90, headingAt: 1000, now: 1000, declinationDeg: D })
  const uncorrected = qiblaCardState({ coordTag: `${CAIRO.lat},${CAIRO.lng}`, heading: 90, headingAt: 1000, now: 1000 })
  assert.equal(corrected.mode, 'needle')
  assert.notEqual(corrected.rotationDeg, uncorrected.rotationDeg, 'the corrected arrow points somewhere else than the uncorrected one')
  const delta = ((uncorrected.rotationDeg - corrected.rotationDeg) % 360 + 360) % 360
  assert.ok(Math.abs(delta - D) < 0.001, `the arrow moves by the declination (${delta} vs ${D})`)
  assert.equal(corrected.trueHeading, 90 + D)
})
