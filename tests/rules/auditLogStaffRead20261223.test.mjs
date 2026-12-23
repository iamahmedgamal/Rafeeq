// The audit log was write-only for the people who write it: firestore.rules allowed create for any staff row under
// their own email and read for the owner and the superadmin only, so a moderator with the tickets permission wrote
// every entry and could read none of them. The write guard stays - an entry can never be created under another
// person's name - and the read opens to the tickets permission the support desk already works under (23 Dec 2026).
// Run: npx firebase emulators:exec --only firestore --project demo-rafeeq "node --test tests/rules/auditLogStaffRead20261223.test.mjs"
// Synthetic fixtures only.
import test, { after } from 'node:test'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, collection, addDoc } from 'firebase/firestore'

const rules = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const env = await initializeTestEnvironment({ projectId: 'demo-rafeeq', firestore: { rules, host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(':')[1] || 8080) } })
const tok = email => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' } })

const desk = env.authenticatedContext('u_desk', tok('desk@example.test')).firestore()
const community = env.authenticatedContext('u_community', tok('community@example.test')).firestore()
const stranger = env.authenticatedContext('u_stranger', tok('stranger@example.test')).firestore()
const anon = env.unauthenticatedContext().firestore()

await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore()
  // The support desk: tickets only.
  await setDoc(doc(db, 'admins', 'desk@example.test'), { role: 'staff', perms: { tickets: true } })
  // A community moderator: no tickets permission.
  await setDoc(doc(db, 'admins', 'community@example.test'), { role: 'community_mod', perms: { community: true } })
  await setDoc(doc(db, 'auditLog', 'entry1'), {
    by: 'desk@example.test', action: 'support_reply', targetUid: 'u_member', ts: '2026-12-23T10:00:00.000Z'
  })
  await setDoc(doc(db, 'auditLog', 'entryOther'), {
    by: 'community@example.test', action: 'points_award', targetUid: 'u_other_member', ts: '2026-12-23T10:05:00.000Z'
  })
})

test('the support desk can read the entry it wrote, and only that', async () => {
  await assertSucceeds(getDoc(doc(desk, 'auditLog', 'entry1')))
  // A row about a member, written by someone else, is not the desk's to read: it names the colleague and the member.
  await assertFails(getDoc(doc(desk, 'auditLog', 'entryOther')))
})

test('a staff member without the tickets permission still cannot read it', async () => {
  await assertFails(getDoc(doc(community, 'auditLog', 'entry1')))
  await assertFails(getDoc(doc(stranger, 'auditLog', 'entry1')))
  await assertFails(getDoc(doc(anon, 'auditLog', 'entry1')))
})

test('an entry can only be created under the caller own email', async () => {
  await assertSucceeds(addDoc(collection(desk, 'auditLog'), {
    by: 'desk@example.test', action: 'support_reply', targetUid: 'u_member', ts: '2026-12-23T11:00:00.000Z'
  }))
  await assertFails(addDoc(collection(desk, 'auditLog'), {
    by: 'someone.else@example.test', action: 'support_reply', targetUid: 'u_member', ts: '2026-12-23T11:00:00.000Z'
  }))
})

after(() => env.cleanup())
