import test from 'node:test'
import assert from 'node:assert/strict'
import { headingSample } from '../src/utils/qiblaCard.js'

// Android delivers both deviceorientation (relative, drifts) and deviceorientationabsolute (referenced to the
// field). Feeding both into one handler makes the last event win, so the heading can flip between a relative and
// an absolute frame between reads. An absolute source, once seen, must keep the frame; a relative event must not
// overwrite it.
test('an absolute heading is not overwritten by a relative one that arrives after it', () => {
  const abs = headingSample(null, { absolute: true, alpha: 90, now: 1000 })
  assert.equal(abs.heading, 270)
  assert.equal(abs.source, 'absolute')

  const relAfter = headingSample(abs, { absolute: false, alpha: 10, now: 1100 })
  assert.equal(relAfter.heading, 270, 'the relative event does not move the needle')
  assert.equal(relAfter.source, 'absolute')

  const absAgain = headingSample(relAfter, { absolute: true, alpha: 20, now: 1200 })
  assert.equal(absAgain.heading, 340, 'a later absolute event still wins')
  assert.equal(absAgain.source, 'absolute')
})

test('a device that only sends relative headings still gets a needle', () => {
  const rel = headingSample(null, { absolute: false, alpha: 90, now: 1000 })
  assert.equal(rel.heading, 270)
  assert.equal(rel.source, 'relative')
})

test('the iOS compass heading is absolute by definition', () => {
  const ios = headingSample(null, { absolute: false, alpha: 10, webkitCompassHeading: 45, now: 1000 })
  assert.equal(ios.heading, 45)
  assert.equal(ios.source, 'absolute')
})

test('an event with no usable angle changes nothing', () => {
  const abs = headingSample(null, { absolute: true, alpha: 90, now: 1000 })
  assert.equal(headingSample(abs, { absolute: true, now: 1100 }), abs)
})
