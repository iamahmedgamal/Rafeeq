// 2026-12-17: switching the panel to English changed the words on screen but left <html lang="ar" dir="rtl">, so a
// screen reader announced English text with an Arabic voice and laid it out right-to-left. The document's language
// and direction are what the whole page is read and drawn with, so they have to follow the panel's language.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the panel sets the document language and direction from its own language', () => {
  const effect = admin.match(/documentElement[\s\S]{0,240}/)
  assert.ok(effect, 'Admin.jsx never touches document.documentElement')
  const block = effect[0]
  assert.match(block, /documentElement\.lang\s*=/, 'the document language does not follow the panel')
  assert.match(block, /documentElement\.dir\s*=/, 'the document direction does not follow the panel')
  assert.match(block, /lang\s*===\s*'en'/, 'the language is not taken from the panel language')
})

test('the language is restored when the panel unmounts', () => {
  assert.match(admin, /return\s*\(\)\s*=>[\s\S]{0,200}documentElement\.lang\s*=/, 'leaving the panel must not leave the page in the other language')
})
