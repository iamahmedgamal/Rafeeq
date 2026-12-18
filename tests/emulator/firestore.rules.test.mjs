import assert from "node:assert/strict"
// Firestore security-rules regression tests — run on the emulator:
//   npm run test:rules
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, addDoc, collection, deleteDoc, documentId, getDocs, limit, orderBy, query, startAfter, updateDoc, where, serverTimestamp } from 'firebase/firestore'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')
const env = await initializeTestEnvironment({
  projectId: 'rafeeq-rules-test',
  firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8'), host, port: Number(port) }
})
await env.clearFirestore()
const anonCtx = uid => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore()
const googleCtx = (uid, email = `${uid}@gmail.com`) => env.authenticatedContext(uid, { email, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore()
const anon = anonCtx('anon1')
const g1 = googleCtx('g1')
const unauth = env.unauthenticatedContext().firestore()
const future = new Date(Date.now() + 30 * 864e5).toISOString()
const past = new Date(Date.now() - 864e5).toISOString()

await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore()
  await setDoc(doc(d, 'subscriptions', 'owner1'), { tier: 'pro', status: 'active', expiresAt: past })
  await setDoc(doc(d, 'families', 'f1'), { ownerUid: 'owner1', memberUids: ['owner1', 'm2', 'm3'], members: {} })
  await setDoc(doc(d, 'communityModeration', 'victim'), { banReason: 'internal' })
  await setDoc(doc(d, 'familyInvites', 'ABC12345'), { familyId: 'f1', used: false, expiresAt: future })
})

const route = extra => ({ name: 'خط', description: '', origin: 'أ', destination: 'ب', stops: ['ج'], fare: '10', schedule: '', status: 'unconfirmed', version: 1, confirmCount: 0, reportCount: 0, history: [], createdBy: 'g1', createdAt: 1, updatedAt: 1, ...extra })
const ticket = extra => ({ text: 'مشكلة', serviceId: 's1', serviceName: 'خدمة', uid: 'anon1', email: '', name: '', ip: '1.2.3.4', device: 'ua', status: 'open', lastBy: 'user', updatedAt: 1, ts: 1, ...extra })

test('guest wrong-fact reports stay open with a per-account daily cap', async()=>{
 const day=Math.floor(Date.now()/864e5)
 await assertSucceeds(setDoc(doc(anon,'tickets','anon1_'+day),ticket()))
 await assertFails(setDoc(doc(anon,'tickets','anon1_'+day),ticket({text:'second different text same day'})))
 await assertFails(setDoc(doc(anon,'tickets','anon1_'+(day+1)+'_second'),ticket()))
 await assertFails(setDoc(doc(anon,'tickets','anon1_'+day+'_support'),ticket({serviceId:'suggestion'})))
 await assertFails(setDoc(doc(anon,'tickets','someone-else_'+day),ticket()))
})

