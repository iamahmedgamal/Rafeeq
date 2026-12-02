#!/usr/bin/env node
// Rafeeq test-data cleanup. DRY RUN BY DEFAULT. Needs firebase-admin + a service account (owner runs it, never the agent).
//   node scripts/test-data-cleanup.mjs --sa key.json                       -> enumerate, write report, delete nothing
//   node scripts/test-data-cleanup.mjs --sa key.json --confirm ids.json    -> delete ONLY the uids/doc paths listed in ids.json
// Only records the owner put in ids.json are ever deleted. Heuristics below only PROPOSE candidates.
import fs from 'node:fs'
import admin from 'firebase-admin'
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
const sa = arg('--sa'), confirmFile = arg('--confirm')
const LAUNCH = new Date('2026-12-02T19:15:00+02:00') // real data starts here
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(sa, 'utf8'))) })
const db = admin.firestore()
const TEST_RE = /(^|[^a-z])(test|tester|demo|dummy|seed|fake|sample|qa)([^a-z]|$)|example\.com|mailinator|@test\./i
// collection -> time field used to split "before launch" vs "after launch"
const COLLS = {
  users: 'firstSeen', presence: 'lastSeen', tickets: 'createdAt', paymentRequests: 'createdAt', paymentReceipts: 'createdAt',
  userReports: 'createdAt', communityPosts: 'createdAt', communityProfiles: 'createdAt', barcodeMisses: 'lastSeenAt',
  barcodeWatchers: 'createdAt', referrals: 'createdAt', promoRedemptions: 'createdAt', aiConversations: 'createdAt',
  aiUsageLogs: 'createdAt', pointsLedger: 'createdAt', subscriptions: 'createdAt', events: 'createdAt', fcmTokens: 'updatedAt',
}
const ms = (v) => v?.toMillis ? v.toMillis() : typeof v === 'number' ? v : v ? Date.parse(v) || null : null
const flat = (d) => JSON.stringify(d)
const report = { generatedAt: new Date().toISOString(), launch: LAUNCH.toISOString(), collections: {} }
const proposed = [] // {path, why}
for (const [name, tf] of Object.entries(COLLS)) {
  const snap = await db.collection(name).get()
  const c = { total: snap.size, afterLaunch: 0, beforeLaunch: 0, noTime: 0, proposedTest: 0, ambiguous: [] }
  for (const d of snap.docs) {
    const t = ms(d.get(tf)), data = d.data()
    const looksTest = TEST_RE.test(flat(data)) || TEST_RE.test(d.id)
    if (t == null) c.noTime++; else if (t >= LAUNCH.getTime()) c.afterLaunch++; else c.beforeLaunch++
    const before = t != null && t < LAUNCH.getTime()
    if (before && looksTest) { c.proposedTest++; proposed.push({ path: d.ref.path, why: 'before launch + test-like text', email: data.email || null }) }
    else if (before || looksTest) c.ambiguous.push({ path: d.ref.path, email: data.email || null, name: data.name || null, ts: t ? new Date(t).toISOString() : null, looksTest })
  }
  report.collections[name] = c
}
fs.writeFileSync('cleanup-report.json', JSON.stringify({ ...report, proposed }, null, 2))
console.log('Per collection (total / before launch / after launch / proposed test / ambiguous):')
for (const [n, c] of Object.entries(report.collections)) console.log(n.padEnd(20), c.total, c.beforeLaunch, c.afterLaunch, c.proposedTest, c.ambiguous.length)
if (!confirmFile) { console.log('DRY RUN. Nothing deleted. Review cleanup-report.json, copy the paths to delete into ids.json: {"paths":[...],"authUids":[...]}'); process.exit(0) }
const ids = JSON.parse(fs.readFileSync(confirmFile, 'utf8'))
const done = { deletedDocs: {}, deletedAuth: 0, failed: [] }
for (const p of ids.paths || []) {
  try { await db.doc(p).delete(); const k = p.split('/')[0]; done.deletedDocs[k] = (done.deletedDocs[k] || 0) + 1 } catch (e) { done.failed.push({ p, e: String(e) }) }
}
for (const uid of ids.authUids || []) {
  try { await admin.auth().deleteUser(uid); done.deletedAuth++ } catch (e) { done.failed.push({ uid, e: String(e) }) }
}
fs.writeFileSync('cleanup-audit.json', JSON.stringify({ at: new Date().toISOString(), ...done }, null, 2))
console.log('DELETED (audit trail in cleanup-audit.json):', JSON.stringify(done))
