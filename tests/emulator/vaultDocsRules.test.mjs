import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore'

// The encrypted vault backup, collection by collection.
//
// The vault itself is an encrypted IndexedDB store on the device and stays there. This file covers the
// opt-in copy in the cloud: users/{uid}/vaultDocs, one document per vault entry, and
// users/{uid}/vaultLock, the single document that says how the key was derived. Both hold ciphertext
// only. The PIN never leaves the phone, so no document here carries a key, a title or any readable
// field, and the rule refuses a write that tries to add one.
//
// Why a block is needed at all: the {syncCollection} wildcard already lets the owner read anything
// under their own users/{uid}, so a sealed document would be readable through it even with no block.
// The block is what refuses the write shapes the app never sends (a readable field, a wrong id, a
// ciphertext over the ceiling) and what pins the lock to its one document id. Read comes from the
// wildcard; the block narrows nothing for a stranger, who is refused either way.

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')

// A refused write has to be refused for the right reason. permission-denied is the rule saying no; a
// different code means the request died somewhere else and the door was never actually tested.
async function denied(promise, what) {
  let failed = false
  try { await promise } catch (error) {
    failed = true
    const code = String(error?.code || '')
    assert.equal(code, 'permission-denied', `${what}: refused, but with ${code || error?.message} instead of permission-denied`)
  }
  assert.ok(failed, `${what}: the request was allowed`)
}

const google = (env, uid) => env.authenticatedContext(uid, {
  email: `${uid}@example.test`, email_verified: true, firebase: { sign_in_provider: 'google.com' },
}).firestore()

const rules = () => fs.readFileSync('firestore.rules', 'utf8')

// A row exactly as the phone stores it: an id, a createdAt, an updatedAt and one ciphertext box.
const sealedRow = (id, extra = {}) => ({
  id, createdAt: 1_700_000_000_000, updatedAt: '2026-12-05T10:00:00.000Z',
  enc: { iv: 'AAAAAAAAAAAAAAAA', ct: 'BBBBBBBBBBBBBBBBBBBBBBBB' }, ...extra,
})

// The lock: how the key was derived, plus a verifier the phone can check a PIN against. No key.
const lockDoc = (extra = {}) => ({
  salt: 'c2FsdA==', iterations: 310000, verifier: { iv: 'AAAAAAAAAAAAAAAA', ct: 'BBBBBBBBBBBBBBBBBBBBBBBB' }, ...extra,
})

