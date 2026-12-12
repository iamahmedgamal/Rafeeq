import { randomUUID } from 'node:crypto'
import { handleProducts, handlePublicProducts } from '../server/_products.js'
import { handleCatalogImport } from '../server/_catalogImport.js'
import { handlePublishedSettings } from '../server/_publishedSettings.js'
import { handleAuthDirectory } from '../server/_authDirectory.js'
import { handleCustomerExport } from '../server/_customerExport.js'
import { handleOfficeCatalog } from '../server/_officesCatalog.js'
import { applyCors } from '../server/_cors.js'
import { handleAuthStats } from '../server/_adminStats.js'
import { handleStatsSnapshot, handleStatsSummary } from '../server/_statsSnapshot.js'
import { handleAndroidRelease } from '../server/_androidRelease.js'
import { createFirestoreAccess, handlePackManifest, handlePack, handleLiveControl, handleAppUpdate, handlePublishPacks, handlePackPreview } from '../server/_packs.js'
import { handleHijriMonths } from '../server/_hijriMonthsApi.js'
import { handleNotificationTemplates } from '../server/_notificationTemplatesApi.js'
import { docPath, fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, verifyUserToken } from '../server/_firebaseAdmin.js'

export const config = { maxDuration: 60 }

// Collections keyed by uid that are deleted outright.
export const UID_DOCS = ['communityProfiles', 'users', 'fcmTokens', 'presence', 'subscriptions', 'communityModeration', 'pointsBalances', 'leaderboardPreferences']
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

function validFields(fields) {
  return !!fields && typeof fields==='object' && !Array.isArray(fields) && Object.values(fields).every(validValue)
}
function validValue(value) {
  if(!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length!==1)return false
  if('stringValue' in value)return typeof value.stringValue==='string'
  if('booleanValue' in value)return typeof value.booleanValue==='boolean'
  if('nullValue' in value)return value.nullValue===null || value.nullValue==='NULL_VALUE'
  if('integerValue' in value)return /^-?\d+$/.test(String(value.integerValue))
  if('doubleValue' in value)return typeof value.doubleValue==='number' || ['NaN','Infinity','-Infinity'].includes(value.doubleValue)
  if('timestampValue' in value)return typeof value.timestampValue==='string' && Number.isFinite(Date.parse(value.timestampValue))
  if('referenceValue' in value)return typeof value.referenceValue==='string'
  if('bytesValue' in value)return typeof value.bytesValue==='string'
  if('geoPointValue' in value)return !!value.geoPointValue && typeof value.geoPointValue.latitude==='number' && typeof value.geoPointValue.longitude==='number'
  if('arrayValue' in value)return !!value.arrayValue && typeof value.arrayValue==='object' && !Array.isArray(value.arrayValue) && Object.keys(value.arrayValue).every(k=>k==='values') && (value.arrayValue.values===undefined || (Array.isArray(value.arrayValue.values)&&value.arrayValue.values.every(validValue)))
  if('mapValue' in value)return !!value.mapValue && typeof value.mapValue==='object' && !Array.isArray(value.mapValue) && Object.keys(value.mapValue).every(k=>k==='fields') && (value.mapValue.fields===undefined || validFields(value.mapValue.fields))
  return false
}
function validDocument(document, base) {
  const prefix = base.replace('https://firestore.googleapis.com/v1/', '') + '/'
  return !!document && typeof document === 'object' && !Array.isArray(document)
    && typeof document.name === 'string' && document.name.startsWith(prefix)
    && document.name.slice(prefix.length).split('/').length % 2 === 0
    && document.name.slice(prefix.length).split('/').every(Boolean)
    && (document.fields === undefined || validFields(document.fields))
}

