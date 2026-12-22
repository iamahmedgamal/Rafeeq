// The shared-family feature is frozen, not deleted (owner's decision, 22 Dec 2026, relayed 23 Dec). This test holds the
// two halves of that decision together, against the real firestore.rules:
//   1. nothing new can be created: no invite can be read or claimed, no child dose can be written, and the sync lanes
//      no longer accept 'family' or 'meds';
//   2. a family that already exists keeps its read access and its Pro, because taking either away is a money decision
//      about people who are already using it.
// Run: npx firebase emulators:exec --only firestore --project demo-rafeeq "node --test tests/rules/familyFrozen20261223.test.mjs"
// Synthetic fixtures only.
import test, { after } from 'node:test'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const rules = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const env = await initializeTestEnvironment({ projectId: 'demo-rafeeq', firestore: { rules, host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(':')[1] || 8080) } })
const tok = (email) => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' } })
const owner = env.authenticatedContext('u_owner', tok('owner@example.test')).firestore()
const member = env.authenticatedContext('u_member', tok('member@example.test')).firestore()
const stranger = env.authenticatedContext('u_stranger', tok('stranger@example.test')).firestore()

await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore()
  // A family that exists today, with Pro on it and one dose already recorded for a child.
  await setDoc(doc(db, 'families', 'fam_existing'), {
    ownerUid: 'u_owner',
    memberUids: ['u_owner', 'u_member'],
    members: { u_owner: { role: 'parent' }, u_member: { role: 'parent' } },
    proExpiresAt: '2027-06-01T00:00:00.000Z',
    name: 'existing'
  })
  await setDoc(doc(db, 'families', 'fam_existing', 'medLogs', 'dose_old'), {
    childId: 'c1', childName: 'child', medId: 'm1', medName: 'med', prescribedDose: '5ml',
    actualDose: '5ml', administeredAt: '2026-12-01T10:00:00.000Z', administeredByUid: 'u_member', administeredByRole: 'parent'
  })
  await setDoc(doc(db, 'familyInvites', 'ABC123'), { familyId: 'fam_existing', createdBy: 'u_owner' })
})

test('an existing family keeps its read access and its Pro', async () => {
  await assertSucceeds(getDoc(doc(owner, 'families', 'fam_existing')))
  await assertSucceeds(getDoc(doc(member, 'families', 'fam_existing')))
  await assertSucceeds(getDoc(doc(member, 'families', 'fam_existing', 'medLogs', 'dose_old')))
  // Someone outside the family still cannot read it.
  await assertFails(getDoc(doc(stranger, 'families', 'fam_existing')))
})

test('no invite can be read or claimed any more', async () => {
  await assertFails(getDoc(doc(stranger, 'familyInvites', 'ABC123')))
  await assertFails(getDoc(doc(owner, 'familyInvites', 'ABC123')))
})

test('no new child dose is written, while the existing one stays readable', async () => {
  await assertFails(setDoc(doc(member, 'families', 'fam_existing', 'medLogs', 'dose_new'), {
    childId: 'c1', childName: 'child', medId: 'm1', medName: 'med', prescribedDose: '5ml',
    actualDose: '5ml', administeredAt: '2026-12-23T10:00:00.000Z', administeredByUid: 'u_member', administeredByRole: 'parent'
  }))
})

test('the sync lanes no longer accept family or meds, and still accept the three that stayed', async () => {
  // The per-row lane is users/{uid}/{collection}/{docId}; the collection list there is what the freeze narrowed.
  const row = (collection) => ({ owner: 'u_owner', collection, deleted: false, updatedAt: '2026-12-23T00:00:00.000Z' })
  await assertFails(setDoc(doc(owner, 'users', 'u_owner', 'family', 'row1'), row('family')))
  await assertFails(setDoc(doc(owner, 'users', 'u_owner', 'meds', 'row1'), row('meds')))
  for (const stayed of ['expenses', 'budgets', 'khatma']) {
    await assertSucceeds(setDoc(doc(owner, 'users', 'u_owner', stayed, 'row1'), row(stayed)))
  }
  // The phone's group lane (users/{uid}/sync/{docId}) is a different path and keeps working unchanged.
  await assertSucceeds(setDoc(doc(owner, 'users', 'u_owner', 'sync', 'expenses'), {
    v: 1, updatedAt: Date.now(), payload: '{"keys":{},"keyTimes":{},"deletedKeys":{}}'
  }))
})

test('a family document still cannot be created from a client', async () => {
  await assertFails(setDoc(doc(owner, 'families', 'fam_new'), { ownerUid: 'u_owner', memberUids: ['u_owner'] }))
})

after(() => env.cleanup())