test('quota hardening rejects anonymous presence and barcode-miss writes', async()=>{
 await assertFails(setDoc(doc(anon,'presence','anon1'),{tab:'home',ts:1}))
 await assertSucceeds(setDoc(doc(g1,'presence','g1'),{tab:'home',ts:1}))
 await assertFails(setDoc(doc(anon,'barcodeMisses','anonymous-miss'),{gtin:'12345678',ts:1}))
})
test('public settings are allowlisted and community enumeration requires a real sign-in',async()=>{
 await env.withSecurityRulesDisabled(async c=>{
  await setDoc(doc(c.firestore(),'settings','pricing'),{price:1})
  await setDoc(doc(c.firestore(),'settings','supportLinks'),{instapayHandle:'https://ipn.eg/S/x',paypalUrl:'https://paypal.me/x'})
  await setDoc(doc(c.firestore(),'settings','privateFixture'),{internal:true})
  await setDoc(doc(c.firestore(),'communityProfiles','public-fixture'),{displayName:'fixture'})
  await setDoc(doc(c.firestore(),'usernames','public-fixture'),{uid:'public-fixture'})
 })
 // Full pricing never reaches a visitor or an anonymous session; a real sign-in (app/dashboard) still reads it.
 await assertFails(getDoc(doc(unauth,'settings','pricing')))
 await assertFails(getDoc(doc(anon,'settings','pricing')))
 await assertSucceeds(getDoc(doc(g1,'settings','pricing')))
 // The public projection is exactly the two support links, readable by visitors and writable by no client.
 await assertSucceeds(getDoc(doc(unauth,'settings','supportLinks')))
 await assertFails(setDoc(doc(g1,'settings','supportLinks'),{paypalUrl:'https://paypal.me/evil'}))
 await assertFails(getDoc(doc(unauth,'settings','privateFixture')))
 for(const name of ['communityProfiles','usernames']){
  await assertSucceeds(getDoc(doc(unauth,name,'public-fixture')))
  await assertFails(getDocs(query(collection(unauth,name),limit(1))))
  await assertFails(getDocs(query(collection(anon,name),limit(1))))
  await assertSucceeds(getDocs(query(collection(g1,name),limit(1))))
 }
})

test('currency coordination remains server-only for guests,members and staff', async()=>{
 const staff=googleCtx('fx-staff')
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'internalFx','rates'),{attempts:1});await setDoc(doc(ctx.firestore(),'admins','fx-staff@gmail.com'),{role:'admin',perms:{settings:true}})})
 for(const db of [unauth,anon,g1,staff]){await assertFails(getDoc(doc(db,'internalFx','rates')));await assertFails(setDoc(doc(db,'internalFx','rates'),{attempts:0}))}
})