export async function runQuery(base, headers, collectionId, field, op, value, allDescendants = false, parent = '', fetcher=globalThis.fetch) {
  const fetch=fetcher
  const filterValue = typeof value === 'string' ? { stringValue: value } : value
  const r = await fetch(`${base}${parent ? '/' + parent : ''}:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId, allDescendants }],
        where: { fieldFilter: { field: { fieldPath: field }, op, value: filterValue } },
        limit: 501
      }
    })
  })
  if (!r.ok) throw new Error('Deletion query unavailable')
  const body=await r.json()
  if(!Array.isArray(body)||!body.length||body.some(x=>!x || typeof x!=='object' || Array.isArray(x) || Object.keys(x).some(k=>!['document','readTime','done','skippedResults'].includes(k)) || x.error || (x.document ? !validDocument(x.document,base) : typeof x.readTime!=='string')))throw new Error('Deletion query invalid')
  const rows=body.filter(x=>x.document).map(x=>x.document)
  const scope=base.replace('https://firestore.googleapis.com/v1/','')+(parent?'/'+parent:'')+'/'
  if(rows.some(d=>allDescendants ? d.name.split('/').at(-2)!==collectionId : !d.name.startsWith(scope+collectionId+'/') || d.name.slice((scope+collectionId+'/').length).includes('/')))throw new Error('Deletion query outside scope')
  if(rows.length>500)throw new Error('Deletion scope exceeds safe limit')
  return rows
}

export async function listChildren(base, headers, path, collectionId,fetcher=globalThis.fetch) {
  const fetch=fetcher
  const r = await fetch(`${base}/${path}/${collectionId}?pageSize=500`, { headers })
  if(!r.ok)throw new Error('Deletion children unavailable')
  const body=await r.json()
  if(!body || typeof body!=='object' || Array.isArray(body) || Object.keys(body).some(k=>!['documents','nextPageToken'].includes(k)) || body.error)throw new Error('Deletion children invalid')
  if(body.nextPageToken)throw new Error('Deletion children exceed safe limit')
  if(body.documents!==undefined&&(!Array.isArray(body.documents)||body.documents.some(d=>!validDocument(d,base))))throw new Error('Deletion children invalid')
  const documents=body.documents||[]
  const scope=base.replace('https://firestore.googleapis.com/v1/','')+'/'+path+'/'+collectionId+'/'
  if(documents.some(d=>!d.name.startsWith(scope)||d.name.slice(scope.length).includes('/')))throw new Error('Deletion children outside scope')
  return documents
}

const COMMIT_CHUNK=400,MAX_DELETION_WRITES=5000
export async function commitAll(base, headers, writes,fetcher=globalThis.fetch) {
  const fetch=fetcher
  if(writes.length>MAX_DELETION_WRITES)throw new Error('Deletion scope requires separate processing')
  if(!writes.length)return
  // Firestore allows 500 writes per commit. Heavy accounts are split into 400-write commits sent in order. Every commit is
  // verified before the next one starts, and any failure stops here, before the sign-in account is removed. Deletes and
  // anonymising updates are idempotent, so a retry of the deletion continues where it stopped.
  for(let i=0;i<writes.length;i+=COMMIT_CHUNK){
    const chunk=writes.slice(i,i+COMMIT_CHUNK)
    const r=await fetch(`${base}:commit`,{method:'POST',headers,body:JSON.stringify({writes:chunk})})
    if(!r.ok)throw new Error('Deletion data commit failed')
    const result=await r.json()
    if(!result || result.error || typeof result.commitTime!=='string' || !Number.isFinite(Date.parse(result.commitTime)) || !Array.isArray(result.writeResults) || result.writeResults.length!==chunk.length || result.writeResults.some(x=>!x || typeof x!=='object' || Array.isArray(x) || x.error))throw new Error('Deletion data commit unconfirmed')
  }
}

// The pack endpoints are public reads: there is no user to verify, only a service account and one access token per
// request. Built lazily so a request that never touches a pack never pays for it.
function packAccess(serviceAccount, accessToken) {
  const sa = serviceAccount()
  if (!sa) return null
  let token = null
  return createFirestoreAccess(sa, { accessToken: () => (token || (token = accessToken(sa, ['https://www.googleapis.com/auth/datastore']))) })
}

export function createAccountHandler({fetcher=globalThis.fetch,serviceAccount=getServiceAccount,verifyToken=verifyUserToken,accessToken=getGoogleAccessToken}={}){
const fetch=fetcher
return async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method === 'GET' && req.query?.action === 'android_release') return handleAndroidRelease(res)
  if (req.method === 'GET' && req.query?.action === 'products_public') return handlePublicProducts(req,res)
  if (req.method === 'GET' && ['pack_manifest', 'pack', 'live_control', 'app_update'].includes(req.query?.action)) {
    const access = packAccess(serviceAccount, accessToken)
    if (!access) return res.status(503).json({ error: 'service_unavailable' })
    if (req.query.action === 'pack_manifest') return handlePackManifest(req, res, access)
    if (req.query.action === 'pack') return handlePack(req, res, access)
    if (req.query.action === 'app_update') return handleAppUpdate(req, res, access)
    return handleLiveControl(req, res, access)
  }
  if (req.method === 'GET' && typeof req.query?.action === 'string' && req.query.action.startsWith('hijri_')) return handleHijriMonths(req, res)
  if (typeof req.query?.action === 'string' && req.query.action.startsWith('notification_templates_')) return handleNotificationTemplates(req, res)
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('offices_catalog_')) return handleOfficeCatalog(req, res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('catalog_')) return handleCatalogImport(req,res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('product_')) return handleProducts(req, res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('hijri_')) return handleHijriMonths(req, res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('notification_templates_')) return handleNotificationTemplates(req, res)
  if (req.body?.action === 'publish_settings') return handlePublishedSettings(req, res)
  if (req.body?.action === 'pack_preview') {
    const access = packAccess(serviceAccount, accessToken)
    if (!access) return res.status(503).json({ error: 'service_unavailable' })
    return handlePackPreview(req, res, access)
  }
  if (req.body?.action === 'publish_packs') {
    const access = packAccess(serviceAccount, accessToken)
    if (!access) return res.status(503).json({ error: 'service_unavailable' })
    return handlePublishPacks(req, res, access)
  }
  if (req.body?.action === 'auth_directory') return handleAuthDirectory(req, res)
  if (req.body?.action === 'customer_export') return handleCustomerExport(req, res)
  if ((req.body || {}).action === 'auth_stats') return handleAuthStats(req, res)
  if ((req.body || {}).action === 'stats_snapshot') return handleStatsSnapshot(req, res)
  if ((req.body || {}).action === 'stats_summary') return handleStatsSummary(req, res)
  if ((req.body || {}).action !== 'delete_account' || req.body?.confirm !== true) return res.status(400).json({ error: 'Unknown action' })
  const sa = serviceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })
  const user = await verifyToken(req)
  if (!user || !isSafeId(user.uid)) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
  const uid = user.uid

  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${root}`
  try {
    const token = await accessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    const nowIso = new Date().toISOString()
    const writes = []
    const del = name => writes.push({ delete: name })

    // Username reservation
    const pr = await fetch(`${base}/${docPath('communityProfiles', uid)}`, { headers })
    if(!pr.ok&&pr.status!==404)throw new Error('Deletion profile unavailable')
    if (pr.ok) {
      const profileDocument=await pr.json()
      if(!validDocument(profileDocument,base)||profileDocument.name!==root+'/communityProfiles/'+uid)throw new Error('Deletion profile invalid')
      if(profileDocument.fields?.username && (typeof profileDocument.fields.username.stringValue!=='string' || !isSafeId(profileDocument.fields.username.stringValue)))throw new Error('Deletion username invalid')
      const prof = fromFsDoc(profileDocument)
      if (prof.username && isSafeId(prof.username)) del(`${root}/usernames/${prof.username}`)
    }
    for (const c of UID_DOCS) del(`${root}/${c}/${uid}`)
    for (const p of RATE_LIMIT_PREFIXES) del(`${root}/rateLimits/${p}${uid}`)

    // Account-scoped rewards are subcollections: deleting their parent is not recursive.
    for (const grant of await listChildren(base, headers, `rewardGrants/${uid}`, 'items', fetcher)) del(grant.name)
    del(`${root}/rewardGrants/${uid}`)

    // Support tickets and their message threads
    for (const t of await runQuery(base, headers, 'tickets', 'uid', 'EQUAL', uid, false, '', fetcher)) {
      const tPath = t.name.slice(t.name.indexOf('/documents/') + 11)
      for (const m of await listChildren(base, headers, tPath, 'thread',fetcher)) del(m.name)
      del(t.name)
    }
    // Bookmarks and votes
    // Saved assistant conversations
    for (const d of await runQuery(base, headers, 'aiConversations', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    // Per-day AI rate-limit counters (ai_{uid}_{date}) and the referral code reservation
    for (const d of await runQuery(base, headers, 'rateLimits', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    for (const d of await runQuery(base, headers, 'referralCodes', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    // Opt-in barcode notifications (barcodeWatchers/<uid>_<gtin>) belong to the account
    for (const d of await runQuery(base, headers, 'barcodeWatchers', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    // Points ledger lines are the account's own history. Records kept for abuse control (Play token link,
    // promo redemption, transit reports) stay but lose the link to the person.
    for (const d of await runQuery(base, headers, 'pointsLedger', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    for (const d of await runQuery(base, headers, 'userReports', 'reporterUid', 'EQUAL', uid, false, '', fetcher)) writes.push(partialUpdateWrite(d.name, { reporterUid: '', accountDeletedAt: nowIso }))
    for (const c of ['playPurchases', 'promoRedemptions', 'transitReports']) {
      for (const d of await runQuery(base, headers, c, 'uid', 'EQUAL', uid, false, '', fetcher)) writes.push(partialUpdateWrite(d.name, { uid: '', email: '', accountDeletedAt: nowIso }))
    }
    for (const c of ['communityBookmarks', 'communityVotes']) {
      for (const d of await runQuery(base, headers, c, 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    }
    // Community posts and comments: content removed, authorship anonymised (threads stay readable for others)
    for (const d of await runQuery(base, headers, 'communityPosts', 'uid', 'EQUAL', uid, false, '', fetcher)) {
      writes.push(partialUpdateWrite(d.name, { uid: '', title: '', body: '', authorName: DELETED_NAME, authorUsername: '', authorAvatar: 'av_1', authorFrame: '', authorGender: '', authorNameColor: '', authorCustomTag: null, authorIsPro: false, authorPoints: 0, authorVerified: false, status: 'deleted_by_user', updatedAt: nowIso }))
    }
    for (const d of await runQuery(base, headers, 'comments', 'uid', 'EQUAL', uid, true, '', fetcher)) {
      writes.push(partialUpdateWrite(d.name, { uid: '', body: '', authorName: DELETED_NAME, authorUsername: '', authorAvatar: 'av_1', authorFrame: '', authorGender: '', authorNameColor: '', authorCustomTag: null, authorIsPro: false, authorPoints: 0, authorVerified: false, status: 'deleted_by_user' }))
    }
    // Payment requests are kept for bookkeeping but stripped of personal data
    for (const d of await runQuery(base, headers, 'paymentRequests', 'uid', 'EQUAL', uid, false, '', fetcher)) {
      const paymentId=d.name.split('/').at(-1)
      if(!isSafeId(paymentId))throw new Error('Deletion payment identity invalid')
      del(`${root}/paymentReceipts/${paymentId}`)
      const payment=fromFsDoc(d)
      if(payment.replies!==undefined && (!Array.isArray(payment.replies)||payment.replies.some(reply=>!reply || typeof reply!=='object' || Array.isArray(reply) || (reply.attachmentId!==undefined && !isSafeId(reply.attachmentId)))))throw new Error('Deletion payment shape invalid')
      for(const reply of payment.replies||[]){
        if(isSafeId(reply.attachmentId))del(`${root}/paymentReceipts/${reply.attachmentId}`)
      }
      del(`${root}/messages/payment_${paymentId}`)
      writes.push(partialUpdateWrite(d.name, { uid: '', email: '', displayName: '', username: '', device: '', receiptData: '', payerAccount: '', txRef: '', replies: [], hasReceipt: false, accountDeletedAt: nowIso }))
    }
    // Shared families: leave, hand over ownership, or delete an empty family with its logs
    for (const f of await runQuery(base, headers, 'families', 'memberUids', 'ARRAY_CONTAINS', uid, false, '', fetcher)) {
      const family=fromFsDoc(f)
      if(!Array.isArray(family.memberUids)||!family.memberUids.includes(uid)||family.memberUids.some(member=>!isSafeId(member))||!isSafeId(family.ownerUid)||!family.memberUids.includes(family.ownerUid))throw new Error('Deletion family shape invalid')
      const plan = planFamilyExit(family, uid)
      const fPath = f.name.slice(f.name.indexOf('/documents/') + 11)
      if (plan.action === 'delete') {
        for (const sub of ['medLogs', 'audit']) for (const d of await listChildren(base, headers, fPath, sub,fetcher)) del(d.name)
        del(f.name)
      } else {
        writes.push(partialUpdateWrite(f.name, { ...plan.fields, [`members.${uid}`]: undefined, updatedAt: nowIso }))
      }
    }

    // Anonymous deletion counter for the dashboard (no uid, email or name is kept)
    writes.push({ update: { name: `${root}/accountDeletions/${randomUUID()}`, fields: { ts: { stringValue: nowIso }, provider: { stringValue: user.email ? 'google.com' : 'anonymous' } } } })
    const unique=[...new Map(writes.map(w=>[w.delete||w.update.name,w])).values()]
    await commitAll(base, headers, unique,fetcher)

    // Finally remove the sign-in account itself (admin API, so no "recent login" is required).
    const idToken = await accessToken(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform'])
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

}
export default createAccountHandler()
