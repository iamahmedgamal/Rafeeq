// The publish counted the collection, then read it. Two reads, a moment apart, and the read is capped.
//
// A collection that crosses PACK_ROW_CAP between the two is read up to the cap only: the rows in hand are a
// slice of the collection that looks whole, which is the truncated pack the cap exists to prevent. The gate
// refuses when the read is not the thing that was counted, and the publish says to run it again.

import test from 'node:test'
import assert from 'node:assert/strict'
import { packReadGate, PACK_COLLECTIONS } from '../server/_packs.js'

const counts = (n) => Object.fromEntries(PACK_COLLECTIONS.map(name => [name, n]))
const read = (n) => Object.fromEntries(PACK_COLLECTIONS.map(name => [name, n]))

test('a read that matches the count passes', () => {
  assert.deepEqual(packReadGate(counts(600), read(600)), { ok: true, changed: [] })
  assert.deepEqual(packReadGate(counts(0), read(0)), { ok: true, changed: [] })
})

test('a collection that grew between the count and the read is refused', () => {
  const gate = packReadGate(counts(12), { ...read(12), transitData: 13 })
  assert.equal(gate.ok, false)
  assert.deepEqual(gate.changed, [{ name: 'transitData', counted: 12, read: 13 }])
})

test('a collection that shrank is refused too: the rows in hand are not the ones counted', () => {
  const gate = packReadGate(counts(40), { ...read(40), services: 39 })
  assert.equal(gate.ok, false)
  assert.deepEqual(gate.changed, [{ name: 'services', counted: 40, read: 39 }])
})

test('a count that was never taken does not block the read', () => {
  // Without countCollection the publish path never counts, and this gate must not invent a count to compare to.
  assert.deepEqual(packReadGate({}, read(600)), { ok: true, changed: [] })
  assert.deepEqual(packReadGate({ services: 5 }, { services: 5 }), { ok: true, changed: [] })
})

test('the publish refuses with 409 and names the class that moved', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(new URL('../server/_packs.js', import.meta.url), 'utf8')
  const at = source.indexOf('const readGate = packReadGate(')
  assert.notEqual(at, -1, 'the publish path gates the read against the count')
  const body = source.slice(at, at + 400)
  assert.match(body, /if \(!readGate\.ok\) return res\.status\(409\)/, 'a mismatch refuses the publish')
  assert.match(body, /changed: readGate\.changed/, 'and says which class moved and by how much')
})
