import { handleProducts, handlePublicProducts } from '../server/_products.js'
import { handleCatalogImport } from '../server/_catalogImport.js'
import { handlePublishedSettings } from '../server/_publishedSettings.js'
import { handleAuthDirectory } from '../server/_authDirectory.js'
import { handleCustomerExport } from '../server/_customerExport.js'
import { applyCors } from '../server/_cors.js'
import { handleAuthStats } from '../server/_adminStats.js'
import { handleAndroidRelease } from '../server/_androidRelease.js'
import { docPath, fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, verifyUserToken } from '../server/_firebaseAdmin.js'

export const config = { maxDuration: 60 }

// Collections keyed by uid that are deleted outright.
export const UID_DOCS = ['communityProfiles', 'users', 'fcmTokens', 'presence', 'subscriptions', 'communityModeration']
export const RATE_LIMIT_PREFIXES = ['promo_', 'family_', 'transit_', 'comm_', 'post_', 'ai_', 'payment_']
const DELETED_NAME = 'عضو محذوف'

// Plans what happens to one shared family when a member deletes their account.
export function planFamilyExit(fam, uid) {
  const members = (Array.isArray(fam.memberUids) ? fam.memberUids : []).filter(x => x !== uid)
  if (!members.length) return { action: 'delete' }
  const out = { memberUids: members }
  if (fam.ownerUid === uid) out.ownerUid = members[0]
  return { action: 'update', fields: out }
}

