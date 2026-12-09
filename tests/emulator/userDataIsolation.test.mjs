import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, deleteDoc, collection, getDocs } from 'firebase/firestore'

// What the user's own data is allowed to do, collection by collection.
//
// The sync layer writes five collections under users/{uid}: expenses (the manual log, the transit log
// and «مشاويري»), family (members, growth, labs, fevers, vitals), meds, khatma and budgets. This file
// covers the first two by name and the rule they share, plus the two community collections the app
// reads, and it asks the question that matters in each case: can the owner read and write their own,
// can anybody else, and does a refused write come back as permission-denied rather than as some
// quieter failure that leaves the client believing it wrote.
//
// Vault files are not here on purpose: the vault is an encrypted IndexedDB store on the device and has
// no Firestore collection at all, so there is no rule to test. See docs/RULES_TESTS.md.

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

const expense = (uid, extra = {}) => ({
  owner: uid, collection: 'expenses', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z',
  date: '2026-12-05', amount: 45, category: 'transport', sourceKey: 'rfq_expenses_v1', ...extra,
})
const vital = (uid, extra = {}) => ({
  owner: uid, collection: 'family', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z',
  type: 'bp', systolic: 118, diastolic: 76, sourceKey: 'rfq_fam_vitals', ...extra,
})
const trip = (uid, extra = {}) => ({
  owner: uid, collection: 'expenses', deleted: false, updatedAt: '2026-12-05T10:00:00.000Z',
  k: 'services:passport', name: 'جواز سفر', fee: 0, sourceKey: 'rfq_trips', ...extra,
})

test('the owner reads and writes their own expenses, trips and vitals documents', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-user-isolation', firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') },
  })
  try {
    const mine = google(env, 'isolation-owner')
    await assertSucceeds(setDoc(doc(mine, 'users/isolation-owner/expenses/e1'), expense('isolation-owner')))
    await assertSucceeds(setDoc(doc(mine, 'users/isolation-owner/expenses/t1'), trip('isolation-owner')))
    await assertSucceeds(setDoc(doc(mine, 'users/isolation-owner/family/v1'), vital('isolation-owner')))
    assert.equal((await assertSucceeds(getDoc(doc(mine, 'users/isolation-owner/family/v1')))).data().systolic, 118)
    assert.equal((await assertSucceeds(getDocs(collection(mine, 'users/isolation-owner/expenses')))).size, 2)

    // A tombstone is a write the owner may make: same document, bookkeeping fields only.
    await assertSucceeds(setDoc(doc(mine, 'users/isolation-owner/family/v1'), {
      owner: 'isolation-owner', collection: 'family', deleted: true,
      deletedAt: '2026-12-05T11:00:00.000Z', updatedAt: '2026-12-05T11:00:00.000Z', deviceId: 'dev-test',
    }))
  } finally { await env.cleanup() }
})

test('nobody else reaches them: a stranger, an anonymous session and a forged owner are all refused', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-user-isolation-strangers', firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') },
  })
  try {
    const owner = google(env, 'isolation-victim')
    await assertSucceeds(setDoc(doc(owner, 'users/isolation-victim/expenses/e1'), expense('isolation-victim')))
    const stranger = google(env, 'isolation-stranger')
    const anon = env.unauthenticatedContext().firestore()

    await denied(getDoc(doc(stranger, 'users/isolation-victim/expenses/e1')), 'a stranger reading the owner expenses')
    await denied(getDoc(doc(anon, 'users/isolation-victim/expenses/e1')), 'an anonymous session reading them')
    await denied(setDoc(doc(stranger, 'users/isolation-victim/expenses/e2'), expense('isolation-victim')), 'a stranger writing into the owner collection')
    await denied(setDoc(doc(stranger, 'users/isolation-victim/family/v2'), vital('isolation-victim')), 'a stranger writing a medical record')
    await denied(setDoc(doc(anon, 'users/isolation-anon/expenses/e1'), expense('isolation-anon')), 'an anonymous session writing under its own uid')
    // The document may not be filed under someone else's name, not even by its own owner.
    await denied(setDoc(doc(owner, 'users/isolation-victim/expenses/e3'), expense('isolation-stranger')), 'a document claiming another owner')
    // A collection outside the five the app syncs is refused, and a hard delete never happens.
    await denied(setDoc(doc(owner, 'users/isolation-victim/invoices/x1'), { ...expense('isolation-victim'), collection: 'invoices' }), 'an unlisted collection')
    await denied(deleteDoc(doc(owner, 'users/isolation-victim/expenses/e1')), 'a hard delete of a synced record')
  } finally { await env.cleanup() }
})

test('communityProfiles: a public get, a signed-in list, and no client writes at all', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-community-profiles', firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') },
  })
  try {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'communityProfiles', 'profile-owner'), { displayName: 'fixture', uid: 'profile-owner' })
    })
    const anon = env.unauthenticatedContext().firestore()
    const member = google(env, 'profile-member')
    // A profile is readable by anyone who has its id, and only by signed-in clients as a list.
    assert.equal((await assertSucceeds(getDoc(doc(anon, 'communityProfiles/profile-owner')))).data().displayName, 'fixture')
    await denied(getDocs(collection(anon, 'communityProfiles')), 'an anonymous list of profiles')
    await assertSucceeds(getDocs(collection(member, 'communityProfiles')))
    // The client never writes a profile, its owner included: the server does that.
    await denied(setDoc(doc(member, 'communityProfiles/profile-member'), { displayName: 'mine' }), 'a member writing their own profile')
    await denied(setDoc(doc(anon, 'communityProfiles/profile-anon'), { displayName: 'anon' }), 'an anonymous session writing a profile')
    await denied(setDoc(doc(member, 'communityProfiles/profile-owner'), { displayName: 'hijacked' }), 'a member writing someone else profile')
  } finally { await env.cleanup() }
})

test('communityPosts: active is readable, held is its author only, and no client writes at all', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'rafeeq-community-posts', firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') },
  })
  try {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'communityPosts', 'post-active'), { uid: 'post-author', status: 'active', title: 'fixture', body: 'body' })
      await setDoc(doc(c.firestore(), 'communityPosts', 'post-held'), { uid: 'post-author', status: 'hold', title: 'held', body: 'body' })
    })
    const reader = google(env, 'post-reader')
    const author = google(env, 'post-author')
    const anon = env.unauthenticatedContext().firestore()
    assert.equal((await assertSucceeds(getDoc(doc(reader, 'communityPosts/post-active')))).data().status, 'active')
    await denied(getDoc(doc(reader, 'communityPosts/post-held')), 'a reader opening a held post')
    assert.equal((await assertSucceeds(getDoc(doc(author, 'communityPosts/post-held')))).data().status, 'hold', 'the author may still see their own held post')
    await denied(getDoc(doc(anon, 'communityPosts/post-active')), 'an anonymous session reading a post')
    // Writes are server-only, so even the author is refused.
    await denied(setDoc(doc(author, 'communityPosts/post-new'), { uid: 'post-author', status: 'active', title: 'x', body: 'y' }), 'an author creating a post from the client')
    await denied(setDoc(doc(author, 'communityPosts/post-active'), { uid: 'post-author', status: 'deleted' }), 'an author deleting their own post from the client')
    await denied(deleteDoc(doc(author, 'communityPosts/post-active')), 'an author removing the document')
  } finally { await env.cleanup() }
})
