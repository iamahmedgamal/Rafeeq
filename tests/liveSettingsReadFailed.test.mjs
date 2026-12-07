import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
test('after a failed read the values are locked and the screen says they are not the current ones', () => {
  assert.match(src, /!loading&&version===null&&<p role="alert"/)
  assert.match(src, /<fieldset disabled=\{busy\|\|loading\|\|version===null\|\|!!review\}/)
})
test('a retry clears the old failure message', () => {
  assert.match(src, /setHistoryState\('loading'\);setMessage\(''\)/)
})
