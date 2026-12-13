import test from 'node:test'
import assert from 'node:assert/strict'
import * as guard from '../src/firestoreGuard.js'
import { PREVIEW_READONLY_MESSAGE } from '../src/previewReadonly.js'

// In a node test there is no window, so the guard reads as read-only: that is the preview case, which is the one
// worth testing. The production case is covered by writesAllowed() in previewReadonly.test.mjs.

test('every write function refuses with the guard sentence', () => {
  for (const name of ['setDoc', 'updateDoc', 'addDoc', 'deleteDoc', 'runTransaction', 'writeBatch']) {
    assert.equal(typeof guard[name], 'function', name + ' is exported')
    assert.throws(() => guard[name]({}, () => {}), error => {
      assert.equal(error.message, PREVIEW_READONLY_MESSAGE)
      assert.equal(error.code, 'preview_readonly')
      return true
    }, name + ' must refuse')
  }
})

test('a transaction callback never runs in a read-only build', () => {
  let called = false
  assert.throws(() => guard.runTransaction({}, () => { called = true }))
  assert.equal(called, false)
})

test('reads are untouched: the SDK still exports them', () => {
  for (const name of ['getDoc', 'getDocs', 'getDocFromServer', 'onSnapshot', 'query', 'where', 'doc', 'collection', 'Timestamp']) {
    assert.ok(guard[name], name + ' is re-exported')
  }
  assert.equal(typeof guard.getDoc, 'function')
})

test('a transaction handle writes through the guard, not around it', () => {
  const writes = []
  const handle = { set: () => writes.push('set'), update: () => writes.push('update'), delete: () => writes.push('delete'), get: () => 'read' }
  const wrapped = guard.guardTransaction(handle)
  for (const method of ['set', 'update', 'delete']) {
    assert.throws(() => wrapped[method]('x'), error => error.code === 'preview_readonly')
  }
  assert.equal(writes.length, 0)
  assert.equal(wrapped.get('x'), 'read')
})

test('a batch handle writes through the guard, and so does commit', () => {
  const writes = []
  const batch = { set: () => writes.push('set'), update: () => writes.push('update'), delete: () => writes.push('delete'), commit: () => writes.push('commit') }
  const wrapped = guard.guardBatch(batch)
  for (const method of ['set', 'update', 'delete', 'commit']) {
    assert.throws(() => wrapped[method]('x'), error => error.code === 'preview_readonly')
  }
  assert.equal(writes.length, 0)
})
