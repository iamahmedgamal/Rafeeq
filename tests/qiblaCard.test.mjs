import test from 'node:test'
import assert from 'node:assert/strict'
import { qiblaCardState } from '../src/utils/qiblaCard.js'

// Cairo: the qibla bearing is about 136 degrees from north.
const CAIRO = '30.0444,31.2357'

test('the card finds the qibla from the coordinates it is given', () => {
  const s = qiblaCardState({ coordTag: CAIRO })
  assert.equal(s.ok, true)
  assert.ok(s.bearing > 130 && s.bearing < 142, `bearing ${s.bearing}`)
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