test('users: the app sync payload (version, build, IP) is accepted', async () => {
  // The join date is a real ISO string the server clock has passed, and the activity stamp is the server's own.
  await assertSucceeds(setDoc(doc(anon, 'users', 'anon1'), { email: '', name: '', device: 'x', platform: 'android', appVersion: '1.2.0', appBuild: 120, lastIp: '1.2.3.4', firstSeen: new Date(Date.now() - 864e5).toISOString(), lastSeen: serverTimestamp(), push: false, standalone: false }, { merge: true }))
})
test('users: a join date the client picked for itself is refused', async () => {
  await assertFails(setDoc(doc(anon, 'users', 'anon1'), { firstSeen: 'x', lastSeen: serverTimestamp() }, { merge: true }))
  await assertFails(setDoc(doc(anon, 'users', 'anon1'), { firstSeen: new Date(Date.now() + 864e5).toISOString() }, { merge: true }))
  await assertFails(setDoc(doc(anon, 'users', 'anon1'), { lastSeen: new Date(Date.now() + 864e5) }, { merge: true }))
})
test('users: cannot store somebody else\'s email', async () => {
  await assertFails(setDoc(doc(anon, 'users', 'anon1'), { email: 'iamahmedgamal.ag@gmail.com', name: 'Owner' }))
})
test('transitRoutes: anonymous session cannot create a route', async () => {
  await assertFails(setDoc(doc(anon, 'transitRoutes', 'r1'), route({ createdBy: 'anon1' })))
})
test('transitRoutes: oversized / unknown fields rejected', async () => {
  await assertFails(setDoc(doc(g1, 'transitRoutes', 'r2'), route({ name: 'x'.repeat(5000) })))
  await assertFails(setDoc(doc(g1, 'transitRoutes', 'r3'), route({ junk: 1 })))
})
test('transitRoutes: a normal route from a Google account is accepted', async () => {
  await assertSucceeds(setDoc(doc(g1, 'transitRoutes', 'r4'), route({ mode: 'bus', provider: 'هيئة النقل', serviceClass: '', lineNo: '12' })))
  const catalogStaff=googleCtx('catalog-staff')
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'admins','catalog-staff@gmail.com'),{role:'admin',perms:{catalog:true}})})
  await assertFails(updateDoc(doc(catalogStaff,'transitRoutes','r4'),{status:'verified',pointsAwarded:true}))
})
test('automationRuns: staff can read runs but cannot fabricate execution history', async () => {
  const staff = googleCtx('automation-staff')
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins', 'automation-staff@gmail.com'), { role: 'admin', perms: { services: true } })
    await setDoc(doc(db, 'automationRuns', 'existing'), { status: 'success' })
  })
  await assertSucceeds(getDoc(doc(staff, 'automationRuns', 'existing')))
  await assertFails(getDoc(doc(g1, 'automationRuns', 'existing')))
  await assertFails(setDoc(doc(staff, 'automationRuns', 'forged'), { status: 'success' }))
})
test('tickets: injected staff fields rejected, normal ticket accepted', async () => {
  await assertFails(addDoc(collection(anon, 'tickets'), ticket({ priority: 'urgent', reply: 'fake' })))
  await assertFails(addDoc(collection(anon, 'tickets'), ticket()))
  await assertSucceeds(addDoc(collection(g1, 'tickets'), ticket({ uid: 'g1' })))
  // the real app also sends device/location context — these must be accepted
  await assertSucceeds(addDoc(collection(g1, 'tickets'), ticket({ uid: 'g1', country: 'EG', countryName: 'مصر', city: 'Giza', timezone: 'Africa/Cairo', appType: 'APK', appVersion: 'v2.4.0 (Build 240)', deviceModel: 'Android 14', screenRes: '412x915' })))
})
test('events: allowlisted names only, one row per account per event, server-stamped', async () => {
  // The counter is only meaningful if a browser cannot add rows: the id is fixed by the account and the event,
  // and the stamp is the request time rather than a clock the client picked.
  await assertFails(setDoc(doc(g1, 'events', 'g1_install'), { p: 'x'.repeat(5000), ts: serverTimestamp(), u: 'g1' }))
  await assertFails(setDoc(doc(anon, 'events', 'anon1_install'), { p: 'install', ts: serverTimestamp(), u: 'someone-else' }))
  await assertFails(addDoc(collection(anon, 'events'), { p: 'open', ts: serverTimestamp(), u: 'anon1' }))
  await assertFails(setDoc(doc(g1, 'events', 'g1_visit'), { p: 'landing_visit', ts: serverTimestamp(), u: 'g1' }))
  await assertSucceeds(setDoc(doc(g1, 'events', 'g1_install'), { p: 'install', ts: serverTimestamp(), u: 'g1' }))
  // A second install for the same account is a write to an existing row, and those are closed.
  await assertFails(setDoc(doc(g1, 'events', 'g1_install'), { p: 'install', ts: serverTimestamp(), u: 'g1' }))
})
test('paymentRequests: direct submissions rejected for signed-in and anonymous users', async () => {
  const base = { requestId: 'q1', uid: 'g1', email: 'g1@gmail.com', displayName: 'G', username: 'g', plan: 'شهري', days: 30, method: 'InstaPay', amount: '50 EGP', device: 'ua', status: 'pending', delivered: false, createdAt: 'x' }
  await assertFails(setDoc(doc(g1, 'paymentRequests', 'q0'), { ...base, approved: true }))
  await assertFails(setDoc(doc(anon, 'paymentRequests', 'q2'), { ...base, uid: 'anon1', email: '' }))
  await assertFails(setDoc(doc(g1, 'paymentRequests', 'q1'), base))
})
test('paymentRequests: payment reviewers can read but cannot write decisions directly', async () => {
  const reviewer = googleCtx('reviewer')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'admins', 'reviewer@gmail.com'), { role: 'admin', perms: { payments: true } })
    await setDoc(doc(db, 'paymentRequests', 'review-test'), { uid: 'g1', status: 'pending' })
  })
  await assertSucceeds(getDoc(doc(reviewer, 'paymentRequests', 'review-test')))
  await assertSucceeds(getDoc(doc(g1, 'paymentRequests', 'review-test')))
  await assertFails(getDoc(doc(googleCtx('other'), 'paymentRequests', 'review-test')))
  await assertFails(updateDoc(doc(reviewer, 'paymentRequests', 'review-test'), { status: 'activated' }))
  await assertFails(setDoc(doc(reviewer, 'proAuditLogs', 'direct-write'), { action: 'admin_review_payment' }))
})
test('payment receipts are private documents and confirmation claims are server-only', async () => {
  const reviewer=googleCtx('reviewer')
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore()
    await setDoc(doc(db,'paymentReceipts','isolated'),{uid:'g1',data:'fixture'})
    await setDoc(doc(db,'confirmedPaymentReferences','used'),{requestId:'isolated'})
  })
  await assertSucceeds(getDoc(doc(g1,'paymentReceipts','isolated')))
  await assertSucceeds(getDoc(doc(reviewer,'paymentReceipts','isolated')))
  await assertFails(getDoc(doc(googleCtx('other'),'paymentReceipts','isolated')))
  await assertFails(getDocs(collection(reviewer,'paymentReceipts')))
  await assertFails(setDoc(doc(g1,'paymentReceipts','isolated'),{uid:'g1',data:'forged'}))
  await assertFails(getDoc(doc(reviewer,'confirmedPaymentReferences','used')))
})

