import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A recitation that plays one ayah and then goes silent is the failure this pins: the advance has to hang
// off the event the native plugin actually emits, not a listener name that nothing ever sends.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('the ayah advance listens on the event MediaNotif really emits', () => {
  const worship = read('src/components/Worship.jsx')
  const plugin = read('android-src/eg/rafeeq/app/MediaNotifPlugin.java')

  // The plugin emits exactly these two events, and turns the service's end-of-track broadcast into action 'ended'.
  assert.match(plugin, /notifyListeners\("mediaAction"/, 'mediaAction is emitted')
  assert.match(plugin, /ACT_TRACK_ENDED\.equals\(a\)\)\s*\{\s*emitAction\("ended"\)/, 'track end arrives as mediaAction ended')
  assert.doesNotMatch(plugin, /notifyListeners\("ended"/, 'no bare ended event exists')

  // Worship must handle it inside the listener it registers for mediaAction, through a ref so the mount-time
  // listener still reaches the current page/ayah state.
  assert.match(worship, /listen\('mediaAction', ev => \{\s*if \(ev\?\.action === 'ended'\) \{ endedRef\.current\?\.\(\); return \}/, 'ended is handled in the mediaAction listener')
  assert.doesNotMatch(worship, /addListener\('ended'/, 'no listener is registered for an event nothing emits')
  assert.match(worship, /endedRef\.current = handleAudioEnded/, 'the ref points at the live handler')
})
