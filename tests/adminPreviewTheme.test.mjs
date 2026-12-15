import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const root = readFileSync(new URL('../src/RafeeqRoot.jsx', import.meta.url), 'utf8')
// Ahmed, 9 Dec (17:11 video): «التطبيق أبيض فاتح مش أخضر غامق». The app's own default is light now, which
// supersedes the Nov 30 «auto, follows the phone» default; a phone in dark mode no longer turns the intro, the
// notifications and the assistant sheet dark green. 'dark' is still a choice in the theme sheet.
test('the admin preview uses the app default theme and never writes the shared theme key', () => {
  assert.match(root, /if\(isAdminPreview\(\)\)return 'light'/, 'the preview shows the app as a user first sees it')
  assert.match(root, /if\(!isAdminPreview\(\)\)\{try\{localStorage\.setItem\('theme',theme\)\}catch\{\}\}/)
  assert.match(root, /return 'light'/, 'new installs default to light')
  assert.match(root, /if\(saved\)return saved/, 'an explicit saved preference is preserved')
})

// 16 Dec: the owner asked for the modes back, so the two one-way passes are gone. What this test still holds is the
// part that protects a person: the app never rewrites a stored choice, a new install still starts light, and the
// admin preview still shows the app default without touching the shared key.
test('no pass rewrites a stored theme, and a new install still starts light', () => {
  assert.equal(root.includes("localStorage.setItem('theme','light')"), false, 'something still rewrites a stored theme to light')
  assert.equal(/LIGHT_ONLY_KEY/.test(root), false, 'the light-only pass is still wired')
  assert.equal(/if\(saved==='system'\)\{/.test(root), false, 'the auto-to-light pass is still wired')
  assert.match(root, /const saved=readTheme\(\)\s*\n\s*if\(saved\)return saved/, 'a stored choice is what the app runs with')
  assert.match(root, /return 'light'/, 'a phone with no choice still starts light')
})
