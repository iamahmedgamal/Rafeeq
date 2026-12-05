import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { APP_TONES } from '../src/utils/notificationPrefs.js'

// Re-pinned after Ahmed's Dec 2 2026 approval to keep tone1 and tone6 and prune the four look-alikes.
// The old assertion (tone1..tone6 all present) described the state before that decision, not a rule.
// Re-pinned 05/12/2026 (Ahmed's 1:56 PM voice note): no custom tones, the phone's default sound is the default.
test('only the phone default tone remains: tone1..tone6 are gone and no tone audio ships', () => {
  const ids = APP_TONES.map(t => t.id)
  assert.deepEqual(ids, ['default'])
  assert.equal(APP_TONES[0].raw, '')
  assert.equal(APP_TONES[0].channelId, 'rafeeq_family_default_v2')
  for (const f of ['rafeeq_tone_1.mp3', 'rafeeq_tone_6.mp3']) assert.ok(!fs.existsSync(new URL('../public/audio/' + f, import.meta.url)), f)
  const rem = fs.readFileSync(new URL('../src/utils/reminders.js', import.meta.url), 'utf8')
  // channels are created from APP_TONES, so a pruned tone cannot get a channel back
  assert.ok(rem.includes('APP_TONES'))
  assert.match(fs.readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8'), /appTone:'default'/)
})
