import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the floating R button showed on some screens and vanished on others with no stated reason.
// It now shows on every screen except the emergency one, which stays bare so it cannot be tapped by accident.
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const ai = readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')

test('the floating entry is only withheld on the emergency screen', () => {
  assert.ok(!app.includes("!['worship','vault','emergency'].includes(tab)"), 'the host is still skipped on worship or vault')
  assert.match(app, /tab!=='emergency'&&\['active','maintenance'\]\.includes\(liveSection\(live,'ask'\)\.state\)/)
})

test('the assistant does not hide itself by tab any more', () => {
  assert.ok(!ai.includes("tab !== 'vault'"), 'the assistant still disables itself on vault')
  assert.ok(!ai.includes("tab !== 'worship'"), 'the assistant still disables itself on worship')
  assert.ok(!ai.includes("tab!=='profile'"), 'the entry is still withheld on the profile screen')
  assert.match(ai, /const available = remoteCfg\.aiEnabled !== false\n/)
  assert.match(ai, /\{!visible&&<button type="button" data-testid="assistant-floating-entry"/)
})