test('promoCodes: settings staff can read but must use the server to modify codes', async () => {
  const staff = googleCtx('promo-staff')
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'admins', 'promo-staff@gmail.com'), { role: 'admin', perms: { settings: true } })
    await setDoc(doc(db, 'promoCodes', 'RFQ-TEST'), { revoked: false })
  })
  const promo = doc(staff, 'promoCodes', 'RFQ-TEST')
  await assertSucceeds(getDoc(promo))
  await assertFails(updateDoc(promo, { revoked: true }))
})
test('familyInvites: only signed-in (non-anonymous) users can look up a code', async () => {
  await assertFails(getDoc(doc(anon, 'familyInvites', 'ABC12345')))
  await assertSucceeds(getDoc(doc(g1, 'familyInvites', 'ABC12345')))
})
test('communityModeration: ban reasons are not public', async () => {
  await assertFails(getDoc(doc(unauth, 'communityModeration', 'victim')))
  await assertFails(getDoc(doc(g1, 'communityModeration', 'victim')))
})
test('medLogs: cannot log a dose as another caregiver', async () => {
  const m2 = googleCtx('m2')
  const dose = by => ({ childId: 'c', childName: 'x', medId: 'm', medName: 'y', prescribedDose: '5', actualDose: '5', administeredAt: 'now', administeredByUid: by, administeredByRole: 'r', notes: '' })
  await assertFails(addDoc(collection(m2, 'families/f1/medLogs'), dose('owner1')))
  await assertFails(addDoc(collection(m2, 'families/f1/medLogs'), dose('m2')))
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'subscriptions','owner1'),{tier:'pro',status:'active',expiresAt:future})})
  await assertSucceeds(addDoc(collection(m2, 'families/f1/medLogs'), dose('m2')))
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'subscriptions','owner1'),{tier:'pro',status:'active',expiresAt:past})})
})
test('family audit: forged entries rejected', async () => {
  const m2 = googleCtx('m2')
  await assertFails(addDoc(collection(m2, 'families/f1/audit'), { action: 'member_removed', by: 'owner1', ts: 1 }))
  await assertFails(addDoc(collection(m2, 'families/f1/audit'), { action: 'invite_created', role: 'parent', by: 'm2', ts: 1 }))
})
test('families: owner with expired Pro can still remove members but not add', async () => {
  const o = googleCtx('owner1')
  await assertSucceeds(updateDoc(doc(o, 'families', 'f1'), { memberUids: ['owner1', 'm2'] }))
  await assertFails(updateDoc(doc(o, 'families', 'f1'), { memberUids: ['owner1', 'm2', 'intruder'] }))
})
test('subscriptions are never client-writable', async () => {
  await assertFails(setDoc(doc(g1, 'subscriptions', 'g1'), { tier: 'pro', status: 'active', expiresAt: future }))
})
test('non-members cannot read a family', async () => {
  await assertFails(getDoc(doc(g1, 'families', 'f1')))
})
test('an unverified token with the owner email gets no staff access', async () => {
  const fake = env.authenticatedContext('x', { email: 'iamahmedgamal.ag@gmail.com', email_verified: false }).firestore()
  await assertFails(getDoc(doc(fake, 'radarChanges', 'a')))
})
test('rateLimits are locked to clients', async () => {
  await assertFails(getDoc(doc(anon, 'rateLimits', 'promo_anon1')))
})
test('users: sign-in method must match the real token (an anonymous session cannot claim Google)', async () => {
  await assertFails(setDoc(doc(anon, 'users', 'anon1'), { email: '', name: '', provider: 'google.com' }, { merge: true }))
  await assertSucceeds(setDoc(doc(anon, 'users', 'anon1'), { email: '', name: '', provider: 'anonymous' }, { merge: true }))
  await assertSucceeds(setDoc(doc(g1, 'users', 'g1'), { email: 'g1@gmail.com', name: 'G', provider: 'google.com' }, { merge: true }))
})
test('assistant conversations and the referral ledger are never client-writable', async () => {
  await assertFails(getDoc(doc(g1, 'aiConversations', 'g1_c1')))
  await assertFails(setDoc(doc(g1, 'aiConversations', 'g1_c1'), { uid: 'g1' }))
  await assertFails(setDoc(doc(g1, 'referrals', 'g1'), { inviterUid: 'x', inviteeUid: 'g1' }))
  await assertFails(setDoc(doc(g1, 'accountDeletions', 'x'), { ts: 1 }))
  const owner = googleCtx('own', 'iamahmedgamal.ag@gmail.com')
  await assertSucceeds(getDoc(doc(owner, 'aiConversations', 'g1_c1')))
  await assertFails(setDoc(doc(owner, 'aiConversations', 'g1_c1'), { uid: 'g1' }))
})
test('product listing, pause, history and Radar are enforced by deployed-rule equivalents', async () => {
  const owner = googleCtx('local-owner', 'rafeeqapp.eg@gmail.com')
  const reviewer = googleCtx('product-reviewer')
  const listing = query(collection(unauth, 'products'), where('listed', '==', true))
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'settings', 'liveControl'), { states:{ products:'active' } })
    await setDoc(doc(db, 'admins', 'product-reviewer@gmail.com'), { role:'admin',perms:{catalog:true} })
    await setDoc(doc(db, 'products', 'published'), { listed:true })
    await setDoc(doc(db, 'products', 'draft'), { listed:false })
    await setDoc(doc(db, 'products/published/history', 'public'), { listed:true })
    await setDoc(doc(db, 'radarQueue', 'product-example'), { mode:'products',productCandidate:true,status:'pending' })
  })
  await assertSucceeds(getDocs(listing))
  await assertFails(getDoc(doc(unauth, 'products', 'draft')))
  await assertSucceeds(getDoc(doc(unauth, 'products/published/history', 'public')))
  await assertFails(setDoc(doc(owner, 'products', 'forged'), { listed:true }))
  await assertSucceeds(getDocs(query(collection(reviewer, 'radarQueue'), where('productCandidate', '==', true))))
  await assertFails(getDoc(doc(g1, 'radarQueue', 'product-example')))
  await assertFails(updateDoc(doc(owner, 'radarQueue', 'product-example'), { status:'published' }))
  await assertFails(deleteDoc(doc(owner, 'radarQueue', 'product-example')))
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'settings', 'liveControl'), { states:{ products:'maintenance' } })
  })
  await assertFails(getDocs(listing))
  await assertFails(getDoc(doc(unauth, 'products/published/history', 'public')))
  await assertSucceeds(getDoc(doc(reviewer, 'products', 'draft')))
})