test('the vault backup: the owner stores sealed rows, and nobody else reads or writes them', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-vault-rules', firestore: { host, port: Number(port), rules: rules() },
  })
  try {
    const mine = google(env, 'vault-owner'), other = google(env, 'vault-stranger')
    await assertSucceeds(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v1'), sealedRow('v1')))
    assert.equal((await assertSucceeds(getDoc(doc(mine, 'users/vault-owner/vaultDocs/v1')))).data().enc.ct, 'BBBBBBBBBBBBBBBBBBBBBBBB')

    await denied(getDoc(doc(other, 'users/vault-owner/vaultDocs/v1')), 'a stranger reading a sealed document')
    await denied(setDoc(doc(other, 'users/vault-owner/vaultDocs/v1'), sealedRow('v1')), 'a stranger writing one')
    const anon = env.unauthenticatedContext().firestore()
    await denied(setDoc(doc(anon, 'users/vault-owner/vaultDocs/v1'), sealedRow('v1')), 'an anonymous session writing one')

    // A readable field would put a title in the clear, so the shape rule refuses the whole write.
    await denied(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v2'), sealedRow('v2', { title: 'جوازي' })), 'a sealed document carrying a readable title')
    await denied(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v3'), sealedRow('v3', { enc: { iv: 'AAAAAAAAAAAAAAAA', ct: 'x'.repeat(1048001) } })), 'a ciphertext over the document ceiling')
    await denied(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v4'), sealedRow('v4', { id: 'some-other-id' })), 'an id that does not match its path')

    // A document saved before updatedAt existed has no time of its own, and the write has to be able to say
    // so instead of inventing one: an invented stamp outranks a real edit made on another phone. So the
    // field is optional, and when it is there it is still a short string and nothing else.
    const undated = sealedRow('v5')
    delete undated.updatedAt
    await assertSucceeds(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v5'), undated))
    assert.equal('updatedAt' in (await assertSucceeds(getDoc(doc(mine, 'users/vault-owner/vaultDocs/v5')))).data(), false, 'a document with no time of its own is stored without one')
    await denied(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v6'), sealedRow('v6', { updatedAt: 'x'.repeat(41) })), 'a time longer than forty characters')
    await denied(setDoc(doc(mine, 'users/vault-owner/vaultDocs/v7'), sealedRow('v7', { updatedAt: 1_700_000_000_000 })), 'a time that is not a string')

    // Deleting an entry in the vault has to reach the cloud copy, or a deleted document comes back on
    // the next device that restores.
    await assertSucceeds(deleteDoc(doc(mine, 'users/vault-owner/vaultDocs/v1')))
    assert.equal((await assertSucceeds(getDoc(doc(mine, 'users/vault-owner/vaultDocs/v1')))).exists(), false, 'deleting in the vault deletes the cloud copy')
  } finally { await env.cleanup() }
})

test('the vault lock: one owner-only document, and it carries no key of its own', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-vault-lock-rules', firestore: { host, port: Number(port), rules: rules() },
  })
  try {
    const mine = google(env, 'lock-owner'), other = google(env, 'lock-stranger')
    await assertSucceeds(setDoc(doc(mine, 'users/lock-owner/vaultLock/lock'), lockDoc()))
    assert.equal((await assertSucceeds(getDoc(doc(mine, 'users/lock-owner/vaultLock/lock')))).data().iterations, 310000)
    // The lock carries the moment the PIN changed, so a late flush cannot replace a newer lock. The field
    // is optional only for a build that predates it, and it is still a short string when it is there.
    await assertSucceeds(setDoc(doc(mine, 'users/lock-owner/vaultLock/lock'), lockDoc({ updatedAt: '2026-12-09T09:00:00.000Z' })))
    assert.equal((await assertSucceeds(getDoc(doc(mine, 'users/lock-owner/vaultLock/lock')))).data().updatedAt, '2026-12-09T09:00:00.000Z')
    await denied(setDoc(doc(mine, 'users/lock-owner/vaultLock/lock'), lockDoc({ updatedAt: 'x'.repeat(41) })), 'a lock time longer than forty characters')

    await denied(setDoc(doc(mine, 'users/lock-owner/vaultLock/other'), lockDoc()), 'a lock under any id but "lock"')
    await denied(setDoc(doc(mine, 'users/lock-owner/vaultLock/lock'), lockDoc({ pin: '482913' })), 'a lock that stores the PIN itself')
    await denied(getDoc(doc(other, 'users/lock-owner/vaultLock/lock')), 'a stranger reading the lock')
    await denied(setDoc(doc(other, 'users/lock-owner/vaultLock/lock'), lockDoc()), 'a stranger replacing the lock')
  } finally { await env.cleanup() }
})

// A delete has to reach the other phones. The cloud copy is removed, and a tombstone next door says which
// document is gone and when: without it every other phone kept a copy the person had been told was gone.
// It carries no content, and it only moves forward in time, so a late flush from a phone that deleted
// earlier cannot undo a later delete.
test('the vault tombstones: a delete reaches the other phones, and only forward in time', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-vault-deletes-rules', firestore: { host, port: Number(port), rules: rules() },
  })
  try {
    const mine = google(env, 'del-owner'), other = google(env, 'del-stranger')
    const stone = (id, deletedAt, extra = {}) => ({ id, deletedAt, ...extra })
    await assertSucceeds(setDoc(doc(mine, 'users/del-owner/vaultDeletes/v1'), stone('v1', '2026-12-05T10:00:00.000Z')))
    assert.equal((await assertSucceeds(getDoc(doc(mine, 'users/del-owner/vaultDeletes/v1')))).data().deletedAt, '2026-12-05T10:00:00.000Z')
    await assertSucceeds(setDoc(doc(mine, 'users/del-owner/vaultDeletes/v1'), stone('v1', '2026-12-06T10:00:00.000Z')))
    await denied(setDoc(doc(mine, 'users/del-owner/vaultDeletes/v1'), stone('v1', '2026-12-04T10:00:00.000Z')), 'a tombstone moved back in time')
    await denied(setDoc(doc(mine, 'users/del-owner/vaultDeletes/v2'), stone('v3', '2026-12-05T10:00:00.000Z')), 'a tombstone whose id is not its document id')
    await denied(setDoc(doc(mine, 'users/del-owner/vaultDeletes/v3'), stone('v3', '2026-12-05T10:00:00.000Z', { title: 'تحليل' })), 'a tombstone carrying a readable field')
    await denied(setDoc(doc(mine, 'users/del-owner/vaultDeletes/v4'), { id: 'v4' }), 'a tombstone with no time')
    await denied(getDoc(doc(other, 'users/del-owner/vaultDeletes/v1')), 'a stranger reading a tombstone')
    await denied(setDoc(doc(other, 'users/del-owner/vaultDeletes/v9'), stone('v9', '2026-12-05T10:00:00.000Z')), 'a stranger writing a tombstone')
  } finally { await env.cleanup() }
})
