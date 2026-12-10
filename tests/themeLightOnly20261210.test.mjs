import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// 10 Dec, main: «شيل فاتح/غامق/تلقائي وسيب فاتح بس. إعداد واحد في مكان واحد، ولحد ما الغامق يتبني كامل مفيش خيار.»
// The app is light, so the two places that offered a mode are notes now, not pickers: the first-run sheet and the
// row in «حسابي». Nothing else in the app may offer a mode either.
test('no mode picker is left in the app shell or in «حسابي»', () => {
  const app = read('src/App.jsx')
  for (const option of ["['light'", "['dark'", "['system'"]) {
    assert.equal(app.includes(option), false, `the mode picker still offers ${option}`)
  }
  assert.equal(app.includes('<PfSegment value={theme}'), false, 'no segment control is bound to the theme')
})

test('the first-run sheet is a note that says the app is light, not a setting', () => {
  const app = read('src/App.jsx')
  const sheet = app.slice(app.indexOf('title="مظهر التطبيق"'), app.indexOf('title="مظهر التطبيق"') + 800)
  assert.ok(sheet.includes('رفيق فاتح'), 'the sheet says what the app is')
  assert.equal(/<PfSegment/.test(sheet), false, 'and carries no control')
  assert.ok(sheet.includes('>تمام<'), 'one action, the same as before')
})

test('a stored dark choice is migrated to light once, so nobody is stranded in a mode they cannot leave', () => {
  const root = read('src/RafeeqRoot.jsx')
  assert.match(root, /const LIGHT_ONLY_KEY='rfq_light_only_2026_12_10'/)
  assert.match(root, /if\(saved&&saved!=='light'&&!localStorage\.getItem\(LIGHT_ONLY_KEY\)\)\{\s*\n\s*localStorage\.setItem\(LIGHT_ONLY_KEY,'1'\)\s*\n\s*localStorage\.setItem\('theme','light'\)\s*\n\s*return 'light'/)
})
