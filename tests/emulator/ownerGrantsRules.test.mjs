import assert from 'node:assert/strict'
// Owner grants in the rules: a granted owner gets owner authority, a revoked one loses it on the next request,
// the three root addresses never cost a read, and no client writes the grant or the audit trail.
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, getDocs, collection, deleteDoc, updateDoc } from 'firebase/firestore'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')
const env = await initializeTestEnvironment({
  projectId: 'rafeeq-rules-test',
  firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8'), host, port: Number(port) }
})
await env.clearFirestore()

const ROOT_OWNER = 'iamahmedgamal.ag@gmail.com'
const GRANTED = 'granted.owner@example.test'
const REVOKED = 'revoked.owner@example.test'
const STRANGER = 'stranger@example.test'
const googleCtx = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
const as = (email) => googleCtx(email.replace(/[^a-z0-9]/gi, ''), email)

await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore()
  await setDoc(doc(d, 'ownerGrants', GRANTED), { email: GRANTED, active: true, grantedAt: '2026-12-16T12:00:00.000Z', grantedBy: ROOT_OWNER })
  await setDoc(doc(d, 'ownerGrants', REVOKED), { email: REVOKED, active: false, grantedAt: '2026-12-01T12:00:00.000Z', grantedBy: ROOT_OWNER, revokedAt: '2026-12-10T12:00:00.000Z', revokedBy: ROOT_OWNER })
  await setDoc(doc(d, 'admins', 'staffer@example.test'), { role: 'admin', perms: { tickets: true } })
  await setDoc(doc(d, 'ownerAudit', 'event1'), { action: 'owner_grant', email: GRANTED, by: ROOT_OWNER, at: '2026-12-16T12:00:00.000Z' })
})

test('a root owner passes with no grant row of their own, so the check costs no read', async () => {
  const own = await getDoc(doc(as(ROOT_OWNER), 'ownerGrants', ROOT_OWNER))
  assert.equal(own.exists(), false)
  await assertSucceeds(getDocs(collection(as(ROOT_OWNER), 'admins')))
})

test('a granted owner holds owner authority and a revoked one holds nothing', async () => {
  await assertSucceeds(getDocs(collection(as(GRANTED), 'admins')))
  await assertSucceeds(getDoc(doc(as(GRANTED), 'ownerGrants', GRANTED)))
  await assertFails(getDocs(collection(as(REVOKED), 'admins')))
  await assertFails(getDocs(collection(as(STRANGER), 'admins')))
})

test('the revocation is an event: the row is still readable and still says inactive', async () => {
  const snapshot = await getDoc(doc(env.authenticatedContext('revoked', { email: REVOKED, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore(), 'ownerGrants', REVOKED))
  assert.equal(snapshot.exists(), true)
  assert.equal(snapshot.data().active, false)
  assert.equal(snapshot.data().revokedBy, ROOT_OWNER)
})

test('a granted owner manages staff like a root owner, and no owner is ever given a staff row', async () => {
  await assertSucceeds(setDoc(doc(as(GRANTED), 'admins', 'new.staffer@example.test'), { role: 'admin', perms: { tickets: true } }))
  await assertFails(setDoc(doc(as(GRANTED), 'admins', GRANTED), { role: 'admin', perms: { tickets: true } }))
  await assertFails(setDoc(doc(as(GRANTED), 'admins', ROOT_OWNER), { role: 'admin', perms: { tickets: true } }))
})

test('no client writes a grant or the audit trail, and no client deletes one', async () => {
  for (const email of [ROOT_OWNER, GRANTED]) {
    const db = as(email)
    await assertFails(setDoc(doc(db, 'ownerGrants', 'brand.new@example.test'), { active: true, grantedBy: email }))
    await assertFails(updateDoc(doc(db, 'ownerGrants', GRANTED), { active: false }))
    await assertFails(deleteDoc(doc(db, 'ownerGrants', GRANTED)))
    await assertFails(setDoc(doc(db, 'ownerAudit', 'forged'), { action: 'owner_grant', email: 'x@example.test', by: email }))
  }
})

test('the audit trail is readable by owners only', async () => {
  await assertSucceeds(getDocs(collection(as(ROOT_OWNER), 'ownerAudit')))
  await assertSucceeds(getDocs(collection(as(GRANTED), 'ownerAudit')))
  await assertFails(getDocs(collection(as(STRANGER), 'ownerAudit')))
  await assertFails(getDocs(collection(as(REVOKED), 'ownerAudit')))
})

test('a revoked owner who tries to grant is refused and leaves no row behind', async () => {
  const db = as(REVOKED)
  const target = 'fresh.grant@example.test'
  await assertFails(setDoc(doc(db, 'ownerGrants', target), { email: target, active: true, grantedAt: '2026-12-16T12:00:00.000Z', grantedBy: REVOKED }))
  await assertFails(setDoc(doc(db, 'ownerAudit', 'revoked-attempt'), { action: 'owner_grant', email: target, by: REVOKED }))
  // Nothing was written: the refusal is not a silent partial write.
  let grant = null
  let audit = null
  await env.withSecurityRulesDisabled(async c => {
    const admin = c.firestore()
    grant = await getDoc(doc(admin, 'ownerGrants', target))
    audit = await getDoc(doc(admin, 'ownerAudit', 'revoked-attempt'))
  })
  assert.equal(grant.exists(), false)
  assert.equal(audit.exists(), false)
})

test.after(async () => { await env.cleanup() })
