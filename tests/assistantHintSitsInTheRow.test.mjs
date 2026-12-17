import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')
const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

// Ahmed 17 Dec: the entry is a permanently labelled pill «اسأل رفيق», so the
// one-time hint that named it is retired — a second floating label would
// duplicate the button's own text and cover content.
test('the one-time hint is retired; the pill label is permanent', () => {
  assert.ok(!src.includes('assistant-entry-hint'), 'the duplicate hint is back')
  assert.match(src, /rf-ask-entry-label/)
  assert.match(css, /\.rf-ask-entry-label \{[^}]*white-space: nowrap/)
})
