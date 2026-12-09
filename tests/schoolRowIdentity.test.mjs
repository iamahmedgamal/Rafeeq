import test from 'node:test'
import assert from 'node:assert/strict'
import { SCHOOLS, SCHOOLS_RAW } from '../src/data/schools.js'

// Every school row carries an id. Eleven rows used to have none, and nine of them were copies of a school that
// already had one - so the same school could appear two or three times with nothing on the row to tell them apart.
// A row without an id cannot be identified, edited or deduplicated later, so this fails loudly instead.

const normalizedName = name => String(name || '')
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim()

test('every school row has an id', () => {
  const missing = SCHOOLS_RAW.filter(row => !String(row.id || '').trim()).map(row => row.name)
  assert.deepEqual(missing, [], 'rows without an id: ' + missing.join(' / '))
})

test('school ids are unique', () => {
  const ids = SCHOOLS_RAW.map(row => row.id)
  const seen = new Set(), dupes = new Set()
  for (const id of ids) { if (seen.has(id)) dupes.add(id); seen.add(id) }
  assert.deepEqual([...dupes], [], 'duplicate ids: ' + [...dupes].join(', '))
})

// Two rows may share a normalized name - the governorate's licensed tables and the Hadanty directory each list a
// nursery called «الهدى» or «المسلم الصغير», in different districts and at different addresses, and those are two
// nurseries, not one entered twice. The same holds inside the governorate's own tables, which list «حضانه الطفل
// السعيد» twice in 6 أكتوبر at two addresses. What is never true is the same name, district and address twice: that
// is one nursery entered twice. This replaces an older rule that forbade any shared name, which the two-source merge
// made false.
const normalizedDistrict = row => normalizedName(String(row.area || '').replace(/^الجيزة\s*·\s*/, ''))

test('no two rows describe the same school at the same address', () => {
  const byNameAndDistrict = new Map()
  for (const row of SCHOOLS_RAW) {
    const key = normalizedName(row.name) + ' @ ' + normalizedDistrict(row) + ' @ ' + normalizedName(row.address)
    if (!byNameAndDistrict.has(key)) byNameAndDistrict.set(key, [])
    byNameAndDistrict.get(key).push(row.id || '(no id)')
  }
  const pairs = [...byNameAndDistrict.entries()].filter(([, ids]) => ids.length > 1)
  assert.deepEqual(pairs, [], 'same school twice in one district: ' + JSON.stringify(pairs))
})

test('the visible directory only shows rows that carry an id', () => {
  assert.ok(SCHOOLS.length > 0, 'the directory is not empty')
  assert.deepEqual(SCHOOLS.filter(row => !String(row.id || '').trim()).map(row => row.name), [])
})
