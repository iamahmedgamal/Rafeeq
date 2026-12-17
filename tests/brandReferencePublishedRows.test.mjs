import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminBrandReference.jsx', import.meta.url), 'utf8')

// 273 published rows sat in one wall of checkboxes, and each row's own company, source link and note never reached the
// screen: an admin had to remove a row without seeing the evidence behind it.
test('the published list can be searched by brand or company', () => {
  assert.match(src, /aria-label=\{at\('بحث في الصفوف المنشورة'\)\}/, 'the list has a search field')
  assert.match(src, /published\.filter\(row => `\$\{row\.brand\} \$\{row\.company \|\| ''\}`/, 'the search reads brand and company')
  assert.match(src, /\{shown\.map\(row =>/, 'the list renders the filtered rows')
})

test('a search says how many rows it shows, and says so only when a term is typed', () => {
  assert.match(src, /term && <p role="status" className="text-xs">\{shown\.length \? at\('بيظهر \{n\} من \{total\} صف\.',\{n:shown\.length,total:published\.length\}\)/, 'the count rides on the typed term')
  assert.match(src, /مفيش صف مطابق/, 'an unmatched search says so instead of an empty screen')
})

test('a published row shows its company, its source link and its note', () => {
  assert.match(src, /<a href=\{row\.source\} target="_blank" rel="noreferrer"/, 'the row links its own source')
  assert.match(src, /\{row\.company && <span>\{row\.company\}<\/span>\}/, 'the row shows its company')
  assert.match(src, /\{row\.note && <span className="w-full">\{row\.note\}<\/span>\}/, 'the row shows its note')
  assert.match(src, /الصف ده من غير رابط مصدر مسجّل/, 'a row without a source says so rather than showing nothing')
})

test('the source link sits outside the checkbox label, so opening it never ticks the row', () => {
  const start = src.indexOf('<label className="flex items-center gap-2 accent-brand">')
  const label = src.slice(start, src.indexOf('</label>', start))
  assert.equal(label.includes('<a href'), false, 'the link must not sit inside the label')
})
