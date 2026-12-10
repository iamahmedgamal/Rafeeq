import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 10 Dec (item 24): «حضانة في الجيزة و6 أكتوبر». The directory already carries the nurseries; what was
// missing is one entry on the first schools screen, so the parent does not have to open the directory and set
// three filters. This is a screen change, not new data.
const src = readFileSync(new URL('../src/components/Schools.jsx', import.meta.url), 'utf8')

test('the first schools screen carries one «حضانة» entry', () => {
  assert.match(src, /data-testid="schools-nursery-entry"/, 'the entry exists')
  assert.equal((src.match(/data-testid="schools-nursery-entry"/g) || []).length, 1, 'one entry, not a row of them')
})

test('the entry opens the directory already filtered to nurseries in Giza and 6 October', () => {
  const entry = src.slice(src.indexOf('data-testid="schools-nursery-entry"') - 400, src.indexOf('data-testid="schools-nursery-entry"') + 700)
  assert.match(entry, /setSub\('dir'\)/, 'it opens the directory')
  assert.match(entry, /setStage\(trEn\('الحضانة', lang\)\)/, 'the stage filter is the nursery')
  assert.match(entry, /setRegion\(trEn\('الجيزة و6 أكتوبر', lang\)\)/, 'the region filter is Giza and 6 October')
})

test('the entry is a 44px tap target', () => {
  const entry = src.slice(src.indexOf('data-testid="schools-nursery-entry"'), src.indexOf('data-testid="schools-nursery-entry"') + 400)
  assert.match(entry, /min-h-11/, 'at least 44px tall')
})