test('published products support prefix queries and continue past the previous page',async()=>{
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore()
    await setDoc(doc(db,'settings','liveControl'),{states:{products:'active'}})
    for(const id of ['index_a','index_b','index_draft']){
      await setDoc(doc(db,'products',id),{listed:id!=='index_draft',searchKeys:['fixture','fixture product'],browseKeys:['fixture-facet'],verifiedAt:id==='index_a'?'2026-11-10':'2026-11-11'})
    }
  })
  const products=collection(unauth,'products')
  const filters=[where('listed','==',true),where('searchKeys','array-contains','fixture product'),orderBy(documentId()),limit(1)]
  const first=await assertSucceeds(getDocs(query(products,...filters)))
  assert.equal(first.docs[0].id,'index_a')
  const second=await assertSucceeds(getDocs(query(products,...filters,startAfter(first.docs[0]))))
  assert.equal(second.docs[0].id,'index_b')
  assert.equal((await assertSucceeds(getDocs(query(products,...filters,startAfter(second.docs[0]))))).size,0)
  const browsed=await assertSucceeds(getDocs(query(products,where('listed','==',true),where('browseKeys','array-contains','fixture-facet'),orderBy('verifiedAt','desc'),orderBy(documentId(),'desc'))))
  assert.deepEqual(browsed.docs.map(row=>row.id),['index_b','index_a'])
})

