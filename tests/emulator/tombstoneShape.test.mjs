import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { tombstoneEntry, tombstoneDocument, TOMBSTONE_FIELDS } from '../../src/utils/userSyncStore.js'
import { documentIdFor } from '../../src/utils/userSync.js'

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')

// A delete has to take the record's fields with it.
//
// Written with merge:true the tombstone used to keep the name, the amount, the phone number and the
// lab result: the app drew the row as gone while every one of those fields stayed readable in
// Firestore, on a collection that holds medical records. The writer now replaces the document, and
// this test drives that writer against the emulator and pins what actually lands.
const AT = '2026-12-05T11:00:00.000Z'
const UID = 'shape-owner'
const RECORD = {
  owner: UID, collection: 'meds', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z',
  name: 'أموكسيسيلين', dose: '500 مجم', phone: '+201000000000', labResult: 'HbA1c 6.1', note: 'خاص',
}
const RECORD_FIELDS = ['name', 'dose', 'phone', 'labResult', 'note']

test('a tombstone replaces the record instead of merging into it, and the merge this replaced keeps it', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-tombstone-shape',
    firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') },
  })
  try {
    const mine = env.authenticatedContext(UID, { email: `${UID}@example.test`, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
    const id = documentIdFor('meds', RECORD)
    const path = `users/${UID}/meds/${id}`
    await assertSucceeds(setDoc(doc(mine, path), RECORD))

    // The real writer, with the real document id it derives from the record.
    const written = await assertSucceeds(tombstoneEntry({
      db: mine, uid: UID, collection: 'meds', entry: RECORD, deviceId: 'dev-shape', now: AT, api: { doc, setDoc },
    }))
    assert.equal(written.ok, true)

    const after = (await assertSucceeds(getDoc(doc(mine, path)))).data()
    assert.deepEqual(Object.keys(after).sort(), [...TOMBSTONE_FIELDS].sort(), 'only the bookkeeping fields survive the delete')
    for (const field of RECORD_FIELDS) {
      assert.equal(after[field], undefined, `${field} must be gone with the record, not left in the account`)
    }
    assert.deepEqual(after, tombstoneDocument({ uid: UID, collection: 'meds', deviceId: 'dev-shape', now: AT }))

    // The control: the same record, deleted the old way. It keeps every field, which is why the test
    // above asserts the exact key set rather than only that deleted is true.
    const mergePath = `users/${UID}/meds/${documentIdFor('meds', { ...RECORD, name: 'باراسيتامول' })}`
    await assertSucceeds(setDoc(doc(mine, mergePath), { ...RECORD, name: 'باراسيتامول' }))
    await assertSucceeds(setDoc(doc(mine, mergePath), { deleted: true, deletedAt: AT, updatedAt: AT }, { merge: true }))
    const merged = (await assertSucceeds(getDoc(doc(mine, mergePath)))).data()
    assert.equal(merged.name, 'باراسيتامول', 'a merge tombstone leaves the record readable: that is the defect this test guards')
    assert.equal(merged.labResult, 'HbA1c 6.1', 'and the medical field with it')
  } finally {
    await env.cleanup()
  }
})
