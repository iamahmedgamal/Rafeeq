// The one place a write can enter Firestore from this console, so a preview cannot write to real people's records.
//
// Why a shim and not a check at each call site: there are 21 direct writes today and every new screen adds another.
// A rule that depends on remembering is a rule that will be forgotten once, and once is enough to approve a real
// payment request from a preview. The alias in vite.config points every `firebase/firestore` import here, so a new
// screen that knows nothing about the guard still goes through it.
//
// Reads are untouched. `export *` re-exports the whole SDK, so nothing else in the app changes shape; the explicit
// exports below shadow the write functions, and an explicit export wins over a star export.
//
// The two places a guard usually leaks are covered: the object a transaction hands its callback, and the batch
// object. Both have their own set/update/delete, and both are wrapped here.
import * as sdk from 'firebase/firestore'
import { assertWritable } from './previewReadonly.js'

export * from 'firebase/firestore'

// Writes that take a document reference or a collection reference.
export function setDoc(...args) { assertWritable(); return sdk.setDoc(...args) }
export function updateDoc(...args) { assertWritable(); return sdk.updateDoc(...args) }
export function addDoc(...args) { assertWritable(); return sdk.addDoc(...args) }
export function deleteDoc(...args) { assertWritable(); return sdk.deleteDoc(...args) }
export function deleteField(...args) { return sdk.deleteField(...args) }
export function executeQuery(...args) { return sdk.executeQuery(...args) }

// A transaction's write handle: set, update and delete all write. get is a read and passes through untouched.
export function guardTransaction(transaction) {
  if (!transaction || typeof transaction !== 'object') return transaction
  const wrapped = Object.create(transaction)
  for (const method of ['set', 'update', 'delete']) {
    if (typeof transaction[method] !== 'function') continue
    wrapped[method] = (...args) => { assertWritable(); return transaction[method](...args) }
  }
  return wrapped
}

export function runTransaction(database, updateFunction, options) {
  assertWritable()
  return sdk.runTransaction(database, transaction => updateFunction(guardTransaction(transaction)), options)
}

// A batch writes the same way, and only on commit. Both ends are guarded: creating one in a read-only build is
// already wrong, and committing one must not be a way around the check.
export function guardBatch(batch) {
  if (!batch || typeof batch !== 'object') return batch
  const wrapped = Object.create(batch)
  for (const method of ['set', 'update', 'delete']) {
    if (typeof batch[method] !== 'function') continue
    wrapped[method] = (...args) => { assertWritable(); return batch[method](...args) }
  }
  if (typeof batch.commit === 'function') wrapped.commit = (...args) => { assertWritable(); return batch.commit(...args) }
  return wrapped
}

export function writeBatch(...args) { assertWritable(); return guardBatch(sdk.writeBatch(...args)) }