async function runQuery(base, headers, collectionId, field, op, value, allDescendants = false, parent = '') {
  const filterValue = typeof value === 'string' ? { stringValue: value } : value
  const r = await fetch(`${base}${parent ? '/' + parent : ''}:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId, allDescendants }],
        where: { fieldFilter: { field: { fieldPath: field }, op, value: filterValue } },
        limit: 500
      }
    })
  })
  if (!r.ok) return []
  return (await r.json()).filter(x => x.document).map(x => x.document)
}

async function listChildren(base, headers, path, collectionId) {
  const r = await fetch(`${base}/${path}/${collectionId}?pageSize=300`, { headers })
  if (!r.ok) return []
  return (await r.json()).documents || []
}

async function commitAll(base, headers, writes) {
  for (let i = 0; i < writes.length; i += 400) {
    const r = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: writes.slice(i, i + 400) }) })
    if (!r.ok) throw new Error(`commit failed: ${r.status} ${await r.text()}`)
  }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method === 'GET' && req.query?.action === 'android_release') return handleAndroidRelease(res)
  if (req.method === 'GET' && req.query?.action === 'products_public') return handlePublicProducts(req,res)
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('catalog_')) return handleCatalogImport(req,res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('product_')) return handleProducts(req, res)
  if (req.body?.action === 'publish_settings') return handlePublishedSettings(req, res)
  if (req.body?.action === 'auth_directory') return handleAuthDirectory(req, res)
  if (req.body?.action === 'customer_export') return handleCustomerExport(req, res)
  if ((req.body || {}).action === 'auth_stats') return handleAuthStats(req, res)
  if ((req.body || {}).action !== 'delete_account' || req.body?.confirm !== true) return res.status(400).json({ error: 'Unknown action' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })
  const user = await verifyUserToken(req)
  if (!user || !isSafeId(user.uid)) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
  const uid = user.uid

  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${root}`
  try {
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    const nowIso = new Date().toISOString()
    const writes = []
    const del = name => writes.push({ delete: name })

    // Username reservation
    const pr = await fetch(`${base}/${docPath('communityProfiles', uid)}`, { headers })
    if (pr.ok) {
      const prof = fromFsDoc(await pr.json())
      if (prof.username && isSafeId(prof.username)) del(`${root}/usernames/${prof.username}`)
    }
    for (const c of UID_DOCS) del(`${root}/${c}/${uid}`)
    for (const p of RATE_LIMIT_PREFIXES) del(`${root}/rateLimits/${p}${uid}`)

    // Support tickets and their message threads
    for (const t of await runQuery(base, headers, 'tickets', 'uid', 'EQUAL', uid)) {
      const tPath = t.name.slice(t.name.indexOf('/documents/') + 11)
      for (const m of await listChildren(base, headers, tPath, 'thread')) del(m.name)
      del(t.name)
    }
    // Bookmarks and votes
    // Saved assistant conversations
    for (const d of await runQuery(base, headers, 'aiConversations', 'uid', 'EQUAL', uid)) del(d.name)
    // Per-day AI rate-limit counters (ai_{uid}_{date}) and the referral code reservation
    for (const d of await runQuery(base, headers, 'rateLimits', 'uid', 'EQUAL', uid)) del(d.name)
    for (const d of await runQuery(base, headers, 'referralCodes', 'uid', 'EQUAL', uid)) del(d.name)
    for (const c of ['communityBookmarks', 'communityVotes']) {
      for (const d of await runQuery(base, headers, c, 'uid', 'EQUAL', uid)) del(d.name)
    }
    // Community posts and comments: content removed, authorship anonymised (threads stay readable for others)
    for (const d of await runQuery(base, headers, 'communityPosts', 'uid', 'EQUAL', uid)) {
      writes.push(partialUpdateWrite(d.name, { uid: '', title: '', body: '', authorName: DELETED_NAME, authorUsername: '', authorAvatar: 'av_1', authorNameColor: '', authorCustomTag: null, status: 'deleted_by_user', updatedAt: nowIso }))
    }
    for (const d of await runQuery(base, headers, 'comments', 'uid', 'EQUAL', uid, true)) {
      writes.push(partialUpdateWrite(d.name, { uid: '', body: '', authorName: DELETED_NAME, authorUsername: '', authorAvatar: 'av_1', authorNameColor: '', authorCustomTag: null, status: 'deleted_by_user' }))
    }
    // Payment requests are kept for bookkeeping but stripped of personal data
    for (const d of await runQuery(base, headers, 'paymentRequests', 'uid', 'EQUAL', uid)) {
      const paymentId=d.name.split('/').at(-1)
      del(`${root}/paymentReceipts/${paymentId}`)
      for(const reply of fromFsDoc(d).replies||[]){
        if(isSafeId(reply.attachmentId))del(`${root}/paymentReceipts/${reply.attachmentId}`)
      }
      del(`${root}/messages/payment_${paymentId}`)
      writes.push(partialUpdateWrite(d.name, { uid: '', email: '', displayName: '', username: '', device: '', receiptData: '', payerAccount: '', txRef: '', replies: [], hasReceipt: false, accountDeletedAt: nowIso }))
    }
    // Shared families: leave, hand over ownership, or delete an empty family with its logs
    for (const f of await runQuery(base, headers, 'families', 'memberUids', 'ARRAY_CONTAINS', uid)) {
      const plan = planFamilyExit(fromFsDoc(f), uid)
      const fPath = f.name.slice(f.name.indexOf('/documents/') + 11)
      if (plan.action === 'delete') {
        for (const sub of ['medLogs', 'audit']) for (const d of await listChildren(base, headers, fPath, sub)) del(d.name)
        del(f.name)
      } else {
        writes.push(partialUpdateWrite(f.name, { ...plan.fields, [`members.${uid}`]: undefined, updatedAt: nowIso }))
      }
    }

    // Anonymous deletion counter for the dashboard (no uid, email or name is kept)
    writes.push({ update: { name: `${root}/accountDeletions/${uid.slice(0, 4)}_${Date.now()}`, fields: { ts: { stringValue: nowIso }, provider: { stringValue: user.email ? 'google.com' : 'anonymous' } } } })
    await commitAll(base, headers, writes)

    // Finally remove the sign-in account itself (admin API, so no "recent login" is required).
    const idToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform'])
    const ar = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:delete`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ localId: uid })
    })
    if (!ar.ok) throw new Error(`auth delete failed: ${ar.status}`)
    return res.status(200).json({ ok: true, removed: writes.length })
  } catch (e) {
    return serverError(res, e)
  }
}
