// Two holes the independent review found in the rules, each written as a test that fails on the rules as they were
// (22 Dec 2026). Run:
//   npx firebase emulators:exec --only firestore --project demo-rafeeq "node --test tests/rules/signInAndFirstSeen20261222.test.mjs"
//
// 1. signedIn() was the only gate on the shared collections, and it accepts a password account that never verified
//    its address - which anyone can mint by the dozen. The queue, the reports and the public transit collections were
//    therefore open to a script. realUser() closes that for shared-data writes and leaves the owner-only sync lanes
//    on signedIn(), where requiring verification would lock out accounts that already exist.
// 2. firstSeen is the field the dashboard counts a user by. A write that simply omitted it passed the first clause of
//    firstSeenHeld() and dropped the field, so the next write could claim any join date.
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import fs from 'node:fs'
import test, { after } from 'node:test'

const rules = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const env = await initializeTestEnvironment({
  projectId: 'demo-rafeeq',
  firestore: { rules, host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_PORT || 8085) }
})

// A fresh client per test: a shared one is torn down with the first rejected write and the next test then fails with
// "The client has already been terminated" instead of its own verdict.
const minted = () => env.authenticatedContext('u_minted', {
  email: 'minted@example.test',
  email_verified: false,
  firebase: { sign_in_provider: 'password' }
}).firestore()
const real = () => env.authenticatedContext('u_real', {
  email: 'real@example.test',
  email_verified: true,
  firebase: { sign_in_provider: 'google.com' }
}).firestore()

const suggestion = (uid) => ({
  uid,
  type: 'general',
  status: 'pending',
  text: 'خط مترو مش موجود في الدليل',
  target: { kind: 'route', label: 'خط 6' },
  payload: { question: 'خط 6 بيروح فين؟' },
  createdAt: serverTimestamp()
})

test('an unverified password account cannot file into the review queue', async () => {
  await assertFails(setDoc(doc(minted(), 'suggestions', 'minted_1'), suggestion('u_minted')))
})

test('a verified account still can', async () => {
  await assertSucceeds(setDoc(doc(real(), 'suggestions', 'real_1'), suggestion('u_real')))
})

test('an unverified password account cannot file a report either', async () => {
  await assertFails(setDoc(doc(minted(), 'userReports', 'r_minted'), {
    reporterUid: 'u_minted', postId: 'p1', commentId: '', reason: 'spam', status: 'open', createdAt: new Date()
  }))
})

test('a user document cannot lose its firstSeen', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'users', 'u_real'), { firstSeen: '2026-12-01T00:00:00.000Z', lastSeen: new Date() })
  })
  // A plain set without the field used to pass the first clause and delete it, which reset the join date.
  await assertFails(setDoc(doc(real(), 'users', 'u_real'), { email: 'real@example.test', provider: 'google.com' }))
  // And it cannot be moved to another day.
  await assertFails(setDoc(doc(real(), 'users', 'u_real'), {
    email: 'real@example.test', provider: 'google.com', firstSeen: '2026-01-01T00:00:00.000Z'
  }))
  // The app's own write - merge, with the stored value sent back - still lands.
  await assertSucceeds(setDoc(doc(real(), 'users', 'u_real'), {
    email: 'real@example.test', provider: 'google.com', firstSeen: '2026-12-01T00:00:00.000Z'
  }, { merge: true }))
})

// The environment is torn down after the last test, not at the end of the file: top-level code runs before the tests
// do, so awaiting cleanup here destroyed it while the tests were still queued.
after(async () => { await env.cleanup() })
