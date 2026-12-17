import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')
const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

// Ahmed (recorded 7 Dec, confirmed 13 Dec): circular R logo, 44px visual
// in a 48px touch target, no text pill; the one-time hint stays retired.
test('the one-time hint is retired; the entry is the circular disc', () => {
  assert.ok(!src.includes('assistant-entry-hint'), 'the duplicate hint is back')
  assert.match(src, /rf-ask-entry-disc/)
  assert.ok(!src.includes('rf-ask-entry-label'), 'the label pill is back')
  assert.match(css, /\.rf-ask-entry-disc \{[^}]*width: 44px/)
})