test('family access follows the scoped renewal grace and closes after it ends',async()=>{
  const ref='families/f1/medLogs'
  const m2=googleCtx('m2')
  const dose={childId:'c',childName:'Fixture',medId:'m',medName:'Fixture',prescribedDose:'5',actualDose:'5',administeredAt:'now',administeredByUid:'m2',administeredByRole:'parent',notes:''}
  const base=new Date(Date.now()-3600000).toISOString()
  const replace=graceUntil=>env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),'subscriptions','owner1'),{tier:'pro',status:'active',expiresAt:base,graceForExpiry:base,graceUntil}))
  await replace(new Date(Date.now()+86400000).toISOString())
  const row=await assertSucceeds(addDoc(collection(m2,ref),dose))
  await replace(new Date(Date.now()-1000).toISOString())
  await assertFails(addDoc(collection(m2,ref),dose))
  await assertSucceeds(getDoc(doc(m2,ref,row.id)))
})

test.after(async () => { await env.cleanup() })

test('customer export audit is owner-readable and cannot be written by any client', async () => {
  const owner = googleCtx('export-owner','iamahmedgamal.ag@gmail.com')
  const superAdmin = googleCtx('export-super')
  await env.withSecurityRulesDisabled(async context => {
    const db=context.firestore()
    await setDoc(doc(db,'admins','export-super@gmail.com'),{role:'superadmin',perms:{}})
    await setDoc(doc(db,'customerExportAudit','record'),{status:'started'})
  })
  await assertSucceeds(getDoc(doc(owner,'customerExportAudit','record')))
  await assertFails(getDoc(doc(superAdmin,'customerExportAudit','record')))
  await assertFails(getDoc(doc(g1,'customerExportAudit','record')))
  await assertFails(setDoc(doc(owner,'customerExportAudit','new-record'),{status:'completed'}))
})

test('clients cannot mint a family, reward grant, published policy, or catalog batch', async () => {
  const owner=googleCtx('release-owner','iamahmedgamal.ag@gmail.com')
  await assertFails(setDoc(doc(owner,'settings','entitlements'),{schemaVersion:1,freeChildren:999}))
  await assertFails(setDoc(doc(owner,'settings','liveControl'),{schemaVersion:1}))
  await assertFails(setDoc(doc(owner,'catalogImports','arbitrary'),{stage:'published'}))
  await assertFails(setDoc(doc(g1,'rewardGrants','g1','items','fake'),{kind:'theme',target:'royal_gold'}))
  await assertFails(setDoc(doc(g1,'families','forged'),{ownerUid:'g1',memberUids:['g1']}))
})
