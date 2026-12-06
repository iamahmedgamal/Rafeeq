import test from 'node:test'
import assert from 'node:assert/strict'
import { headingFromOrientation } from '../src/utils/qiblaCard.js'

// alpha alone is the heading of the device frame about the vertical, which is only the direction the person is
// pointing when the phone lies flat and the screen is upright. In landscape the screen's up direction is the
// device's x axis, so the arrow is 90 degrees out; held upright with any roll, the axis that is actually being
// pointed is the back of the phone and alpha alone is the wrong one.
test('a flat phone in portrait reads the heading from alpha', () => {
  assert.equal(Math.round(headingFromOrientation({ alpha: 90, beta: 0, gamma: 0, screenAngle: 0 })), 270)
})

test('a landscape screen moves the arrow by ninety degrees', () => {
  const portrait = headingFromOrientation({ alpha: 90, beta: 0, gamma: 0, screenAngle: 0 })
  const landscape = headingFromOrientation({ alpha: 90, beta: 0, gamma: 0, screenAngle: 90 })
  assert.ok(Number.isFinite(landscape))
  const delta = ((portrait - landscape) % 360 + 360) % 360
  assert.equal(Math.round(delta), 90)
})

test('a phone held upright is read from the axis being pointed, not from alpha', () => {
  const alphaOnly = (360 - 30) % 360
  const upright = headingFromOrientation({ alpha: 30, beta: 90, gamma: 20, screenAngle: 0 })
  assert.ok(Number.isFinite(upright), 'an upright phone still produces a heading')
  assert.ok(Math.abs(upright - alphaOnly) > 5, `the corrected heading ${upright} is not alpha alone ${alphaOnly}`)
  assert.ok(upright >= 0 && upright < 360)
})

test('an event with no angles has no heading', () => {
  assert.equal(headingFromOrientation({}), null)
})
