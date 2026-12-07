import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const root = readFileSync(new URL('../src/RafeeqRoot.jsx', import.meta.url), 'utf8')
test('the admin preview uses the app default theme and never writes the shared theme key', () => {
  assert.match(root, /if\(isAdminPreview\(\)\)return 'system'/)
  assert.match(root, /if\(!isAdminPreview\(\)\)\{try\{localStorage\.setItem\('theme',theme\)\}catch\{\}\}/)
})
