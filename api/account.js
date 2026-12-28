import { createHash, randomUUID } from 'node:crypto'
import { secretMatches, secretMatchReason } from '../server/_statsSnapshot.js'
import { handleProducts, handlePublicProducts } from '../server/_products.js'
import { handleCatalogImport } from '../server/_catalogImport.js'
import { handleOwnerGrant } from '../server/_ownerGrantHandler.js'
import { handlePublishedSettings } from '../server/_publishedSettings.js'
import { handleAuthDirectory } from '../server/_authDirectory.js'
import { handleCustomerExport } from '../server/_customerExport.js'
import { handleOfficeCatalog } from '../server/_officesCatalog.js'
import { createAccountAdminHandler } from '../server/_accountAdminLookup.js'
import { applyCors } from '../server/_cors.js'
import { handleAuthStats } from '../server/_adminStats.js'
import { handleStatsSnapshot, handleStatsSummary } from '../server/_statsSnapshot.js'
import { handleAndroidRelease } from '../server/_androidRelease.js'
import { createGithubReleases, handleGithubReleases } from '../server/_githubReleases.js'
import { createFirestoreAccess, handlePackManifest, handlePack, handleLiveControl, handlePublishPacks, handlePackPreview, handleAppUpdate, handleSiteSettings } from '../server/_packs.js'
import { handleHijriMonths } from '../server/_hijriMonthsApi.js'
import { handleNotificationTemplates } from '../server/_notificationTemplatesApi.js'
import { docPath, fcmMessage, fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsDoc, verifyUserToken } from '../server/_firebaseAdmin.js'
import { requireStaff } from '../server/_auth.js'
import { handleSuggestions } from '../server/_suggestionsApi.js'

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
  // One query used to ask for 501 rows and then refuse anything above 500, so a member with 501 tickets, posts, votes
  // or ledger lines could not delete their account at all: the request stayed `failed` and every daily retry failed the
  // same way. The read is paged now; the safety cap sits on the total instead of on a single page.
  const rows=[]
  for (let offset = 0; ; offset += QUERY_PAGE) {
    const r = await fetch(`${base}${parent ? '/' + parent : ''}:runQuery`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId, allDescendants }],
          where: { fieldFilter: { field: { fieldPath: field }, op, value: filterValue } },
          limit: QUERY_PAGE,
          offset
        }
      })
    })
    if (!r.ok) throw new Error('Deletion query unavailable')
    const body=await r.json()
    if(!Array.isArray(body)||!body.length||body.some(x=>!x || typeof x!=='object' || Array.isArray(x) || Object.keys(x).some(k=>!['document','readTime','done','skippedResults'].includes(k)) || x.error || (x.document ? !validDocument(x.document,base) : typeof x.readTime!=='string')))throw new Error('Deletion query invalid')
    const page=body.filter(x=>x.document).map(x=>x.document)
    const scope=base.replace('https://firestore.googleapis.com/v1/','')+(parent?'/'+parent:'')+'/'
    if(page.some(d=>allDescendants ? d.name.split('/').at(-2)!==collectionId : !d.name.startsWith(scope+collectionId+'/') || d.name.slice((scope+collectionId+'/').length).includes('/')))throw new Error('Deletion query outside scope')
    rows.push(...page)
    if(rows.length>MAX_QUERY_ROWS)throw new Error('Deletion scope exceeds safe limit')
    if(page.length<QUERY_PAGE)break
  }
  return rows
}

