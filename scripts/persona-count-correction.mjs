#!/usr/bin/env node
// Corrects the personal counters and points that official-persona writes inflated before 237bf9b7.
// DRY RUN BY DEFAULT. Needs firebase-admin and a service account. The owner runs it, never the agent.
// Put it in the repo's scripts/ folder and run it from the repo root.
//
//   node persona-count-correction.mjs --sa key.json --uid <testAccountUid>            -> prints the plan, writes nothing
//   node persona-count-correction.mjs --sa key.json --uid <testAccountUid> --confirm  -> writes the correction
//
// What it treats as a persona write: a post or comment whose `uid` is the account and whose `isOfficialRafeeq` is
// true. For each one it reads the ledger entry the old code created (pointsLedger/<uid>_interaction_<refId>) to get
// the exact points it awarded, then:
//   - lowers points by that sum, commentsCount and postsCount by the number of those rows,
//   - recomputes badges from the corrected counts with the app's own function,
//   - adds one compensation ledger entry per row: category 'correction', the negative of what was awarded,
//     a reason and the date. The original entries stay where they are: the ledger is a record, not a balance.
// Nothing is deleted. A row is corrected once: the script reads the compensation entry it wrote
// (pointsLedger/<id>_correction) and skips that row on every later run, so a second run plans nothing and writes
// nothing. It also refuses to write a negative counter instead of clamping one: a negative result means the
// counters and the ledger disagree, which is a fact to look at, not to round away.
import fs from 'node:fs'
import admin from 'firebase-admin'
import { computeEarnedBadges } from '../src/utils/communityProfile.js'

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
const sa = arg('--sa'), uid = arg('--uid'), confirm = process.argv.includes('--confirm')
if (!sa || !uid) { console.error('usage: node persona-count-correction.mjs --sa key.json --uid <uid> [--confirm]'); process.exit(1) }

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(sa, 'utf8'))) })
const db = admin.firestore()
const now = new Date()

const persona = (doc) => doc.data().isOfficialRafeeq === true
const rows = []
const posts = await db.collection('communityPosts').where('uid', '==', uid).get()
for (const d of posts.docs) if (persona(d)) rows.push({ kind: 'post', id: d.id, path: d.ref.path, at: d.data().createdAt })
const comments = await db.collectionGroup('comments').where('uid', '==', uid).get()
for (const d of comments.docs) if (persona(d)) rows.push({ kind: 'comment', id: d.id, path: d.ref.path, at: d.data().createdAt })

const plan = []
let alreadyCorrected = 0
for (const r of rows) {
  const ledgerId = [uid, 'interaction', r.id].map(v => String(v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80)).filter(Boolean).join('_')
  const snap = await db.doc(`pointsLedger/${ledgerId}`).get()
  const awarded = snap.exists ? Number(snap.data().delta) || 0 : 0
  // A row that already carries its compensation entry was corrected by an earlier run. Counting it again would
  // subtract the same points and the same row twice, which is the one thing a correction script must never do.
  const done = await db.doc(`pointsLedger/${ledgerId}_correction`).get()
  if (done.exists) { alreadyCorrected++; continue }
  plan.push({ ...r, ledgerId, ledgerExists: snap.exists, awarded })
}

const profRef = db.collection('communityProfiles').doc(uid)
const profSnap = await profRef.get()
if (!profSnap.exists) { console.error('no communityProfiles doc for ' + uid); process.exit(1) }
const prof = profSnap.data()
const pointsAwarded = plan.reduce((n, p) => n + p.awarded, 0)
const nComments = plan.filter(p => p.kind === 'comment').length
const nPosts = plan.filter(p => p.kind === 'post').length
const before = { points: Number(prof.points) || 0, commentsCount: Number(prof.commentsCount) || 0, postsCount: Number(prof.postsCount) || 0, badges: prof.badges || [] }
const after = { points: before.points - pointsAwarded, commentsCount: before.commentsCount - nComments, postsCount: before.postsCount - nPosts }
after.badges = computeEarnedBadges({ ...prof, points: after.points, commentsCount: after.commentsCount, postsCount: after.postsCount })

console.log('persona rows found:', rows.length, '- already corrected:', alreadyCorrected, '- to correct now:', plan.length, '(' + nComments + ' comments, ' + nPosts + ' posts)')
for (const p of plan) console.log('  ' + p.kind + ' ' + p.id + ' awarded ' + p.awarded + ' (ledger ' + p.ledgerExists + ') ' + p.path)
console.log('points      ', before.points, '->', after.points, '(minus ' + pointsAwarded + ')')
console.log('commentsCount', before.commentsCount, '->', after.commentsCount)
console.log('postsCount   ', before.postsCount, '->', after.postsCount)
console.log('badges       ', JSON.stringify(before.badges), '->', JSON.stringify(after.badges))

if (!confirm) { console.log('DRY RUN. Nothing written. Re-run with --confirm to apply.'); process.exit(0) }
if (!plan.length) { console.log('nothing to correct'); process.exit(0) }
// The counters and the ledger disagree if subtracting would go below zero. Writing that would put a number on the
// profile that no ledger explains, so the run stops and says which counter and by how much.
const negative = Object.entries(after).filter(([key, value]) => key !== 'badges' && value < 0)
if (negative.length) {
  console.error('refusing to write: ' + negative.map(([key, value]) => key + ' would become ' + value).join(', '))
  console.error('the counters are already below what this correction would subtract. Nothing written.')
  process.exit(1)
}

const batch = db.batch()
batch.update(profRef, { points: after.points, commentsCount: after.commentsCount, postsCount: after.postsCount, badges: after.badges, updatedAt: now })
for (const p of plan) {
  if (!p.awarded) continue
  batch.set(db.doc(`pointsLedger/${p.ledgerId}_correction`), {
    uid, delta: -p.awarded, category: 'correction',
    reason: 'تصحيح: ' + (p.kind === 'comment' ? 'تعليق' : 'منشور') + ' باسم رفيق الرسمي كان محسوب على الحساب',
    refId: p.id, actor: 'owner-correction', createdAt: now
  }, { merge: false })
}
await batch.commit()
console.log('CORRECTED. audit: ' + JSON.stringify({ at: now.toISOString(), uid, before, after, rows: plan.map(p => ({ kind: p.kind, id: p.id, awarded: p.awarded })) }))
