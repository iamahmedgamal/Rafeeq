// The suggestion queue's rules, run against the emulator: what a person may send, what they may read back, and what
// only the server may write. Run with `npm run test:rules`.
import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, deleteDoc, updateDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')
const env = await initializeTestEnvironment({
  projectId: 'rafeeq-rules-test',
  firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8'), host, port: Number(port) }
})
await env.clearFirestore()

const anonCtx = uid => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore()
const googleCtx = (uid, email = `${uid}@gmail.com`) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
const a1 = googleCtx('author1')
const a2 = googleCtx('author2')
const anon = anonCtx('anon1')
const reviewer = googleCtx('reviewer1', 'reviewer@rafeeq.test')
const plainStaff = googleCtx('plain1', 'plain@rafeeq.test')
const unauth = env.unauthenticatedContext().firestore()

// A reviewer is a staff record that holds the catalog permission — the same one the transit queue asks for.
await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore()
  await setDoc(doc(d, 'admins', 'reviewer@rafeeq.test'), { role: 'admin', perms: { catalog: true } })
  await setDoc(doc(d, 'admins', 'plain@rafeeq.test'), { role: 'admin', perms: { tickets: true } })
})

const row = (uid, over = {}) => ({
  type: 'product',
  text: 'جبنة رومي الأسرة مش موجودة في الدليل.',
  target: { kind: 'product', id: '6223000758565', label: 'جبنة رومي الأسرة' },
  payload: { gtin: '6223000758565', name: 'جبنة رومي الأسرة' },
  uid,
  status: 'pending',
  createdAt: serverTimestamp(),
  ...over
})
const idFor = (uid, suffix = '') => `${uid}_20802_product_product_g6223000758565${suffix}`

test('a signed-in person can send a suggestion', async () => {
  await assertSucceeds(setDoc(doc(a1, 'suggestions', idFor('author1')), row('author1')))
})

test('an anonymous session cannot: the queue only takes real accounts', async () => {
  await assertFails(setDoc(doc(anon, 'suggestions', idFor('anon1')), row('anon1')))
})

test('a signed-out visitor cannot', async () => {
  await assertFails(setDoc(doc(unauth, 'suggestions', idFor('nobody')), row('nobody')))
})

test('nobody can send a suggestion in someone else’s name', async () => {
  await assertFails(setDoc(doc(a2, 'suggestions', idFor('author1', 'x')), row('author1')))
})

test('a suggestion cannot arrive already reviewed', async () => {
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'accepted')), row('author1', { status: 'accepted' })))
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'rejected')), row('author1', { status: 'rejected' })))
})

test('a suggestion cannot carry a decision, a source or points', async () => {
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'review')), row('author1', { review: { decision: 'accepted', source: 'https://x' } })))
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'points')), row('author1', { points: { awarded: 500 } })))
})

test('the fields are bounded: an unknown kind, a short text or an unknown field is refused', async () => {
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'kind')), row('author1', { type: 'anything' })))
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'short')), row('author1', { text: 'خ' })))
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'target')), row('author1', { target: { kind: 'whatever' } })))
  await assertFails(setDoc(doc(a1, 'suggestions', idFor('author1', 'extra')), row('author1', { secret: 'x' })))
})

test('the author reads their own suggestion, and only their own', async () => {
  await assertSucceeds(getDoc(doc(a1, 'suggestions', idFor('author1'))))
  await assertFails(getDoc(doc(a2, 'suggestions', idFor('author1'))))
  await assertSucceeds(getDocs(query(collection(a1, 'suggestions'), where('uid', '==', 'author1'))))
  await assertFails(getDocs(query(collection(a2, 'suggestions'), where('uid', '==', 'author1'))))
})

test('a reviewer reads the queue, and a staff record without the permission does not', async () => {
  await assertSucceeds(getDoc(doc(reviewer, 'suggestions', idFor('author1'))))
  await assertSucceeds(getDocs(query(collection(reviewer, 'suggestions'), where('status', '==', 'pending'))))
  await assertFails(getDoc(doc(plainStaff, 'suggestions', idFor('author1'))))
})

test('the author cannot rewrite or delete what they sent, and a reviewer cannot either', async () => {
  await assertFails(updateDoc(doc(a1, 'suggestions', idFor('author1')), { text: 'كلام تاني' }))
  await assertFails(updateDoc(doc(a1, 'suggestions', idFor('author1')), { status: 'accepted' }))
  await assertFails(deleteDoc(doc(a1, 'suggestions', idFor('author1'))))
  await assertFails(updateDoc(doc(reviewer, 'suggestions', idFor('author1')), { status: 'accepted' }))
  await assertFails(deleteDoc(doc(reviewer, 'suggestions', idFor('author1'))))
})

test('the decision is the server’s: the same write lands with the rules off, which is how /api/suggestions writes it', async () => {
  await env.withSecurityRulesDisabled(async c => {
    await updateDoc(doc(c.firestore(), 'suggestions', idFor('author1')), { status: 'accepted', review: { decision: 'accepted', by: 'reviewer@rafeeq.test', source: 'https://example.test/doc' }, points: { awarded: 20, ledgerId: 'author1_suggestion_x' } })
  })
  const snap = await getDoc(doc(reviewer, 'suggestions', idFor('author1')))
  assert.equal(snap.data().status, 'accepted')
  assert.equal(snap.data().points.awarded, 20)
})

test('barcode misses stay create-only for the app and readable by the catalog reviewers', async () => {
  const miss = { gtin: '6221007007050', name: 'شاي العروسة', ts: serverTimestamp() }
  await assertSucceeds(setDoc(doc(a1, 'barcodeMisses', 'abc123'), miss))
  await assertFails(setDoc(doc(anon, 'barcodeMisses', 'anonmiss'), miss))
  await assertSucceeds(getDoc(doc(reviewer, 'barcodeMisses', 'abc123')))
  await assertFails(updateDoc(doc(a1, 'barcodeMisses', 'abc123'), { count: 99 }))
})

// The environment was opened and never closed, so the process stayed alive after the last test: the file looked
// hung, it was only waiting on its own open connection.
test.after(async () => { await env.cleanup() })
