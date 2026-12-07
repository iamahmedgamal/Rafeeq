import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
test('the audio screen locks its fields and offers a retry until the settings were read', () => {
  const at = src.indexOf("{tab==='audio'&&can(s,'settings')&&<>")
  assert.ok(at > 0)
  const block = src.slice(at, src.indexOf('</>}', at))
  assert.match(block, /<fieldset disabled=\{!settingsReady\} className="min-w-0"><AdminAudio/)
  assert.match(block, /ما اتقرتش من الخادم/)
  assert.match(block, /loadStatic\(false,\['settings'\],true\)/)
})
