import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { APP_TONES } from '../src/utils/notificationPrefs.js'

test('approved sixth tone is added alongside the five existing tones without changing them', () => {
  const ids = APP_TONES.map(t => t.id)
  for (const id of ['tone1', 'tone2', 'tone3', 'tone4', 'tone5', 'tone6']) assert.ok(ids.includes(id), id)
  assert.equal(APP_TONES[0].id, 'tone1')
  assert.equal(APP_TONES.find(t => t.id === 'tone6').channelId, 'rafeeq_family_tone_6_v7')
  assert.ok(fs.statSync(new URL('../public/audio/rafeeq_tone_6.mp3', import.meta.url)).size > 5000)
  const rem = fs.readFileSync(new URL('../src/utils/reminders.js', import.meta.url), 'utf8')
  assert.ok(rem.includes("t === 'tone6'") && rem.includes('i <= 6'))
  assert.match(fs.readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8'), /appTone:'tone1'/)
})
