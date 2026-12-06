import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES, PUBLIC_BUSES_DROPPED } from '../src/data/transit.js'

const norm = (v) => String(v || '').replace(/\s+/g, ' ').replace(/[–—]/g, '-').trim()

test('a dropped row is recorded verbatim with the row it duplicates', () => {
  assert.equal(PUBLIC_BUSES_DROPPED.total, PUBLIC_BUSES_DROPPED.entries.length)
  for (const entry of PUBLIC_BUSES_DROPPED.entries) {
    assert.equal(PUBLIC_BUSES.some((row) => row.id === entry.id), false, `${entry.id} is still a row`)
    const survivor = PUBLIC_BUSES.find((row) => row.id === entry.duplicateOf)
    assert.ok(survivor, `${entry.duplicateOf} is missing`)
    assert.equal(norm(survivor.route), norm(entry.route), 'the surviving row no longer prints the dropped corridor')
    assert.equal(survivor.type, entry.type)
    assert.equal(entry.identicalRoute, true)
    assert.ok(String(entry.reason || '').length > 20)
    // the dropped row keeps every field it had, so the drop reverses without a re-read
    for (const field of ['no', 'from', 'to', 'route', 'type', 'source', 'sourceCheckedAt', 'currentOperationConfirmed']) {
      assert.notEqual(entry[field], undefined, `${entry.id} lost ${field}`)
    }
  }
})

test('no district prints the same corridor twice under the same number', () => {
  const seen = new Map()
  for (const row of PUBLIC_BUSES) {
    const key = `${row.type}||${norm(row.no)}||${norm(row.route)}`
    assert.equal(seen.has(key), false, `${row.id} repeats ${seen.get(key)}`)
    seen.set(key, row.id)
  }
})
