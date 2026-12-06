import test from 'node:test'
import assert from 'node:assert/strict'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

// Cairo is 136 degrees from north and Aswan is 111. The old assertion here accepted 130 to 142, so a hardcoded
// 136 passed it and the test could not fail for the reason it exists. Both cities are now pinned to the value
// calcQiblaAngle computes, and they are 25 degrees apart, so a constant cannot satisfy both.
const CAIRO = '30.0444,31.2357'
const ASWAN = '24.0889,32.8998'

test('the card finds the qibla from the coordinates it is given', () => {
  const s = qiblaCardState({ coordTag: CAIRO })
  assert.equal(s.ok, true)
  assert.equal(s.bearing, 136, `Cairo bearing ${s.bearing}`)
  const aswan = qiblaCardState({ coordTag: ASWAN })
  assert.equal(aswan.bearing, 111, `Aswan bearing ${aswan.bearing}`)
  assert.ok(Math.abs(s.bearing - aswan.bearing) > 20, 'the two cities are far enough apart that a constant fails')
})

test('with a heading the needle is drawn from the same bearing as the sentence', () => {
  const s = qiblaCardState({ coordTag: CAIRO, heading: 100, headingAt: 1000, now: 1500 })
  assert.equal(s.mode, 'needle')
  assert.equal(s.rotationDeg, ((s.bearing - 100) % 360 + 360) % 360)
  assert.ok(s.sentenceAr.includes(`${s.bearing}°`), 'the sentence carries the same number')
  assert.ok(s.sentenceAr.includes('لفّ الموبايل'), 'it says how to use the needle')
})

test('without a heading there is no needle, and the card says why', () => {
  const s = qiblaCardState({ coordTag: CAIRO })
  assert.equal(s.mode, 'no-heading')
  assert.equal(s.rotationDeg, null)
  assert.ok(s.sentenceAr.includes('جهازك مش بيبعت اتجاه'), 'it names the reason, not just the absence')
  assert.ok(s.sentenceAr.includes(`${s.bearing}°`), 'the angle is still readable without a needle')
})

test('a heading that stopped arriving is not a heading: no needle on the next render', () => {
  const stale = qiblaCardState({ coordTag: CAIRO, heading: 100, headingAt: 1000, now: 9000 })
  assert.equal(stale.mode, 'no-heading')
  assert.equal(stale.rotationDeg, null)
  assert.ok(stale.sentenceAr.includes('مفيش سهم'), 'the card says the needle is gone, not that the qibla moved')
})

test('no coordinates means no card rather than a wrong bearing', () => {
  for (const coordTag of ['', 'Cairo', '30.04', 'x,y']) {
    assert.equal(qiblaCardState({ coordTag }).ok, false, coordTag)
  }
})
