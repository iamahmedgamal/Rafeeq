import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const root = readFileSync(new URL('../src/RafeeqRoot.jsx', import.meta.url), 'utf8')
// 16 Dec, the owner's word through Muse: «التطبيق كله غامق افتراضيًا #091D20، والكروت سطوح غامقة معاه». That supersedes
// the 9 Dec «the app is white now» default this file used to pin, and the two one-way passes that rewrote a stored
// choice are gone with it. What the test still protects is the part that belongs to the person: the app never rewrites
// a stored choice, and the admin preview shows the app's own default without touching the shared theme key.
test('the admin preview uses the app default theme and never writes the shared theme key', () => {
  assert.match(root, /if\(isAdminPreview\(\)\)return 'dark'/, 'the preview shows the app as a user first sees it')
  assert.match(root, /if\(!isAdminPreview\(\)\)\{try\{localStorage\.setItem\('theme',theme\)\}catch\{\}\}/)
  assert.match(root, /\/\/ Variant A[^\n]*\n\s*return 'dark'/, 'new installs default to dark')
  assert.match(root, /if\(saved\)return saved/, 'an explicit saved preference is preserved')
})

test('no pass rewrites a stored theme, and a new install starts dark', () => {
  assert.equal(root.includes("localStorage.setItem('theme','light')"), false, 'something still rewrites a stored theme to light')
  assert.equal(/LIGHT_ONLY_KEY/.test(root), false, 'the light-only pass is still wired')
  assert.equal(/if\(saved==='system'\)\{/.test(root), false, 'the auto-to-light pass is still wired')
  assert.match(root, /const saved=readTheme\(\)\s*\n\s*if\(saved\)return saved/, 'a stored choice is what the app runs with')
  assert.match(root, /\/\/ Variant A[^\n]*\n\s*return 'dark'/, 'a phone with no choice starts dark, whatever the device setting')
  // The device setting is only consulted for a person who picked «تلقائي»; it is never the app's own default.
  assert.equal(/return\s+window\.matchMedia/.test(root), false, 'the default reads the device setting')
})
