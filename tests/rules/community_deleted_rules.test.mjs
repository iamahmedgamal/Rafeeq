// Run: npx firebase emulators:exec --only firestore --project demo-rafeeq "node --test tests/rules/community_deleted_rules.test.mjs"
// Synthetic fixtures only. Tests firestore.rules in this repo.
import test from 'node:test'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, collection, query, where, setDoc } from 'firebase/firestore'

const rules = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const env = await initializeTestEnvironment({ projectId: 'demo-rafeeq', firestore: { rules, host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(':')[1] || 8085) } })
const tok = (email) => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' } })
const user = env.authenticatedContext('u_reader', tok('reader@example.test')).firestore()
const author = env.authenticatedContext('u_author', tok('author@example.test')).firestore()
const staff = env.authenticatedContext('u_staff', tok('staff@example.test')).firestore()
const anon = env.authenticatedContext('u_anon', { firebase: { sign_in_provider: 'anonymous' } }).firestore()
const out = env.unauthenticatedContext().firestore()

await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore()
  await setDoc(doc(db, 'admins', 'staff@example.test'), { role: 'staff', perms: { community: true } })
  const posts = {
    legacy: { uid: 'u_author', title: 't', body: 'b' },
    active: { uid: 'u_author', status: 'active', body: 'b' },
    hold: { uid: 'u_author', status: 'hold', body: 'b' },
    deleted: { uid: 'u_author', status: 'deleted', body: 'b' },
    selfdel: { uid: 'u_author', status: 'deleted_by_user', deletedByUser: true, body: 'b' }
  }
  for (const [id, p] of Object.entries(posts)) await setDoc(doc(db, 'communityPosts', id), p)
  for (const parent of ['active', 'deleted']) {
    await setDoc(doc(db, 'communityPosts', parent, 'comments', 'c_legacy'), { uid: 'u_author', body: 'x' })
    await setDoc(doc(db, 'communityPosts', parent, 'comments', 'c_active'), { uid: 'u_author', status: 'active', body: 'x' })
    await setDoc(doc(db, 'communityPosts', parent, 'comments', 'c_deleted'), { uid: 'u_author', status: 'deleted', body: 'x' })
  }
})

const P = id => doc(user, 'communityPosts', id)
test('ordinary account: active posts readable; deleted, held and statusless posts not', async () => {
  await assertSucceeds(getDoc(doc(user, 'communityPosts', 'active')))
  await assertFails(getDoc(doc(user, 'communityPosts', 'legacy')))
  for (const id of ['hold', 'deleted', 'selfdel']) await assertFails(getDoc(P(id)))
})
test('author: sees own active and held; NOT own deleted or self-deleted', async () => {
  await assertSucceeds(getDoc(doc(author, 'communityPosts', 'active')))
  await assertSucceeds(getDoc(doc(author, 'communityPosts', 'hold')))
  await assertFails(getDoc(doc(author, 'communityPosts', 'deleted')))
  await assertFails(getDoc(doc(author, 'communityPosts', 'selfdel')))
})
test('community staff reads everything', async () => {
  for (const id of ['active', 'legacy', 'hold', 'deleted', 'selfdel']) await assertSucceeds(getDoc(doc(staff, 'communityPosts', id)))
  await assertSucceeds(getDoc(doc(staff, 'communityPosts', 'deleted', 'comments', 'c_active')))
})
test('anonymous and signed-out sessions read nothing', async () => {
  await assertFails(getDoc(doc(anon, 'communityPosts', 'active')))
  await assertFails(getDoc(doc(out, 'communityPosts', 'active')))
})
test('comments: active readable only under an active parent; deleted, statusless, or under a deleted parent are not', async () => {
  await assertFails(getDoc(doc(user, 'communityPosts', 'active', 'comments', 'c_legacy')))
  await assertSucceeds(getDoc(doc(user, 'communityPosts', 'active', 'comments', 'c_active')))
  await assertFails(getDoc(doc(user, 'communityPosts', 'active', 'comments', 'c_deleted')))
  for (const c of ['c_legacy', 'c_active', 'c_deleted']) await assertFails(getDoc(doc(user, 'communityPosts', 'deleted', 'comments', c)))
})
test('posts: feed query (status == active) works; unfiltered queries are denied', async () => {
  await assertSucceeds(getDocs(query(collection(user, 'communityPosts'), where('status', '==', 'active'))))
  await assertFails(getDocs(query(collection(user, 'communityPosts'), where('uid', '==', 'u_author'))))
  await assertFails(getDocs(collection(user, 'communityPosts')))
  await assertSucceeds(getDocs(query(collection(staff, 'communityPosts'), where('uid', '==', 'u_author'))))
  await assertSucceeds(getDocs(collection(staff, 'communityPosts')))
})
test('comments: filtered query works under an active parent; unfiltered query is denied', async () => {
  await assertSucceeds(getDocs(query(collection(user, 'communityPosts', 'active', 'comments'), where('status', '==', 'active'))))
  await assertFails(getDocs(collection(user, 'communityPosts', 'active', 'comments')))
  await assertFails(getDocs(query(collection(user, 'communityPosts', 'deleted', 'comments'), where('status', '==', 'active'))))
  await assertSucceeds(getDocs(collection(staff, 'communityPosts', 'deleted', 'comments')))
})
test('writes stay closed for everyone', async () => {
  await assertFails(setDoc(doc(author, 'communityPosts', 'x1'), { uid: 'u_author', status: 'active' }))
  await assertFails(setDoc(doc(staff, 'communityPosts', 'x2'), { status: 'active' }))
})
test.after(async () => { await env.cleanup() })
