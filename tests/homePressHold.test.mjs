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

// The three cases Ahmed asked for after the 408 regression, in the order a finger produces them: a tap, a
// press that ends before the threshold, and a press that outlasts it. The choice between opening the card
// and arranging the grid is made in HomeHub.jsx, so these read that file's own handlers instead of a copy
// of them; the timing comes from the real timer.
const lineWith = (src, needle) => src.split('\n').find(l => l.includes(needle)) || ''
const holdCallback = src => {
  const from = src.indexOf('hold.start(()=>{')
  if (from < 0) return ''
  const to = src.indexOf('\n  }\n', from)
  return to < 0 ? src.slice(from) : src.slice(from, to)
}

test('a normal tap opens the card', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let holds = 0
  const hold = createHoldTimer()
  hold.start(() => holds++)
  hold.stop()
  t.mock.timers.tick(HOLD_MS * 4)
  assert.equal(holds, 0, 'a tap never becomes a hold')
  const click = lineWith(hub, 'onClick={()=>{if(holdEntry.current)')
  assert.ok(click, 'the card decides on click whether the hold already claimed the gesture')
  assert.match(click, /holdEntry\.current=false/, 'and clears the mark once it has swallowed the click')
  assert.match(click, /openPortal\(c\.id\)/, 'and otherwise opens the section')
})

test('a press shorter than 500ms opens the card and leaves no timer behind', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let holds = 0
  const hold = createHoldTimer()
  hold.start(() => holds++)
  t.mock.timers.tick(480)
  hold.stop()
  t.mock.timers.tick(HOLD_MS * 4)
  assert.equal(holds, 0, '480ms is a press, not a hold')
  assert.equal(hold.pending, false, 'and nothing is left armed to fire after the card is gone')
  const release = lineWith(hub, 'const up=()=>{')
  assert.ok(release, 'the release listener exists')
  assert.match(release, /hold\.stop\(\)/, 'and lifting the finger is what disarms the timer')
})

test('a full long press enters arrange mode', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let holds = 0
  const hold = createHoldTimer()
  hold.start(() => holds++)
  t.mock.timers.tick(HOLD_MS)
  assert.equal(holds, 1, 'the hold fires once, at the threshold')
  t.mock.timers.tick(HOLD_MS * 4)
  assert.equal(holds, 1, 'and does not repeat while the finger stays down')
  const body = holdCallback(hub)
  assert.ok(body, 'the card arms the hold')
  assert.match(body, /holdEntry\.current=true/, 'the hold marks itself so the click that follows is swallowed')
  assert.match(body, /setEditOrder\(true\)/, 'and the grid goes into arrange mode')
})
