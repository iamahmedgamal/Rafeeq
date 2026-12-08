// A press on a section card must not become a hold by itself. Ahmed, 8 Dec: a tap that lasted a moment longer
// than a fifth of a second opened arrange mode on its own, and a quick tap left the timer armed, so its haptic
// landed after the card was already gone. The gesture lives in its own object now, so the timing is testable.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { HOLD_MS, createHoldTimer } from '../src/utils/pressHold.js'

const hub = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

test('the threshold is a long press, not a tap', () => {
  assert.ok(HOLD_MS >= 450 && HOLD_MS <= 500, `a tap must not reach it: ${HOLD_MS}ms`)
})

test('a press released before the threshold never becomes a hold', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let holds = 0
  const hold = createHoldTimer()
  hold.start(() => holds++)
  t.mock.timers.tick(HOLD_MS - 1)
  hold.stop()
  t.mock.timers.tick(HOLD_MS * 10)
  assert.equal(holds, 0, 'the release cancelled it')
  assert.equal(hold.pending, false, 'and no timer is left armed after a tap')
})

test('a press held past the threshold becomes exactly one hold', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let holds = 0
  const hold = createHoldTimer()
  hold.start(() => holds++)
  t.mock.timers.tick(HOLD_MS)
  assert.equal(holds, 1)
  t.mock.timers.tick(HOLD_MS * 10)
  assert.equal(holds, 1, 'and it does not repeat while the finger stays down')
})

test('a cancelled gesture stops it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let holds = 0
  const hold = createHoldTimer()
  hold.start(() => holds++)
  hold.stop()
  t.mock.timers.tick(HOLD_MS * 10)
  assert.equal(holds, 0)
})

test('the home screen listens for the release while browsing too', () => {
  const up = hub.indexOf("window.addEventListener('pointerup'")
  assert.ok(up > 0, 'the release listener is registered')
  const start = hub.lastIndexOf('useEffect(', up)
  assert.equal(/!editOrder/.test(hub.slice(start, up)), false, 'the listeners are not gated on arrange mode')
  assert.ok(hub.includes('hold.stop()'), 'release and cancel clear the timer')
  assert.ok(hub.includes('createHoldTimer'), 'and the timer comes from the testable module')
})
