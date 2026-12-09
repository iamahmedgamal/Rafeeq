// The web radio player stopped on the first stream error and told the person to go and find another server,
// while the app already carried the station's alternates and the Android service walks them before giving up.
// 09/12/2026: a live stream that drops mid-recitation is not the end of the radio.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')

test('a stream that drops walks the alternates before the radio stops', () => {
  assert.match(src, /const webRadioNextServer = async \(\) =>/, 'the walker is gone')
  assert.match(src, /webRadioNextServer\(\)\.then\(moved =>/, 'the error handler stopped calling the walker')
  assert.match(src, /بجرب سيرفر تاني…/, 'the switching message is gone')
  assert.match(src, /if \(!next\) return false/, 'the walker no longer knows when the list is spent')
  assert.match(src, /توقف البث\. جرّب سيرفر تاني\./, 'the final message is gone, so a spent list could fail silently')
})

test('the walker uses the list the app already carries, and a fresh start clears what it tried', () => {
  assert.match(src, /\[apiUrl\('\/api\/ip\?radio=1'\), \.\.\.\(radioUrlsRef\.current\?\.urls \|\| \[\]\)\]/)
  assert.match(src, /radioWebTried\.current = \[\]/, 'a fresh start keeps the previous attempt list')
})

test('a deliberate stop is still a deliberate stop', () => {
  const lines = src.split('\n').filter(line => line.includes("'rfq_stop_radio'"))
  assert.equal(lines.filter(line => line.includes('dispatchEvent')).length, 1, 'the deliberate stop moved or multiplied')
})

// The walk lives inside the drop handler, and the order inside it is the point: the walk runs first and the stop
// sits inside it, so a spent list is the only thing that ends the radio. A dropped stream must never fire the
// deliberate stop event, which belongs to the person pressing stop. 09/12/2026: the element hands its onError,
// its onEnded and its stalled event to this one handler, so the handler is what this test reads.
test('the drop handler walks before it stops, and a dropped stream is never a deliberate stop', () => {
  const handler = src.match(/const radioDropped = \(\) => \{[\s\S]*?\n  \}\n/)
  assert.ok(handler, 'radioDropped is the handler the radio element calls')
  const block = handler[0]
  const tries = block.indexOf('webRadioNextServer().then')
  const stops = block.indexOf('setRadioOn(false)')
  assert.ok(tries >= 0, 'the handler calls the walk')
  assert.ok(stops >= 0, 'the handler can still stop')
  assert.ok(tries < stops, 'the walk runs before the stop, so a spent list is the only thing that stops the radio')
  assert.match(block, /if \(moved\) return/, 'a successful switch leaves the radio on')
  assert.doesNotMatch(block, /rfq_stop_radio/, 'a dropped stream never fires the deliberate stop event')
})
