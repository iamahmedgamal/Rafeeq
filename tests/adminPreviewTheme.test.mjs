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

test('the old auto default is migrated once, and a chosen dark stays dark', () => {
  assert.match(root, /const LIGHT_DEFAULT_KEY='rfq_light_default_2026_12_09'/)
  assert.match(root, /if\(saved==='system'\)\{localStorage\.setItem\('theme','light'\);return 'light'\}/,
    'the old default is the only saved value rewritten')
  assert.equal(/saved==='dark'/.test(root), false, 'a saved dark theme is someone\u2019s decision and is not rewritten')
  assert.match(root, /if\(saved&&!localStorage\.getItem\(LIGHT_DEFAULT_KEY\)\)/, 'the pass runs once')
})
