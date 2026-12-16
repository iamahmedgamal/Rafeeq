// The app's promise to a person who already chose: whatever they chose is what the app runs with, and nothing on
// the way in rewrites it. The dashboard preview is the one exception - it shows the app's default and never writes.
// This runs the real firstRunTheme() source against a fake storage, so it fails if the function changes shape.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const root = readFileSync(new URL('../src/RafeeqRoot.jsx', import.meta.url), 'utf8')

function harness(stored, { preview = false } = {}) {
  const body = /function firstRunTheme\(\)\{[\s\S]*?\n\}/.exec(root)
  assert.ok(body, 'firstRunTheme() is in RafeeqRoot.jsx')
  const readTheme = /function readTheme\(\) \{[\s\S]*?\n\}/.exec(root)
  assert.ok(readTheme, 'readTheme() is in RafeeqRoot.jsx')
  const writes = []
  const localStorage = {
    getItem: key => (key === 'theme' ? stored : null),
    setItem: (key, value) => writes.push([key, value]),
  }
  const isAdminPreview = () => preview
  // eslint-disable-next-line no-new-func
  const fn = new Function('localStorage', 'isAdminPreview', `${readTheme[0]}\n${body[0]}\nreturn firstRunTheme()`)
  return { theme: fn(localStorage, isAdminPreview), writes }
}

test('a stored dark choice is what the app runs with', () => {
  const { theme, writes } = harness('dark')
  assert.equal(theme, 'dark')
  assert.deepEqual(writes, [], 'opening the app wrote on the stored choice')
})

test('a stored light, amoled or auto choice is kept exactly as it is', () => {
  for (const stored of ['light', 'amoled', 'system']) assert.equal(harness(stored).theme, stored, stored)
})

test('a phone with no choice opens on the app default, and the device setting is not consulted', () => {
  const { theme } = harness(null)
  assert.equal(theme, 'light', 'the app default is the light Porcelain page')
  assert.equal(/return\s+window\.matchMedia/.test(root), false, 'the default asks the device what it thinks')
})

test('the only writer of the theme key is the app itself, and the preview never writes it', () => {
  assert.match(root, /if\(!isAdminPreview\(\)\)\{try\{localStorage\.setItem\('theme',theme\)\}catch\{\}\}/,
    'the theme is written only outside the preview')
  assert.equal(root.includes("localStorage.setItem('theme','light')"), false, 'a migration still rewrites the key')
  assert.equal(harness('dark', { preview: true }).theme, 'light', 'the preview shows the app default, not the saved choice')
})
