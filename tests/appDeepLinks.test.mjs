import assert from 'node:assert/strict'
import test from 'node:test'
import { parseAppDeepLink } from '../src/utils/appDeepLinks.js'
import { readFileSync } from 'node:fs'

test('native and known web deep links only open supported Rafeeq routes', () => {
  assert.deepEqual(parseAppDeepLink('eg.rafeeq.app://open?tab=worship&sub=radio'), { targetTab: 'worship', worshipIntent: { sub: 'radio' } })
  assert.deepEqual(parseAppDeepLink('https://rafeeq-eg.vercel.app/?tab=support'), { targetTab: 'support' })
  assert.deepEqual(parseAppDeepLink('eg.rafeeq.app://open?tab=worship&sub=admin'), { targetTab: 'worship' })
  for (const url of ['https://rafeeq.app.example.test/?tab=home', 'eg.rafeeq.app://other?tab=home', 'eg.rafeeq.app://open?tab=admin', 'https://user@rafeeq.app/?tab=home', 'javascript:alert(1)']) assert.equal(parseAppDeepLink(url), null)
})

test('Android radio reports loading and player readiness separately from the service launch', () => {
  const java=readFileSync('android-src/eg/rafeeq/app/RafeeqAudioService.java','utf8')
  const bridge=readFileSync('android-src/eg/rafeeq/app/MediaNotifPlugin.java','utf8')
  assert.match(java, /if \(mp != player\) return/)
  assert.match(java, /STATE_BUFFERING/)
  assert.match(java, /publishRadio\("failed"\)/)
  assert.match(bridge, /notifyListeners\("radioState", state\)/)
  assert.match(bridge, /RECEIVER_NOT_EXPORTED/)
})