// A subcollection is read to the end. It used to refuse a collection with a next page token, so one member with more
// than 500 rows in a single subcollection could never delete their account: the request stayed `failed` and every daily
// retry failed the same way (25 Dec review). The scope check runs on every page, and the brake sits on the total.
export async function listChildren(base, headers, path, collectionId,fetcher=globalThis.fetch) {
  const fetch=fetcher
  const scope=base.replace('https://firestore.googleapis.com/v1/','')+'/'+path+'/'+collectionId+'/'
  const documents=[]
  const seenTokens=new Set()
  let pageToken=''
  for(;;){
    const page=pageToken?`&pageToken=${encodeURIComponent(pageToken)}`:''
    const r = await fetch(`${base}/${path}/${collectionId}?pageSize=500${page}`, { headers })
    if(!r.ok)throw new Error('Deletion children unavailable')
    const body=await r.json()
    if(!body || typeof body!=='object' || Array.isArray(body) || Object.keys(body).some(k=>!['documents','nextPageToken'].includes(k)) || body.error)throw new Error('Deletion children invalid')
    if(body.documents!==undefined&&(!Array.isArray(body.documents)||body.documents.some(d=>!validDocument(d,base))))throw new Error('Deletion children invalid')
    const rows=body.documents||[]
    if(rows.some(d=>!d.name.startsWith(scope)||d.name.slice(scope.length).includes('/')))throw new Error('Deletion children outside scope')
    documents.push(...rows)
    if(documents.length>MAX_CHILDREN_ROWS)throw new Error('Deletion children exceed safe limit')
    pageToken=typeof body.nextPageToken==='string'?body.nextPageToken:''
    if(!pageToken)break
    // A token that comes back unchanged is a read that is not advancing. Refusing it is the difference between a
    // deletion that says why it stopped and one that loops until the invocation dies.
    if(seenTokens.has(pageToken))throw new Error('Deletion children not advancing')
    seenTokens.add(pageToken)
  }
  return documents
}

const COMMIT_CHUNK=400,MAX_DELETION_WRITES=5000,QUERY_PAGE=300
// One collection's read stops here. The write cap is what splits a large account into passes; this is only a brake on a
// runaway scope, so it sits far above any real member's row count.
const MAX_QUERY_ROWS=25000
// One subcollection's children stop here. Like the query brake above it is a runaway guard, not a member limit: it sits
// far above any real account's ticket or post count.
const MAX_CHILDREN_ROWS=25000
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


// ---- Account-deletion queue ----
// A request is recorded first and executed after 7 days (or sooner by staff from the dashboard).
// States: requested -> executing -> executed (request doc scrubbed) | cancelled | failed (stays visible, retried daily).
export const DELETION_STATES = ['requested', 'executing', 'executed', 'cancelled', 'failed']
export const DELETION_DELAY_MS = 7 * 24 * 60 * 60 * 1000

