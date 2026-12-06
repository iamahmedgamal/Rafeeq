import test from 'node:test'
import assert from 'node:assert/strict'
import { documentIdFor } from '../src/utils/userSync.js'
import { stripDocumentFields } from '../src/utils/userRestore.js'

// A saved trip is { k, svc, name, v, fee } with no id of its own, and k is what the app compares
// trips by. These four assertions are the contract for giving a trip a stable document.

test('the same trip at two fees is one document', () => {
  const a = documentIdFor('expenses', { k: 'svc_12:v_3', svc: 'passport', fee: 250 })
  const b = documentIdFor('expenses', { k: 'svc_12:v_3', svc: 'passport', fee: 300 })
  assert.equal(a, b)
  assert.equal(a, 'expenses_svc_12_v_3')
})

test('two different trips are two documents', () => {
  const a = documentIdFor('expenses', { k: 'svc_12:v_3', fee: 250 })
  const b = documentIdFor('expenses', { k: 'svc_12:v_4', fee: 250 })
  assert.notEqual(a, b)
})

test('a trip with no k keeps a fingerprint id, stable and distinct', () => {
  const a = documentIdFor('expenses', { svc: 'passport', name: 'تجديد', fee: 250 })
  const b = documentIdFor('expenses', { svc: 'passport', name: 'تجديد', fee: 250 })
  const c = documentIdFor('expenses', { svc: 'passport', name: 'تجديد', fee: 300 })
  assert.match(a, /^expenses_fp_[0-9a-f]{8}$/)
  assert.equal(a, b)
  assert.notEqual(a, c)
})

test('a trip round-trips with no id field added', () => {
  const trip = { k: 'svc_12:v_3', svc: 'passport', name: 'تجديد', v: 'عادي', fee: 250 }
  const down = stripDocumentFields('expenses', { ...trip, id: 'expenses_svc_12_v_3' })
  assert.deepEqual(down, trip)
})
