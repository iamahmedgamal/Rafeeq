import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
const element = src.match(/<audio ref=\{radioRef\}[^>]*\/>/)

// Seen in Ahmed's 8 December recording: the radio went quiet and the button stayed green, with no server tried and
// no sentence on the screen. The element carried `onError` alone, and a server that closes the stream cleanly fires
// `ended`, not `error`, so that handler never ran. `stalled` is the same silence with the connection still open.
// All three events now reach one handler, and tests/radioWebFallback.test.mjs covers the walk it calls.
test('a clean end, a stall and an error all reach the same drop handler', () => {
  assert.ok(element, 'the radio audio element is in Worship')
  assert.match(element[0], /onError=\{radioDropped\}/, 'an error reaches the drop handler')
  assert.match(element[0], /onEnded=\{radioDropped\}/, 'a clean end reaches the drop handler')
  assert.match(element[0], /onStalled=\{radioStalled\}/, 'a stall reaches the stall handler')
  assert.doesNotMatch(element[0], /onError=\{\(\) => \{/, 'no event carries its own copy of the handler any more')
})

test('the drop handler keeps the guard it always had, and stops only when the list is spent', () => {
  const handler = src.match(/const radioDropped = \(\) => \{[\s\S]*?\n  \}\n/)
  assert.ok(handler, 'radioDropped is in Worship')
  assert.match(handler[0], /if \(radioLoading \|\| !radioOn\) return/, 'nothing runs while loading or while the radio is off')
  assert.match(handler[0], /webRadioNextServer\(\)\.then\(moved => \{/, 'it walks the servers')
  assert.match(handler[0], /if \(moved\) return/, 'a switch leaves the radio on')
  assert.match(handler[0], /setRadioOn\(false\)/, 'the radio stops only after the walk fails')
})

test('a stall waits before it moves the stream, and playing again cancels it', () => {
  const stalled = src.match(/const radioStalled = \(\) => \{[\s\S]*?\n  \}\n/)
  assert.ok(stalled, 'radioStalled is in Worship')
  assert.match(stalled[0], /clearTimeout\(radioDropTimer\.current\)/, 'a second stall does not stack timers')
  assert.match(stalled[0], /setTimeout\(radioDropped, 5000\)/, 'a stall gets five seconds to recover before the server moves')
  assert.match(element[0], /onPlaying=\{radioRecovered\}/, 'playing again reaches the recovery handler')
  const recovered = src.match(/const radioRecovered = \(\) => \{[^}]*\}/)
  assert.ok(recovered, 'radioRecovered is in Worship')
  assert.match(recovered[0], /clearTimeout\(radioDropTimer\.current\)/, 'recovery cancels the pending switch')
})

test('the stall timer does not outlive the screen', () => {
  assert.match(src, /clearTimeout\(radioDropTimer\.current\) \}/, 'the unmount cleanup clears the stall timer')
})