async function fsContext(sa, accessToken) {
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${root}`
  const token = await accessToken(sa, ['https://www.googleapis.com/auth/datastore'])
  return { root, base, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
}
async function getDocOrNull(base, headers, path, fetcher) {
  const r = await fetcher(`${base}/${path}`, { headers })
  if (r.status === 404) return null
  if (!r.ok) throw new Error('Deletion request unavailable')
  const doc = await r.json()
  if (!validDocument(doc, base)) throw new Error('Deletion request invalid')
  return { doc, data: fromFsDoc(doc), updateTime: doc.updateTime }
}
// An audit row is permanent, and a person who asked us to delete their account should not be identifiable in one. The
// reference is a truncated hash: an operator holding a uid can still find the row by hashing it, and a reader of the
// collection learns nothing. (Account deletion review, 24 Dec 2026.)
export function accountRef(uid) {
  return createHash('sha256').update(String(uid || '')).digest('hex').slice(0, 16)
}
function auditWrite(root, fields, nowIso) {
  return { currentDocument: { exists: false }, update: { name: `${root}/auditLog/${randomUUID()}`, fields: { ...toFsDoc(fields), ts: { timestampValue: nowIso } } } }
}
function publicRequest(data) {
  if (!data) return null
  const { uid, email, name, requestedAt, scheduledFor, state, source, attempts, lastError, remindedAt, executedAt, executedBy, cancelledAt, lastAttemptAt } = data
  return { uid, email, name: typeof name === 'string' ? name.slice(0, 80) : '', requestedAt, scheduledFor, state, source, attempts: attempts || 0, lastError: lastError || '', remindedAt: remindedAt || '', executedAt: executedAt || '', executedBy: executedBy || '', cancelledAt: cancelledAt || '', lastAttemptAt: lastAttemptAt || '' }
}

// Data first, Auth last; every write is idempotent so a retry continues where a partial run stopped.
// The username reservation is released here, at execution, never at request time.
// `plan: true` runs the same reads and returns the same list of documents without writing one of them, so a uid-keyed
// read can say how many documents an account still has by asking the deletion path itself rather than re-implementing
// its scope. A count built from a second list would drift from the delete, and "0 documents left" would then be a
// statement about the wrong list (uid lookup, 24 Dec 2026).
export async function executeDeletion({ sa, uid, email, fetcher, accessToken, nowFn, plan = false }) {
  const fetch = fetcher
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${root}`
    const token = await accessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    const nowIso = nowFn().toISOString()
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

    // The opt-in encrypted vault cloud copy lives under users/{uid} (vaultCloud.js:
    // vaultDocs, vaultLock, vaultDeletes). Deleting users/{uid} above is not recursive,
    // so without this the sealed documents and lock would outlive the account.
    for (const sub of ['vaultDocs', 'vaultLock', 'vaultDeletes', 'sync', 'expenses', 'budgets', 'khatma', 'family', 'meds']) {
      for (const d of await listChildren(base, headers, `users/${uid}`, sub, fetcher)) del(d.name)
    }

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
    // P0 #3 (Muse, 22 Dec 2026): these rows carried the person's uid and outlived the account.
    // The split below is the rule the rest of this function already follows, applied to rows that were missed:
    //   - a row that is the person's own record is deleted (a suggestion they filed, an install/event line, one AI
    //     usage line, the referral row where they are the invitee);
    //   - a row that records something about other people is kept and stripped of the person, because deleting it would
    //     erase evidence someone else still needs: a report is the only record that content still on the site was
    //     reported, and a referral row where they were the inviter belongs to the invitee's ledger and their points.
    // Nothing here is guessed from a collection name: each query names the field the writer actually sets
    // (suggestions.uid, events.u, aiUsageLogs.uid, communityReports.reporterUid, referrals.inviteeUid/inviterUid).
    // Their own rows go: a suggestion they filed, an install/event row, one AI usage line.
    for (const d of await runQuery(base, headers, 'suggestions', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    for (const d of await runQuery(base, headers, 'events', 'u', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    for (const d of await runQuery(base, headers, 'aiUsageLogs', 'uid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    // A report is about someone else's content, so the moderation record stays and the reporter leaves it: their uid, the
    // note they wrote and the preview of the reported text all go. Deleting the row would erase the evidence staff need
    // about content that is still up.
    for (const d of await runQuery(base, headers, 'communityReports', 'reporterUid', 'EQUAL', uid, false, '', fetcher)) {
      writes.push(partialUpdateWrite(d.name, { reporterUid: '', note: '', preview: '', accountDeletedAt: nowIso }))
    }
    // A referral row is the invitee's record. Where this person was the invitee it is theirs and it goes; where they were
    // the inviter the row belongs to the invitee's ledger and only the link to this person is removed.
    for (const d of await runQuery(base, headers, 'referrals', 'inviteeUid', 'EQUAL', uid, false, '', fetcher)) del(d.name)
    for (const d of await runQuery(base, headers, 'referrals', 'inviterUid', 'EQUAL', uid, false, '', fetcher)) {
      writes.push(partialUpdateWrite(d.name, { inviterUid: '', accountDeletedAt: nowIso }))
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
    writes.push({ update: { name: `${root}/accountDeletions/${randomUUID()}`, fields: { ts: { stringValue: nowIso }, provider: { stringValue: email ? 'google.com' : 'anonymous' } } } })
    const unique=[...new Map(writes.map(w=>[w.delete||w.update.name,w])).values()]
    // One pass carries at most MAX_DELETION_WRITES writes. A larger scope used to throw and leave the request `failed`
    // for good; it now stops after this batch and asks for another pass. Deletes and anonymising updates are idempotent
    // and every pass re-reads what is left, so the next run finishes the rest.
    if (plan) {
      // Nothing is written and Auth is not touched: the caller only wants to know what is left.
      return { names: unique.filter(w => w.delete).map(w => w.delete), planned: unique.length, partial: false, plannedOnly: true }
    }
    const batch=unique.slice(0,MAX_DELETION_WRITES)
    const partial=unique.length>batch.length
    await commitAll(base, headers, batch,fetcher)
    if(partial)return{removed:batch.length,partial:true}

    // Finally remove the sign-in account itself (admin API, so no "recent login" is required).
    const idToken = await accessToken(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform'])
    const ar = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:delete`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ localId: uid })
    })
    if (!ar.ok) {
      const detail = await ar.json().catch(() => ({}))
      // A retry after a partial run may find Auth already gone; that is the goal state, not a failure.
      if (!/USER_NOT_FOUND|user-not-found/i.test(JSON.stringify(detail))) throw new Error(`auth delete failed: ${ar.status}`)
    }
    return {removed:writes.length,partial:false}
}

export function createAccountHandler({fetcher=globalThis.fetch,serviceAccount=getServiceAccount,verifyToken=verifyUserToken,accessToken=getGoogleAccessToken,requireStaffFn=requireStaff,cronSecret=()=>process.env.CRON_SECRET,nowFn=()=>new Date()}={}){
const fetch=fetcher
// Built once per instance, not once per request: the reader keeps a ten-minute copy in its closure, and a factory
// created inside the handler threw that copy away on every call, so the in-memory layer never answered anything and
// only the CDN's s-maxage stood between the dashboard and GitHub's rate limit (W07, 26 Dec 2026).
const githubReleases = createGithubReleases({ fetcher, now: () => nowFn().getTime() })
return async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  // The release endpoint gets the same document access the other read handlers have: it stores the last verified
  // release and serves it when GitHub is slow, instead of answering 503 to every device (21 Dec 2026). The access is
  // built here, above its first use - reading it from the block below threw a ReferenceError and the endpoint answered
  // 500 to every device, which is worse than the 503 it replaced.
  const releaseAccess = packAccess(serviceAccount, accessToken)
  // ?refresh=1 asks for a synchronous lookup instead of the stored copy. The endpoint honours it only when the copy is
  // older than ten minutes, so it cannot be used to hammer GitHub (24 Dec 2026).
  if (req.method === 'GET' && req.query?.action === 'android_release') return handleAndroidRelease(res, releaseAccess || {}, { force: req.query?.refresh === '1' })
  // The dashboard's release card reads the GitHub list through here, not from the browser: an unauthenticated
  // api.github.com budget is 60 an hour per IP and every visit spent two (25 Dec 2026).
  if (req.method === 'GET' && req.query?.action === 'github_releases') return handleGithubReleases(githubReleases)(req, res)
  // The uid lookup for the deletion review: counts only, admin key only, an audit row on every call.
  if (req.method === 'GET' && req.query?.action === 'account_admin_lookup') return createAccountAdminHandler({ fetcher, serviceAccount, accessToken, cronSecret, nowFn })(req, res)
  if (req.method === 'GET' && req.query?.action === 'products_public') return handlePublicProducts(req,res)
  if (req.method === 'GET' && ['pack_manifest', 'pack', 'live_control', 'app_update', 'site_settings'].includes(req.query?.action)) {
    const access = packAccess(serviceAccount, accessToken)
    if (!access) return res.status(503).json({ error: 'service_unavailable', code: 'service_unavailable' })
    if (req.query.action === 'pack_manifest') return handlePackManifest(req, res, access)
    if (req.query.action === 'pack') return handlePack(req, res, access)
    if (req.query.action === 'app_update') return handleAppUpdate(req, res, access)
    if (req.query.action === 'site_settings') return handleSiteSettings(req, res, access)
    return handleLiveControl(req, res, access)
  }
  if (req.method === 'GET' && typeof req.query?.action === 'string' && req.query.action.startsWith('hijri_')) return handleHijriMonths(req, res)
  if (typeof req.query?.action === 'string' && req.query.action.startsWith('notification_templates_')) return handleNotificationTemplates(req, res)
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('offices_catalog_')) return handleOfficeCatalog(req, res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('catalog_')) return handleCatalogImport(req,res)
  if (req.body?.action === 'owner_grant' || req.body?.action === 'owner_revoke') return handleOwnerGrant(req,res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('product_')) return handleProducts(req, res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('hijri_')) return handleHijriMonths(req, res)
  if (typeof req.body?.action === 'string' && req.body.action.startsWith('notification_templates_')) return handleNotificationTemplates(req, res)
  if (req.body?.action === 'publish_settings') return handlePublishedSettings(req, res)
  if (req.body?.action === 'pack_preview') {
    const access = packAccess(serviceAccount, accessToken)
    if (!access) return res.status(503).json({ error: 'service_unavailable', code: 'service_unavailable' })
    return handlePackPreview(req, res, access)
  }
  if (req.body?.action === 'publish_packs') {
    const access = packAccess(serviceAccount, accessToken)
    if (!access) return res.status(503).json({ error: 'service_unavailable', code: 'service_unavailable' })
    return handlePublishPacks(req, res, access)
  }
  if (req.body?.action === 'auth_directory') return handleAuthDirectory(req, res)
  if (req.body?.action === 'customer_export') return handleCustomerExport(req, res)
  if ((req.body || {}).action === 'auth_stats') return handleAuthStats(req, res)
  if ((req.body || {}).action === 'stats_snapshot') return handleStatsSnapshot(req, res)
  if ((req.body || {}).action === 'stats_summary') return handleStatsSummary(req, res)
  // The suggestion queue: a decision, a discard, and a barcode a person could not place. One handler, because api/
  // is capped at twelve functions and these are actions on the account service, not a service of their own.
  if (['review', 'discard', 'barcode_miss'].includes(req.body?.action)) return handleSuggestions(req, res)
  const action = (req.body || {}).action
  const QUEUE_ACTIONS = ['request_deletion', 'delete_account', 'deletion_status', 'cancel_deletion', 'admin_list_deletions', 'admin_execute_deletion', 'admin_cancel_deletion', 'run_deletions']
  if (!QUEUE_ACTIONS.includes(action)) return res.status(400).json({ error: 'Unknown action', code: 'unknown_action' })
  if (['request_deletion', 'delete_account'].includes(action) && req.body?.confirm !== true) return res.status(400).json({ error: 'Unknown action', code: 'confirmation_required' })
  const sa = serviceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })
  let user = null
  if (['request_deletion', 'delete_account', 'deletion_status', 'cancel_deletion'].includes(action)) {
    user = await verifyToken(req)
    // An anonymous session has no account to delete: the queue is for a signed-in
    // email account only, same gate both clients apply before they call.
    if (!user || !isSafeId(user.uid) || user.isAnonymous || !user.email) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً', code: 'sign_in_required' })
  }
  try {
    const { root, base, headers } = await fsContext(sa, accessToken)
    const now = nowFn(); const nowIso = now.toISOString()
    const reqPath = uid => `deletionRequests/${uid}`
    const reqName = uid => `${root}/${reqPath(uid)}`

    // Atomic claim: the updateTime precondition means admin and cron can never execute the same request twice.
    async function claim(uid, by) {
      const cur = await getDocOrNull(base, headers, reqPath(uid), fetcher)
      if (!cur) return { error: 404 }
      const st = cur.data.state
      const staleExecuting = st === 'executing' && Date.parse(cur.data.lastAttemptAt || 0) < now.getTime() - 60 * 60 * 1000
      if (!['requested', 'failed'].includes(st) && !staleExecuting) return { error: 409, state: st }
      // The 7-day grace is the user's cancel window: no path (admin included) may execute a
      // requested deletion before scheduledFor. Failed/stale retries already passed it.
      if (st === 'requested' && Date.parse(cur.data.scheduledFor) > now.getTime()) return { error: 409, state: st }
      if (!cur.updateTime) return { error: 409, state: st }
      const attempts = (cur.data.attempts || 0) + 1
      try {
        await commitAll(base, headers, [
          partialUpdateWrite(reqName(uid), { state: 'executing', attempts, lastAttemptAt: nowIso, executedBy: by }, { updateTime: cur.updateTime }),
          auditWrite(root, { by, action: 'deletion_executing', ref: accountRef(uid) }, nowIso)
        ], fetcher)
      } catch { return { error: 409, state: st } }
      return { data: { ...cur.data, attempts } }
    }
    async function executeClaimed(uid, data, by) {
      try {
        const result = await executeDeletion({ sa, uid, email: data.email || '', fetcher, accessToken, nowFn })
        if (result?.partial) {
          // The data is not gone yet, so the sign-in account stays and the request goes back in the queue. claim()
          // already counted this attempt; the next run re-reads what is left and continues.
          const again = await getDocOrNull(base, headers, reqPath(uid), fetcher).catch(() => null)
          if (again?.updateTime) await commitAll(base, headers, [
            partialUpdateWrite(reqName(uid), { state: 'requested', lastError: '', lastAttemptAt: nowFn().toISOString() }, { updateTime: again.updateTime })
          ], fetcher).catch(() => {})
          return { ok: true, state: 'requested', partial: true, removed: result.removed }
        }
        // Scrub: the request doc itself (id = uid, email inside) is deleted; only an anonymous audit line stays.
        await commitAll(base, headers, [
          { delete: reqName(uid) },
          // The permanent record of a deletion: when, by whom, and how many documents went with it. The request
          // document itself is deleted in the same commit, so this row is the only thing that proves the deletion
          // happened (account deletion review, 24 Dec 2026). The reference is the same truncated hash as the rows
          // before it, so a uid-keyed read can follow requested -> executing -> executed without any row holding the
          // uid itself (uid lookup, 24 Dec 2026).
          auditWrite(root, { by, action: 'deletion_executed', ref: accountRef(uid), removed: Number(result.removed) || 0 }, nowFn().toISOString())
        ], fetcher)
        return { ok: true, state: 'executed', removed: result.removed }
      } catch (e) {
        // Failed stays visible in the dashboard until a person resolves it; cron retries daily.
        const cur = await getDocOrNull(base, headers, reqPath(uid), fetcher).catch(() => null)
        // The person sees a code, not our internals: "auth delete failed: 500" reached the account owner's own
        // deletion_status, which tells them about our stack and helps nobody (money path review, 23 Dec 2026). The
        // message goes to the log where an operator can read it.
        console.error('[account] deletion failed', uid, e?.message || e)
        if (cur?.updateTime) await commitAll(base, headers, [
          partialUpdateWrite(reqName(uid), { state: 'failed', lastError: 'deletion_failed' }, { updateTime: cur.updateTime }),
          auditWrite(root, { by, action: 'deletion_failed', ref: accountRef(uid) }, nowFn().toISOString())
        ], fetcher).catch(() => {})
        return { ok: false, state: 'failed', error: 'deletion_failed' }
      }
    }
    async function listRequests() {
      const docs = []
      let pageToken = ''
      do {
        const query = new URLSearchParams({ pageSize: '200' })
        if (pageToken) query.set('pageToken', pageToken)
        const r = await fetcher(`${base}/deletionRequests?${query}`, { headers })
        if (!r.ok) throw new Error('Deletion queue unavailable')
        const body = await r.json()
        const page = body.documents || []
        if (!Array.isArray(page) || page.some(d => !validDocument(d, base))) throw new Error('Deletion queue invalid')
        docs.push(...page)
        pageToken = typeof body.nextPageToken === 'string' ? body.nextPageToken : ''
      } while (pageToken)
      // The queue returns what the request itself recorded. Names are resolved on screen, for the rows that are drawn
      // and only once each, because a name is a read and this list can be long: a lookup here would cost one read per
      // row on every open, whether or not anyone looked at it.
      return docs.map(d => publicRequest(fromFsDoc(d))).sort((a, b) => String(a.scheduledFor).localeCompare(String(b.scheduledFor)))
    }
    async function staffOrCron() {
      const secret = cronSecret()
      // Constant time, the same helper promo.js uses (money path review, 23 Dec 2026).
      const cronReason = secretMatchReason(req.headers.authorization, secret)
      if (cronReason === 'ok') return { ok: true, by: 'cron' }
      if (cronReason !== 'header_missing' && cronReason !== 'mismatch') {
        // The caller presented something that looks like a cron call and the server's own secret is the problem. Log it
        // here, where it can be seen, and carry it in the refusal so a client can tell misconfiguration from a wrong key.
        console.warn('[cron] staffOrCron secret refused', { reason: cronReason, action: String(req.body?.action || '') })
        return { ok: false, status: 401, error: 'auth', code: `cron_${cronReason}` }
      }
      const staff = await requireStaffFn(req, null)
      if (staff.ok) return { ok: true, by: staff.email }
      // Not staff. A caller holding a Firebase ID token is a person whose session ended, and telling them "wrong cron
      // secret" would be a lie; anything else is a cron caller and gets the precise reason, so a queue that stopped
      // running says whether its secret is missing, short or wrong instead of answering "Forbidden" to all three
      // (account deletion review, 24 Dec 2026).
      const looksLikeIdToken = /^Bearer\s+ey[A-Za-z0-9_-]+\./.test(String(req.headers?.authorization || ''))
      const code = looksLikeIdToken ? undefined
        : cronReason === 'mismatch' ? 'cron_secret_mismatch'
        : cronReason === 'header_missing' ? 'cron_header_missing'
        : undefined
      return { ok: false, status: staff.status || 403, error: staff.error || 'Forbidden', code }
    }

    if (action === 'run_deletions') {
      const auth = await staffOrCron()
      if (!auth.ok) return res.status(auth.status).json(auth.code ? { error: auth.error, code: auth.code } : { error: auth.error })
      const rows = await listRequests()
      const out = { executed: 0, failed: 0, reminded: 0, skipped: 0 }
      for (const row of rows) {
        if (!isSafeId(row.uid)) { out.skipped++; continue }
        const due = row.state === 'requested' && Date.parse(row.scheduledFor) <= now.getTime()
        const retry = row.state === 'failed' && Date.parse(row.lastAttemptAt || 0) < now.getTime() - 20 * 60 * 60 * 1000
        const stale = row.state === 'executing' && Date.parse(row.lastAttemptAt || 0) < now.getTime() - 60 * 60 * 1000
        if (due || retry || stale) {
          const c = await claim(row.uid, auth.by)
          if (c.error) { out.failed++; continue }
          const r = await executeClaimed(row.uid, c.data, auth.by)
          if (r.ok) out.executed++; else out.failed++
          continue
        }
        // Reminder the day before execution, once. Best-effort push; the mark is what prevents repeats.
        const soon = row.state === 'requested' && !row.remindedAt && Date.parse(row.scheduledFor) > now.getTime() && Date.parse(row.scheduledFor) <= now.getTime() + 24 * 60 * 60 * 1000
        if (soon) {
          const cur = await getDocOrNull(base, headers, reqPath(row.uid), fetcher)
          if (!cur?.updateTime) { out.skipped++; continue }
          try {
            await commitAll(base, headers, [partialUpdateWrite(reqName(row.uid), { remindedAt: nowIso }, { updateTime: cur.updateTime })], fetcher)
          } catch { out.skipped++; continue }
          out.reminded++
          try {
            const tokDoc = await getDocOrNull(base, headers, `fcmTokens/${row.uid}`, fetcher)
            const token = tokDoc?.data?.token || tokDoc?.data?.fcmToken
            if (typeof token === 'string' && token) {
              const fcmToken = await accessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
              await fetcher(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${fcmToken}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(fcmMessage(token, 'طلب حذف حسابك هيتنفذ بكرة', 'لو غيّرت رأيك، تقدر تلغيه من التطبيق أو الموقع لحد معاد التنفيذ.', { route: 'profile' }))
              })
            }
          } catch { /* push is best-effort; remindedAt already prevents a repeat */ }
        }
      }
      // A pulse on every run, including a run that found nothing to do: the absence of a row is the evidence that the
      // cron never called, which is the only way to answer "is the queue alive" without reading Cloudflare's logs or
      // asking for an account. `by` says who called it - 'cron' or the staff address that pressed the button - and the
      // counts say what it saw and what it did (account deletion review, 24 Dec 2026).
      // What the queue actually holds, not only what this tick did with it. 28 Dec 2026: the step answered
      // "executed 0" and nothing else, so an empty queue and a queue nobody could see looked identical in the log, and
      // the person asking "how many requests are waiting" had no answer from the automation at all.
      const byState = {}
      for (const row of rows) byState[row.state || 'unknown'] = (byState[row.state || 'unknown'] || 0) + 1
      const waiting = rows.filter(row => row.state === 'requested')
      const dueNow = waiting.filter(row => Date.parse(row.scheduledFor) <= now.getTime()).length
      const oldestWaiting = waiting.map(row => String(row.scheduledFor || '')).filter(Boolean).sort()[0] || ''
      await commitAll(base, headers, [auditWrite(root, {
        by: auth.by, action: 'deletion_cron_run',
        seen: rows.length, executed: out.executed, failed: out.failed, reminded: out.reminded, skipped: out.skipped
      }, nowFn().toISOString())], fetcher).catch(() => {})
      return res.status(out.failed ? 500 : 200).json({ ok: !out.failed, ...out, seen: rows.length, states: byState, dueNow, oldestWaiting })
    }

    if (action.startsWith('admin_')) {
      const staff = await requireStaffFn(req, null)
      if (!staff.ok) return res.status(staff.status || 403).json({ error: staff.error || 'Forbidden' })
      if (action === 'admin_list_deletions') return res.status(200).json({ ok: true, requests: await listRequests() })
      const uid = req.body?.uid
      if (!isSafeId(uid)) return res.status(400).json({ error: 'بيانات غير صالحة', code: 'invalid_uid' })
      if (action === 'admin_execute_deletion') {
        const c = await claim(uid, staff.email)
        if (c.error) return res.status(c.error).json({ error: c.error === 404 ? 'الطلب مش موجود' : 'الطلب مش قابل للتنفيذ دلوقتي', code: c.error === 404 ? 'request_not_found' : 'request_not_executable', state: c.state })
        const r = await executeClaimed(uid, c.data, staff.email)
        return res.status(r.ok ? 200 : 500).json(r)
      }
      // admin_cancel_deletion
      const cur = await getDocOrNull(base, headers, reqPath(uid), fetcher)
      if (!cur) return res.status(404).json({ error: 'الطلب مش موجود', code: 'request_not_found' })
      if (!['requested', 'failed'].includes(cur.data.state) || !cur.updateTime) return res.status(409).json({ error: 'الطلب مش قابل للإلغاء دلوقتي', code: 'request_not_cancellable', state: cur.data.state })
      await commitAll(base, headers, [
        partialUpdateWrite(reqName(uid), { state: 'cancelled', cancelledAt: nowIso, email: '' }, { updateTime: cur.updateTime }),
        auditWrite(root, { by: staff.email, action: 'deletion_cancelled', ref: accountRef(uid) }, nowIso)
      ], fetcher)
      return res.status(200).json({ ok: true, state: 'cancelled' })
    }

    // User actions: own token only, own request only. Staff cannot create a request for someone else.
    const uid = user.uid
    if (action === 'deletion_status') {
      const cur = await getDocOrNull(base, headers, reqPath(uid), fetcher)
      return res.status(200).json({ ok: true, request: cur ? publicRequest(cur.data) : null })
    }
    if (action === 'cancel_deletion') {
      const cur = await getDocOrNull(base, headers, reqPath(uid), fetcher)
      if (!cur) return res.status(404).json({ error: 'مفيش طلب حذف مسجل' })
      if (cur.data.state !== 'requested' || Date.parse(cur.data.scheduledFor) <= now.getTime() || !cur.updateTime)
        return res.status(409).json({ error: 'الطلب مش قابل للإلغاء دلوقتي', state: cur.data.state })
      await commitAll(base, headers, [
        partialUpdateWrite(reqName(uid), { state: 'cancelled', cancelledAt: nowIso, email: '' }, { updateTime: cur.updateTime }),
        auditWrite(root, { by: 'user', action: 'deletion_cancelled', ref: accountRef(uid) }, nowIso)
      ], fetcher)
      return res.status(200).json({ ok: true, state: 'cancelled' })
    }
    // request_deletion (delete_account kept as the same request for older clients; nothing deletes immediately)
    const existing = await getDocOrNull(base, headers, reqPath(uid), fetcher)
    if (existing && ['requested', 'executing', 'failed'].includes(existing.data.state))
      return res.status(200).json({ ok: true, request: publicRequest(existing.data), existing: true })
    const data = {
      uid, email: user.email || '', requestedAt: nowIso,
      scheduledFor: new Date(now.getTime() + DELETION_DELAY_MS).toISOString(),
      state: 'requested', source: req.body?.source === 'website' ? 'website' : 'app',
      // No vaultDecision: the request used to record keep|delete for the encrypted copy, and nothing read it.
      // The cloud copy under users/{uid} is deleted in both cases (executeDeletion), and the backup in the
      // person's own Drive is theirs - the server has no access to it. The pages and the app say so instead.
      attempts: 0, lastError: '', remindedAt: '', executedAt: '', executedBy: '', cancelledAt: '', lastAttemptAt: ''
    }
    const write = existing
      ? partialUpdateWrite(reqName(uid), data, { updateTime: existing.updateTime })
      : { currentDocument: { exists: false }, update: { name: reqName(uid), fields: toFsDoc(data) } }
    try {
      await commitAll(base, headers, [write, auditWrite(root, { by: 'user', action: 'deletion_requested', ref: accountRef(uid) }, nowIso)], fetcher)
    } catch {
      const again = await getDocOrNull(base, headers, reqPath(uid), fetcher)
      if (again) return res.status(200).json({ ok: true, request: publicRequest(again.data), existing: true })
      throw new Error('Deletion request failed')
    }
    return res.status(200).json({ ok: true, request: publicRequest(data) })
  } catch (e) {
    return serverError(res, e)
  }
}

}
export default createAccountHandler()
