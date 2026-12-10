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

// 10 Dec, main: «شيل فاتح/غامق/تلقائي وسيب فاتح بس» - one setting in one place, and no choice that leads to a theme
// that is not built. This supersedes the 9 Dec note above: a saved dark was left alone then because the picker
// still existed. Now nothing can set it back, so leaving it would strand someone in a mode they cannot leave.
test('the old auto default is migrated once, and a stored dark goes light too', () => {
  assert.match(root, /const LIGHT_DEFAULT_KEY='rfq_light_default_2026_12_09'/)
  assert.match(root, /if\(saved==='system'\)\{localStorage\.setItem\('theme','light'\);return 'light'\}/,
    'the old auto default is rewritten')
  assert.match(root, /const LIGHT_ONLY_KEY='rfq_light_only_2026_12_10'/, 'the light-only pass has its own key')
  assert.match(root, /if\(saved&&saved!=='light'&&!localStorage\.getItem\(LIGHT_ONLY_KEY\)\)/, 'a stored dark is rewritten once')
  assert.match(root, /if\(saved&&!localStorage\.getItem\(LIGHT_DEFAULT_KEY\)\)/, 'the earlier pass still runs once')
})
