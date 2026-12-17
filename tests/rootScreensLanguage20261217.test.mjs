// 2026-12-17: the app-preview screen is the one root screen a visitor can reach
// from the English site, so it has to take its direction and language from the
// saved language. Pinned back to Arabic it reads as an RTL Arabic panel inside
// an LTR English page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const root = readFileSync(new URL('../src/RafeeqRoot.jsx', import.meta.url), 'utf8')

// One top-level function's source, from its `function name(` to the next one.
function bodyOf(name) {
  const start = root.indexOf(`function ${name}(`)
  assert.ok(start > -1, `${name} is gone from RafeeqRoot.jsx`)
  const next = root.indexOf('\nfunction ', start + 1)
  return root.slice(start, next > -1 ? next : undefined)
}

test('the app-preview screen follows the saved language instead of pinning Arabic', () => {
  const body = bodyOf('AppPreview')
  assert.ok(body.includes("const en = getSavedLang() === 'en'"), 'AppPreview reads the saved language')
  assert.ok(body.includes("dir={en ? 'ltr' : 'rtl'}"), 'AppPreview takes its direction from the saved language')
  assert.ok(body.includes("lang={en ? 'en' : 'ar'}"), 'AppPreview takes its language from the saved language')
  assert.ok(!/dir="rtl"/.test(body), 'no Arabic-pinned direction inside AppPreview')
  assert.ok(!/dir="ltr"/.test(body), 'no English-pinned direction inside AppPreview either')
})
