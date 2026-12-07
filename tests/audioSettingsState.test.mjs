import test from 'node:test'
import assert from 'node:assert/strict'
import { AUDIO_SETTINGS_UNREAD, AUDIO_SUMMARY_UNREAD, audioSettingsKnown } from '../src/admin/audioSettingsState.js'

// The screen had no read state of its own: with settings/app unread it drew the panel's defaults and offered three save
// buttons, and the summary line stated how many templates were enabled out of a list nobody had fetched.

test('only a server answer counts as known', () => {
  assert.equal(audioSettingsKnown('ready'), true)
  assert.equal(audioSettingsKnown('empty'), true)
  for (const state of ['loading', 'error', 'offline', 'forbidden', 'not_requested', undefined, null]) {
    assert.equal(audioSettingsKnown(state), false, String(state))
  }
})

test('the unread sentences name the state instead of a number', () => {
  assert.match(AUDIO_SETTINGS_UNREAD, /مش مقروءة من الخادم/)
  assert.match(AUDIO_SETTINGS_UNREAD, /الحفظ متوقف/)
  assert.ok(!/[0-9]/.test(AUDIO_SUMMARY_UNREAD), 'no count in the unread summary')
})
