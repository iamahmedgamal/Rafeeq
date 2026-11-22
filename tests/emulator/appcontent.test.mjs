import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { upsertContentItem, normalizeAppContent, mergeVariantOverrides } from '../../src/utils/appContent.js'
import { VARIANTS } from '../../src/data/variants.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')
const env = await initializeTestEnvironment({ projectId: 'rafeeq-rules-test', firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8'), host, port: Number(port) } })
await env.clearFirestore()
await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'admins', 'content-staff@gmail.com'), { role: 'admin', perms: { settings: true } }) })
const google = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
const staff = google('s1', 'content-staff@gmail.com')
const owner = google('o1', 'iamahmedgamal.ag@gmail.com')
const user = google('u1', 'someone@gmail.com')
const anon = env.unauthenticatedContext().firestore()

const item = { kind: 'variants', serviceId: 'id-card', variantId: 'renew', patch: { note: 'ملاحظة' }, sourceUrl: 'https://digital.gov.eg/', sourceDate: '2026-11-22' }

test('appContent: public read remains, but staff and other clients cannot bypass server publication', async () => {
  const next = upsertContentItem([], item)
  const payload = { schemaVersion: 1, items: next.items }
  await assertFails(setDoc(doc(user, 'settings', 'appContent'), payload))
  await assertFails(setDoc(doc(anon, 'settings', 'appContent'), payload))
  await assertFails(setDoc(doc(staff, 'settings', 'appContent'), payload))
  await assertFails(setDoc(doc(owner, 'settings', 'appContent'), payload))
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'settings', 'appContent'), payload) })
  const snap = await assertSucceeds(getDoc(doc(anon, 'settings', 'appContent')))
  const merged = mergeVariantOverrides(VARIANTS, normalizeAppContent(snap.data()).items)
  assert.equal(merged['id-card'].find(v => v.id === 'renew').note, 'ملاحظة')
})

test('appContent: malformed direct writes are denied and version histories stay private', async () => {
  await assertFails(setDoc(doc(staff, 'settings', 'appContent'), { schemaVersion: 1, items: [{ ...item, sourceUrl: 'http://x', patch: { note: '<b>x</b>' } }] }))
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'settings', 'appContent', 'versions', 'private'), { by: 'private@example.test', value: { schemaVersion: 1, items: [item] } }) })
  await assertFails(getDoc(doc(staff, 'settings', 'appContent', 'versions', 'private')))
  await assertFails(getDoc(doc(owner, 'settings', 'appContent', 'versions', 'private')))
  await assertFails(setDoc(doc(owner, 'settings', 'appContent', 'versions', 'private'), { value: {} }))
  await assertFails(getDoc(doc(anon, 'settings', 'appContent', 'versions', 'private')))
  await assertFails(setDoc(doc(staff, 'settings', 'appContent', 'versions', 'private'), { value: {} }))
})
test('siteContent is publicly readable but clients including owner cannot bypass atomic publication or private history', async () => {
  const payload = { schemaVersion: 1, features: {}, trainNotes: {} }
  for (const actor of [owner, staff, user, anon]) await assertFails(setDoc(doc(actor, 'settings', 'siteContent'), payload))
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'settings', 'siteContent'), payload)
    await setDoc(doc(c.firestore(), 'settings', 'siteContent', 'versions', 'private'), { value: payload })
  })
  for (const actor of [owner, staff, user, anon]) {
    await assertSucceeds(getDoc(doc(actor, 'settings', 'siteContent')))
    await assertFails(updateDoc(doc(actor, 'settings', 'siteContent'), { features: {} }))
    await assertFails(deleteDoc(doc(actor, 'settings', 'siteContent')))
    await assertFails(getDoc(doc(actor, 'settings', 'siteContent', 'versions', 'private')))
    await assertFails(setDoc(doc(actor, 'settings', 'siteContent', 'versions', 'private'), { value: payload }))
  }
})
test.after(async () => { await env.cleanup() })
