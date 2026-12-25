// Staging a radar row must leave a trace.
//
// 25 Dec 2026: this was the only writer on the dashboard's radar screen that used a bare addDoc - no `auditLog` row and
// no expected-version check - while every writer beside it (publish, delete, decision, rollback) commits an audit entry
// in the same transaction. «مفيش كاتب بلا أثر» (the owner's rule) is exactly what that one broke.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/AdminRadar.jsx', import.meta.url), 'utf8')

test('staging a row is a transaction that writes its audit entry with it', () => {
  const at = src.indexOf('const stageItemsToQueue')
  assert.ok(at > -1)
  const body = src.slice(at, at + 2400)
  assert.doesNotMatch(body, /addDoc\(collection\(db, 'radarQueue'\)/, 'the raw write is back')
  assert.match(body, /runTransaction\(db/)
  assert.match(body, /auditRef = doc\(collection\(db, 'auditLog'\)\)/)
  assert.match(body, /action: 'radar_queue_stage'/)
  assert.match(body, /transaction\.set\(auditRef,/)
  // The expected-version half: the row must not already exist when the commit runs.
  assert.match(body, /const fresh = await transaction\.get\(ref\)/)
  assert.match(body, /if \(fresh\.exists\(\)\) throw/)
})
