// The public directory page (cards / products) was pinned to dir="rtl" lang="ar", so an English reader who followed a
// link there got Arabic chrome - the one surface in that file that bypassed englishUiText. The publisher's own section
// title and message stay as written; the chrome follows the reader.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the directory page follows the saved language instead of pinning Arabic', () => {
  const src = read('src/RafeeqRoot.jsx')
  const at = src.indexOf('function PublicDirectoryPage(')
  assert.ok(at > -1)
  const body = src.slice(at, src.indexOf('function ', at + 10))
  assert.doesNotMatch(body, /dir="rtl" lang="ar"/, 'no hard-coded Arabic direction')
  assert.match(body, /dir=\{en \? 'ltr' : 'rtl'\}/)
  assert.match(body, /englishUiText\('رئيسية رفيق'\)/)
  assert.match(body, /englishUiText\('القسم تحت الصيانة\.'\)/)
  assert.match(body, /englishUiText\('القسم غير متاح\.'\)/)
})

test('every string that page sends through the lookup has an English entry', () => {
  const dict = read('src/utils/englishUiText.js')
  for (const key of ['رئيسية رفيق', 'القسم تحت الصيانة.', 'القسم غير متاح.']) {
    assert.ok(dict.includes('"' + key + '"'), 'missing entry: ' + key)
  }
})
