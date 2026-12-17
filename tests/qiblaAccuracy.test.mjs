import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { attachOrientationListeners, headingSample, qiblaHeadingQuality, qiblaCardState } from '../src/utils/qiblaCard.js'

// A magnetometer that is wrong is worse than one that is silent: a case, a car mount, a metal table or a phone
// uncalibrated since it sat next to a speaker gives a confident heading 15 to 30 degrees off, and the card draws
// a needle and states the bearing as if it were true. iOS reports how wrong it is in webkitCompassAccuracy.
//
// Only a negative value is a gate. Apple defines -1 as "not calibrated, not giving usable readings", and a
// working iPhone 15 on iOS 26 reports 14, 15, 14 and 16 on a visibly correct run, so any threshold in that band
// would blank the needle on the one platform that reports accuracy at all. Above 25 the needle stays and the card
// adds the figure-eight as advice. Android reports nothing, so it takes the same path with no hint.
const CAIRO = '30.0444,31.2357'
const card = (s) => qiblaCardState({ coordTag: CAIRO, heading: s.heading, headingAt: s.at, now: s.at, headingQuality: s.quality })
const sample = (webkitCompassAccuracy) => headingSample(null, {
  absolute: true, alpha: 90, webkitCompassHeading: 90, webkitCompassAccuracy, now: 1000
})

test('a negative accuracy is not a heading, and the card says how to fix it', () => {
  const s = sample(-1)
  assert.equal(s.quality, 'invalid')
  const c = card(s)
  assert.equal(c.mode, 'no-heading')
  assert.equal(c.rotationDeg, null)
  assert.ok(c.sentenceAr.includes('على شكل 8'), 'the card says how to calibrate')
})

test('an accuracy of 16, which is what a working iPhone reports, still draws the needle', () => {
  const s = sample(16)
  assert.equal(s.quality, 'good')
  assert.equal(card(s).mode, 'needle')
  assert.ok(!card(s).sentenceAr.includes('على شكل 8'), 'and does not nag a compass that is fine')
})

test('an accuracy of 30 keeps the needle and adds the hint as advice', () => {
  const s = sample(30)
  assert.equal(s.quality, 'rough')
  const c = card(s)
  assert.equal(c.mode, 'needle', 'the person still gets a direction')
  assert.ok(c.sentenceAr.includes('على شكل 8'), 'and knows it may be rough')
})

test('a device that reports no accuracy gets the needle and no hint', () => {
  const s = sample(undefined)
  assert.equal(s.quality, 'good')
  const c = card(s)
  assert.equal(c.mode, 'needle')
  assert.ok(!c.sentenceAr.includes('على شكل 8'))
})

test('coming back to the foreground re-attaches both listeners', () => {
  let adds = 0, removes = 0
  const target = { addEventListener: () => { adds += 1 }, removeEventListener: () => { removes += 1 } }
  const detach = attachOrientationListeners({ target, onAbsolute: () => {}, onRelative: () => {} })
  assert.equal(adds, 2, 'both orientation events are registered')
  detach()
  assert.equal(removes, 2)
  attachOrientationListeners({ target, onAbsolute: () => {}, onRelative: () => {} })
  assert.equal(adds, 4, 'a second attach registers both again, which is what the resume path does')
})

test('the card listens for the app coming back and re-attaches there', () => {
  const src = fs.readFileSync(new URL('../src/components/QiblaCard.jsx', import.meta.url), 'utf8')
  const idx = src.indexOf('visibilitychange')
  assert.ok(idx > 0, 'the card listens for visibility changes')
  const handler = src.slice(Math.max(0, idx - 900), idx)
  assert.ok(/attach\(\)/.test(handler), 'the visibility handler re-attaches the orientation listeners')
})
