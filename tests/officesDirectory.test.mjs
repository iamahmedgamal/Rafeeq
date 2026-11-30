import test from 'node:test'
import assert from 'node:assert/strict'
import { OFFICES_DIRECTORY as R } from '../src/data/officesDirectory.js'
import { OFFICE_CATS_BY_SERVICE, HIDDEN_OFFICE_CATS } from '../src/utils/officeCats.js'
import { BUILTIN } from '../src/data/services.js'

test('offices directory: unique ids, no coordinates, every row has a dated or official source', () => {
  assert.equal(new Set(R.map(r => r.id)).size, R.length)
  for (const r of R) {
    assert.ok(r.name && r.group, r.id)
    assert.ok(!('lat' in r) && !('lng' in r), r.id)
    assert.ok(r.sources.length >= 1 && r.sources.every(s => /^https:\/\//.test(s.url)), r.id)
    assert.ok(r.official ? r.sources.some(s => /^official:/.test(s.kind)) : r.sources.length >= 2, r.id)
  }
})

test('offices directory: no single-source or pre-2024 unofficial rows', () => {
  for (const r of R.filter(x => !x.official)) {
    const year = Math.max(0, ...r.sources.map(s => (/^\d{4}/.test(s.checkedAt) ? +s.checkedAt.slice(0, 4) : 0)))
    assert.ok(year >= 2024, r.id)
  }
})

test('offices directory: all 323 official tax districts, and service ids map to real services', () => {
  assert.equal(R.filter(r => r.cat === 'tax').length, 323)
  const ids = new Set(BUILTIN.map(s => s.id))
  for (const id of Object.keys(OFFICE_CATS_BY_SERVICE)) assert.ok(ids.has(id), id)
  assert.ok(!R.some(r => r.id === 'office-272'))
})

test('offices directory: every shown non-official row has two sources, both dated 2024 or later; civil and courts stay hidden; no civil hours', () => {
  for (const r of R.filter(x => !x.official && !x.hidden && !HIDDEN_OFFICE_CATS.includes(x.cat))) {
    assert.ok(r.sources.length >= 2, r.id)
    for (const s of r.sources) assert.ok(/^\d{4}/.test(s.checkedAt) && +s.checkedAt.slice(0, 4) >= 2024, r.id + ' ' + s.url)
  }
  assert.deepEqual([...HIDDEN_OFFICE_CATS].sort(), ['courts'])
  assert.ok(R.filter(r => r.cat === 'civil' && !r.hidden).every(r => r.official))
  assert.equal(R.filter(r => r.cat === 'civil' && !r.hidden).length, 25)
  assert.ok(R.filter(r => r.cat === 'civil' && r.hidden).every(r => !r.hours))
})
