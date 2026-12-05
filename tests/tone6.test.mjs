import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { APP_TONES } from '../src/utils/notificationPrefs.js'

// Re-pinned after Ahmed's Dec 2 2026 approval to keep tone1 and tone6 and prune the four look-alikes.
// The old assertion (tone1..tone6 all present) described the state before that decision, not a rule.
test('two app tones ship after the Dec 2 prune: tone1 and tone6, and the four look-alikes are gone', () => {
  const ids = APP_TONES.map(t => t.id)
  for (const id of ['tone1', 'tone6']) assert.ok(ids.includes(id), id)
  for (const id of ['tone2', 'tone3', 'tone4', 'tone5']) assert.ok(!ids.includes(id), id)
  assert.equal(APP_TONES[0].id, 'tone1')
  assert.equal(APP_TONES.find(t => t.id === 'tone6').channelId, 'rafeeq_family_tone_6_v7')
  assert.ok(fs.statSync(new URL('../public/audio/rafeeq_tone_6.mp3', import.meta.url)).size > 5000)
  const rem = fs.readFileSync(new URL('../src/utils/reminders.js', import.meta.url), 'utf8')
  // channels are created from APP_TONES, so a pruned tone cannot get a channel back
  assert.ok(rem.includes('APP_TONES'))
  assert.match(fs.readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8'), /appTone:'tone1'/)
})
