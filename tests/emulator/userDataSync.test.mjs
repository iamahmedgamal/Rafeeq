import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore'

// The emulator port comes from firebase-tools, so a run picks up whatever port it was given instead
// of assuming the one in firebase.json. A stale emulator on 8085 is then a local nuisance, not a
// failed test run.
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')

// The user's own records live at users/{uid}/{collection}/{doc}. These checks pin the four things
// the sync layer relies on: only the owner reaches them, an anonymous session does not, a document
// cannot claim another owner, and a delete is a tombstone rather than a removal.
const entry = (uid, extra = {}) => ({
  owner: uid, collection: 'expenses', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z',
  date: '2026-12-05', amount: 45, category: 'مواصلات', ...extra,
})

test('user data is owner only, anonymous refused, tombstones only', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-userdata-sync',
    firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') },
  })
  try {
    const mine = env.authenticatedContext('ahmed', { email: 'ahmed@example.test', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
    const other = env.authenticatedContext('stranger', { email: 'stranger@example.test', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
    const anon = env.unauthenticatedContext().firestore()

    await assertSucceeds(setDoc(doc(mine, 'users/ahmed/expenses/e1'), entry('ahmed')))
    await assertSucceeds(getDoc(doc(mine, 'users/ahmed/expenses/e1')))

    // nobody else reads or writes it, signed in or not
    await assertFails(getDoc(doc(other, 'users/ahmed/expenses/e1')))
    await assertFails(setDoc(doc(other, 'users/ahmed/expenses/e2'), entry('ahmed')))
    await assertFails(getDoc(doc(anon, 'users/ahmed/expenses/e1')))
    await assertFails(setDoc(doc(anon, 'users/anon/expenses/e1'), entry('anon')))

    // a document cannot be filed under someone else's name
    await assertFails(setDoc(doc(mine, 'users/ahmed/expenses/e3'), entry('stranger')))

    // a delete is a fact written to the document, never a removal
    await assertFails(deleteDoc(doc(mine, 'users/ahmed/expenses/e1')))
    await assertSucceeds(setDoc(doc(mine, 'users/ahmed/expenses/e1'), { deleted: true, deletedAt: '2026-12-05T11:00:00.000Z', updatedAt: '2026-12-05T11:00:00.000Z' }, { merge: true }))

    // the five known collections are the only ones under a user
    await assertSucceeds(setDoc(doc(mine, 'users/ahmed/khatma/k1'), { owner: 'ahmed', collection: 'khatma', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z', date: '2026-12-05' }))
    await assertFails(setDoc(doc(mine, 'users/ahmed/invoices/x1'), { owner: 'ahmed', collection: 'invoices', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z' }))
    await assertFails(setDoc(doc(mine, 'users/ahmed/expenses/e4'), { owner: 'ahmed', collection: 'expenses', deleted: 'no', updatedAt: '2026-12-05T10:00:00.000Z' }))
  } finally {
    await env.cleanup()
  }
})
