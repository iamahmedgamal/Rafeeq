import test from 'node:test'
import assert from 'node:assert/strict'
import { notifAction } from '../src/utils/notifAction.js'

// Ahmed, 9 Dec: on «حسابي» a button said «اسمح» in a state where Android would not show a dialog at all - a button
// promising something that cannot happen. The question is «have we asked on this install», not «what is the OS state».
test('the permission button only asks when asking can still work', () => {
  assert.equal(notifAction({ granted: true, needsSettings: false, native: true, asked: false }), null)
  assert.equal(notifAction({ granted: false, needsSettings: false, native: true, asked: false }), 'ask', 'first time on this install is a real request')
  assert.equal(notifAction({ granted: false, needsSettings: true, native: true, asked: false }), 'settings', 'the OS already refused: settings is the only way')
  assert.equal(notifAction({ granted: false, needsSettings: false, native: true, asked: true }), 'settings', 'asked before and still off: do not promise a dialog')
  assert.equal(notifAction({ granted: false, needsSettings: false, native: false, asked: true }), 'ask', 'a browser can always ask again')
})
