import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, setDoc, serverTimestamp, deleteDoc, updateDoc } from 'firebase/firestore'

// The four rules-level defects the independent audit found on this head, against the real firestore.rules on the
// emulator: a demoted staffer loses the eight reads, the join date and the activity stamp stop being client facts,
// the events collection is a closed set with one row per account per event, and the price of record is no longer
// writable from a browser. Plus the ledger commit that has to move the balance and its row together.

const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')
const PROJECT = 'rafeeq-permission-defects-20261209'
const env = await initializeTestEnvironment({
  projectId: PROJECT,
  firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') }
})
await env.clearFirestore()

const account = (uid, extra = {}) => env.authenticatedContext(uid, { email: `${uid}@example.test`, email_verified: true, firebase: { sign_in_provider: 'google.com' }, ...extra }).firestore()
const DEMOTED = account('demoted')
const REVIEWER = account('reviewer')
const SETTINGS = account('settings')
const OWNER = env.authenticatedContext('owner-uid', { email: 'iamahmedgamal.ag@gmail.com', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
const GUEST = env.unauthenticatedContext().firestore()
const ANON = env.authenticatedContext('anon1', { firebase: { sign_in_provider: 'anonymous' } }).firestore()

await env.withSecurityRulesDisabled(async c => {
  const db = c.firestore()
  // A demoted staffer: the record is still there and every permission is gone. That is what a demotion looks like.
  await setDoc(doc(db, 'admins', 'demoted@example.test'), { role: 'admin', perms: {} })
  await setDoc(doc(db, 'admins', 'reviewer@example.test'), { role: 'admin', perms: { community: true, tickets: true } })
  await setDoc(doc(db, 'admins', 'settings@example.test'), { role: 'admin', perms: { settings: true } })
  await setDoc(doc(db, 'admins', 'other-staff@example.test'), { role: 'admin', perms: { tickets: true } })
  await setDoc(doc(db, 'communityModeration', 'member'), { banReason: 'private reason' })
  await setDoc(doc(db, 'communityReports', 'report'), { reason: 'abuse', status: 'open' })
  await setDoc(doc(db, 'communityModerationLogs', 'log'), { status: 'pending' })
  await setDoc(doc(db, 'userReports', 'ureport'), { reason: 'spam', status: 'open' })
  await setDoc(doc(db, 'presence', 'someone'), { tab: 'home', ts: 1 })
  await setDoc(doc(db, 'settings', 'pricing'), { showPlans: true, yearlyEgp: 299.99 })
  await setDoc(doc(db, 'settings', 'supportLinks'), { instapayHandle: 'https://ipn.eg/S/x', paypalUrl: 'https://paypal.me/x' })
  await setDoc(doc(db, 'settings', 'app'), { siteTitle: 'fixture' })
  await setDoc(doc(db, 'auditLog', 'seed'), { by: 'iamahmedgamal.ag@gmail.com' })
})

test('defect 4: a demoted staffer loses all eight reads without deleting the record', async () => {
  const own = 'demoted@example.test'
  // Every one of the eight, for the account whose permissions were taken away.
  await assertFails(setDoc(doc(DEMOTED, 'auditLog', 'after-demotion'), { by: own, action: 'x' }))
  await assertFails(getDoc(doc(DEMOTED, 'presence', 'someone')))
  await assertFails(getDocs(collection(DEMOTED, 'events')))
  await assertFails(getDoc(doc(DEMOTED, 'admins', 'other-staff@example.test')))
  await assertFails(getDoc(doc(DEMOTED, 'communityModeration', 'member')))
  await assertFails(getDoc(doc(DEMOTED, 'communityReports', 'report')))
  await assertFails(getDoc(doc(DEMOTED, 'communityModerationLogs', 'log')))
  await assertFails(getDoc(doc(DEMOTED, 'userReports', 'ureport')))
  // ...and the record is still there, which is the whole point: the demotion took effect without a delete.
  await env.withSecurityRulesDisabled(async c => {
    assert.equal((await getDoc(doc(c.firestore(), 'admins', own))).exists(), true)
  })
  // The dashboard still knows who it is talking to: a staffer reads their own record.
  await assertSucceeds(getDoc(doc(DEMOTED, 'admins', own)))

  // A settings staffer keeps the reads any staff account needs and nothing else.
  await assertSucceeds(setDoc(doc(SETTINGS, 'auditLog', 'settings-write'), { by: 'settings@example.test', action: 'x' }))
  await assertSucceeds(getDoc(doc(SETTINGS, 'presence', 'someone')))
  await assertSucceeds(getDocs(collection(SETTINGS, 'events')))
  await assertFails(getDoc(doc(SETTINGS, 'admins', 'other-staff@example.test')))
  await assertFails(getDoc(doc(SETTINGS, 'communityModeration', 'member')))
  await assertFails(getDoc(doc(SETTINGS, 'userReports', 'ureport')))

  // The community reviewer keeps exactly the moderation reads.
  await assertSucceeds(getDoc(doc(REVIEWER, 'communityModeration', 'member')))
  await assertSucceeds(getDoc(doc(REVIEWER, 'communityReports', 'report')))
  await assertSucceeds(getDoc(doc(REVIEWER, 'communityModerationLogs', 'log')))
  await assertSucceeds(getDoc(doc(REVIEWER, 'userReports', 'ureport')))
  await assertFails(getDoc(doc(REVIEWER, 'admins', 'other-staff@example.test')))
})

test('defect 5: the join date is written once and the activity stamp is the server clock', async () => {
  const uid = 'member-seen'
  const db = account(uid)
  const seen = new Date(Date.now() - 40 * 864e5).toISOString()
  const base = { email: `${uid}@example.test`, name: 'Member', provider: 'google.com', device: 'ua', platform: 'android', appVersion: '2.10.58', appBuild: 405, lastIp: '1.2.3.4', push: false, standalone: false, native: true }

  await assertSucceeds(setDoc(doc(db, 'users', uid), { ...base, firstSeen: seen, lastSeen: serverTimestamp() }))
  // Moving the join date is refused, and so is a lastSeen the client chose.
  await assertFails(setDoc(doc(db, 'users', uid), { ...base, firstSeen: new Date().toISOString(), lastSeen: serverTimestamp() }, { merge: true }))
  await assertFails(setDoc(doc(db, 'users', uid), { ...base, firstSeen: seen, lastSeen: new Date(Date.now() + 864e5) }, { merge: true }))
  await assertFails(setDoc(doc(db, 'users', uid), { ...base, firstSeen: seen, lastSeen: '2027-01-01T00:00:00.000Z' }, { merge: true }))
  // A firstSeen in the future cannot be created either.
  const future = account('member-future')
  await assertFails(setDoc(doc(future, 'users', 'member-future'), { ...base, email: 'member-future@example.test', firstSeen: new Date(Date.now() + 864e5).toISOString(), lastSeen: serverTimestamp() }))
  // The honest write still works, and so does a partial update that touches neither field.
  await assertSucceeds(setDoc(doc(db, 'users', uid), { ...base, firstSeen: seen, lastSeen: serverTimestamp(), appVersion: '2.10.59' }, { merge: true }))
  await assertSucceeds(setDoc(doc(db, 'users', uid), { name: 'Renamed' }, { merge: true }))
})

test('defect 6: the events collection is a closed set with one row per account per event', async () => {
  const uid = 'member-events'
  const db = account(uid)
  const row = extra => ({ p: 'install', ts: serverTimestamp(), u: uid, env: 'prod', platform: 'web', deviceId: 'abcdefgh-1234-5678', ...extra })

  await assertSucceeds(setDoc(doc(db, 'events', `${uid}_install`), row()))
  // The same event again is a write to an existing row: refused, so the installs number cannot be raised.
  await assertFails(setDoc(doc(db, 'events', `${uid}_install`), row()))
  // Any other id is refused, and so is a name outside the set.
  await assertFails(setDoc(doc(db, 'events', `${uid}_install_2`), row()))
  await assertFails(setDoc(doc(db, 'events', `${uid}_visit`), row({ p: 'landing_visit' })))
  await assertFails(setDoc(doc(db, 'events', `${uid}_install`), row({ p: 'x'.repeat(5000) })))
  // The row must be stamped by the server and belong to the caller.
  await assertFails(setDoc(doc(account('member-ts'), 'events', 'member-ts_install'), { p: 'install', ts: 1, u: 'member-ts' }))
  await assertFails(setDoc(doc(account('member-foreign'), 'events', 'member-foreign_install'), { p: 'install', ts: serverTimestamp(), u: 'someone-else' }))
  await assertFails(setDoc(doc(ANON, 'events', 'anon1_install'), { p: 'install', ts: serverTimestamp(), u: 'anon1' }))

  // A download click is one row per account per version, and it carries the version it claims.
  const click = { p: 'landing_download:2.10.58', ts: serverTimestamp(), u: uid, env: 'prod', platform: 'web', deviceId: 'abcdefgh-1234-5678', v: '2.10.58' }
  await assertSucceeds(setDoc(doc(db, 'events', `${uid}_dl_2.10.58`), click))
  await assertFails(setDoc(doc(db, 'events', `${uid}_dl_2.10.59`), click))
  await assertFails(setDoc(doc(db, 'events', `${uid}_dl_2.10.58`), { ...click, p: 'landing_download:2.10.59', v: '2.10.59' }))
  // Rows written by a client from before the meta fields still land.
  await assertSucceeds(setDoc(doc(account('member-legacy'), 'events', 'member-legacy_install'), { p: 'install', ts: serverTimestamp(), u: 'member-legacy' }))
})

test('defect 2: the price of record cannot be written from a browser, and is still readable', async () => {
  // The settings permission used to write this document, and the server read it as the amount a receipt must match.
  await assertFails(setDoc(doc(SETTINGS, 'settings', 'pricing'), { showPlans: true, yearlyEgp: 1 }))
  await assertFails(updateDoc(doc(SETTINGS, 'settings', 'pricing'), { yearlyEgp: 1 }))
  // Not even the owner writes it from the dashboard: the server does, through the owner-gated action.
  await assertFails(setDoc(doc(OWNER, 'settings', 'pricing'), { showPlans: true, yearlyEgp: 1 }))
  // The other settings the dashboard does write are untouched.
  await assertSucceeds(setDoc(doc(SETTINGS, 'settings', 'app'), { siteTitle: 'changed' }))
  // Signed-in users and settings staff still see the price; visitors and anonymous sessions do not
  // receive the full document, only the two-link support projection.
  await assertFails(getDoc(doc(GUEST, 'settings', 'pricing')))
  await assertFails(getDoc(doc(ANON, 'settings', 'pricing')))
  await assertSucceeds(getDoc(doc(account('member-pricing'), 'settings', 'pricing')))
  await assertSucceeds(getDoc(doc(SETTINGS, 'settings', 'pricing')))
  await assertSucceeds(getDoc(doc(GUEST, 'settings', 'supportLinks')))
  await assertFails(setDoc(doc(SETTINGS, 'settings', 'supportLinks'), { paypalUrl: 'https://paypal.me/evil' }))
  await assertFails(setDoc(doc(OWNER, 'settings', 'supportLinks'), { paypalUrl: 'https://paypal.me/evil' }))
  await env.withSecurityRulesDisabled(async c => {
    assert.equal((await getDoc(doc(c.firestore(), 'settings', 'pricing'))).data().yearlyEgp, 299.99)
  })
})

test('defect 7: the ledger row and the balance move in one commit, so a refused row refuses the balance', async () => {
  const project = PROJECT
  const root = `http://${host}:${port}/v1/projects/${project}/databases/(default)/documents`
  // The commit the server makes carries admin credentials, so these requests are the owner's: rules are not the
  // thing under test here, the all-or-nothing commit is.
  const auth = { Authorization: 'Bearer owner' }
  const commit = writes => fetch(`${root}:commit`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) })
  const read = async path => (await (await fetch(`${root}/${path}`, { headers: auth })).json())

  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'communityProfiles', 'ledger-member'), { points: 10 })
  })

  const profileName = `projects/${project}/databases/(default)/documents/communityProfiles/ledger-member`
  const ledgerName = `projects/${project}/databases/(default)/documents/pointsLedger/ledger-member_interaction_post-1`
  const profileWrite = {
    update: { name: profileName, fields: { points: { integerValue: '25' } } },
    updateMask: { fieldPaths: ['points'] }
  }
  const ledgerWrite = {
    update: { name: ledgerName, fields: { uid: { stringValue: 'ledger-member' }, delta: { integerValue: '15' } } },
    currentDocument: { exists: false }
  }

  // The balance and the row are one commit: a row that already exists refuses the whole thing, so a balance
  // can never move without the row that explains it.
  assert.equal((await commit([profileWrite, ledgerWrite])).status, 200)
  const after = await read('communityProfiles/ledger-member')
  assert.equal(after.fields.points.integerValue, '25')
  assert.equal((await read('pointsLedger/ledger-member_interaction_post-1')).fields.delta.integerValue, '15')

  const refused = await commit([{ ...profileWrite, update: { ...profileWrite.update, fields: { points: { integerValue: '40' } } } }, ledgerWrite])
  assert.equal(refused.status, 409, 'the duplicate row refuses the commit')
  assert.equal((await read('communityProfiles/ledger-member')).fields.points.integerValue, '25', 'the balance did not move')
})

test.after(() => env.cleanup())
