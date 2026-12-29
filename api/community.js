import { setCommunityBookmark } from '../server/_communityBookmark.js'
import { parseAdminPoints, validAdminPointsReason } from '../src/utils/adminPoints.js'
import {moderationSettingsSnapshot,moderationSettingsDraft} from '../src/admin/moderationSettings.js'
import {profilePatchMatches} from '../src/admin/userProfilePatch.js'
import {validBestAnswerPolicy} from '../src/utils/bestAnswerPolicy.js'
import {planBestAnswerReward,bestAnswerDeletionWrites} from '../server/_bestAnswerRewards.js'
import { adminPointsLedgerWrite, memberPointsLedgerWrite } from '../server/_pointsLedger.js'
import { personalActivityWrites } from '../server/_personaActivity.js'
import { profileCounterPatch, withdrawalPatch } from '../server/_profileCounters.js'
import {displayNameValue,hasProfileIdentity} from '../src/utils/profileIdentity.js'
import { prepareOwnPostEdit } from '../server/_postEdits.js'
import { filterReviewWrite, FILTER_REVIEW_WARNING, resolveFilterReview } from '../server/_filterReview.js'
import { usernameClaimWrites } from '../server/_usernameClaims.js'
import { adminUsername, isReservedUsername, isStoredUsername, profileUsername, RESERVED_USERNAMES, usernameMentions } from '../src/utils/usernames.js'
import { editSupportReply } from '../server/_supportReplies.js'
import { purgeAuthorCounterPatch, purgePlan } from '../server/_communityPurge.js'
import { referralBackfill } from '../server/_referralBackfill.js'
import { storedNotification } from '../server/_notificationTemplatesStore.js'
import { isStudioAssetId, profileAssets, visibleProfileAsset } from '../src/utils/profileAssets.js'
import { liveSection } from '../src/utils/liveControl.js'
import { validAvatarImage } from '../src/utils/cosmetics.js'
import { handleRewards, qualifiedAwardWrites, qualifiedRules, rewardTargetExpiry, awardKey, cairoPeriod } from '../server/_rewards.js'
import { computeSubscriptionStatus } from '../src/utils/proLogic.js'
import { postEditAllowed, POST_EDIT_LOCKED_MESSAGE } from '../src/utils/postEditWindow.js'
import crypto from 'node:crypto'
import { newCommunityProfile } from '../server/_communityProfile.js'
import { applyCors } from '../server/_cors.js'
import { publicFeed } from '../server/_publicFeed.js'
import { requireStaff } from '../server/_auth.js'
import { moderationCapabilities } from '../server/_communityCapabilities.js'
import { isOwnerEmail, readOwnerGrant } from '../server/_ownerGrants.js'
import { docPath, fcmMessage, fromFsDoc, getGoogleAccessToken, getServiceAccount, isDeadTokenResponse, isSafeId, partialUpdateWrite, patchFields, serverError, toFsDoc, toFsValue, verifyUserToken } from '../server/_firebaseAdmin.js'
import { checkProfanity, DEFAULT_BLOCKED_WORDS, REVIEW_WORD_ADDITIONS } from '../src/utils/profanityFilter.js'
import { AVATARS, AVATAR_FRAMES, canGrantBadgeManually, computeEarnedBadges } from '../src/utils/communityProfile.js'

export const ALLOWED_ROOMS = new Set(['services', 'transit'])
export const ALLOWED_TAGS = new Set(['question', 'experience', 'warning', 'fee_update'])
export const ALLOWED_GENDERS = new Set(['male', 'female', 'unspecified'])
export const ALLOWED_REPORT_REASONS = new Set(['spam', 'abuse', 'misleading', 'personal_info'])
export const ALLOWED_MOD_STATUSES = new Set(['active', 'hold', 'hidden', 'deleted'])
export const DEFAULT_RESERVED_USERNAMES = RESERVED_USERNAMES

// The permission each admin action actually needs. requireStaff reads a list as "any one of these", so the old
// shared list ['tickets','settings'] let a support account holding only tickets ban, rename, DM and purge members
// from an endpoint whose dashboard never showed it the screen. An action missing from this map requires the owner,
// so a new admin action has to name its box before anyone but the owner can call it.
export const STAFF_PERM = {
  // Support desk: the ticket thread and nothing around it.
  admin_edit_support_reply: 'tickets',
  // Community: moderation decisions and the rows they touch.
  admin_ban: 'community',
  admin_purge_community_row: 'community',
  admin_edit: 'community',
  admin_pin_lock: 'community',
  admin_moderate: 'community',
  admin_review_filtered: 'community',
  // Member records: identity, profile fields, verification.
  admin_update_user: 'users',
  admin_verify: 'users',
  // Reaching members directly is the outbound box, the same one the message screens use.
  admin_dm_user: 'outbound',
  // App-wide settings and the money/points ledgers behind them.
  admin_grant_pro: 'settings',
  admin_correct_counters: 'settings',
  admin_referral_backfill: 'settings',
  admin_cleanup_orphan_notifications: 'settings',
  // The moderation word lists are app settings a community moderator may also need to edit.
  admin_update_moderation: ['community', 'settings']
}

// Balanced anti-farming points

export function referralCodeForUid(uid = '') {
  return 'RFQ' + crypto.createHash('sha256').update(String(uid)).digest('hex').slice(0, 6).toUpperCase()
}

export const POINTS = { post: 0, comment: 0, like: 1, dislike: 0, bestAnswer: 15, dailyActionCap: 10, dailyLikeCap: 25, minAccountAgeHours: 0 }

export async function loadPointsRules(base, fsHeaders) {
  try {
    const r = await fetch(`${base}/settings/app`, { headers: fsHeaders })
    if (!r.ok) return { ...POINTS,...qualifiedRules() }
    const cfg = fromFsDoc(await r.json())
    const cpr = cfg?.communityPointsRules && typeof cfg.communityPointsRules === 'object' ? cfg.communityPointsRules : {}
    return {
      ...qualifiedRules(cpr),
      post: 0,
      comment: 0,
      referralInviter: Number.isInteger(cpr.referralInviter)?Math.min(100,Math.max(0,cpr.referralInviter)):15,
      referralInvitee: Number.isInteger(cpr.referralInvitee)?Math.min(100,Math.max(0,cpr.referralInvitee)):5,
      like: Math.max(0, Math.min(50, Number(cpr.like ?? POINTS.like))),
      dislike: 0, // Dislike never deducts points per V1.5.0 policy
      dailyActionCap: Math.max(1, Math.min(100, Number(cpr.dailyActionCap ?? POINTS.dailyActionCap))),
      dailyLikeCap: Math.max(5, Math.min(200, Number(cpr.dailyLikeCap ?? POINTS.dailyLikeCap))),
      minAccountAgeHours: Math.max(0, Math.min(720, Number(cpr.minAccountAgeHours ?? POINTS.minAccountAgeHours)))
    }
  } catch {
    return { ...POINTS,...qualifiedRules() }
  }
}

// The points ledger row for a member award is built here and committed together with the balance that moved
// (server/_pointsLedger.js). It used to be a second request after the commit, so a failed write left a balance
// with no row behind it.
export { computeEarnedBadges }

export const POST_RATE_MS = 60000
export const REPORT_TRUST_MIN_AGE_MS = 3 * 86400000

// The dedupe reference for a vote or a report is the document that was acted on, not the ids the caller sent. A post
// target carries no comment, so a commentId sent with one used to become the key itself: a fresh value per request
// minted a fresh key, which let three reports hide any post and let votes grow likes without limit (independent
// review, P0). A comment target already has to exist under that post, because targetPathOf builds its path and the
// read 404s otherwise. The key formats are unchanged, so rows already written keep counting.
// A vote, a report and a best-answer pick each cost one Firestore write and had no per-member ceiling: one account
// could sweep every post in the community, or open a report on everything it can see, and the counters, the auto-hide
// and the owner's inbox all followed. Posts and comments already had a limiter; these three did not (independent
// review). Fixed window per member and action, counted in one document. A failed count write lets the request through:
// a race must not block a real member.
export async function overActionLimit(sa, base, fsHeaders, uid, kind, max, windowMs) {
  if (!isSafeId(uid)) return true
  const bucket = Math.floor(Date.now() / windowMs)
  const path = `rateLimits/${encodeURIComponent(`rl_${kind}_${uid}_${bucket}`)}`
  const full = `projects/${sa.project_id}/databases/(default)/documents/${path}`
  const r = await fetch(`${base}/${path}`, { headers: fsHeaders })
  if (!r.ok && r.status !== 404) return false
  const raw = r.ok ? await r.json() : null
  const count = raw ? (Number(fromFsDoc(raw).count) || 0) + 1 : 1
  if (count > max) return true
  const at = new Date().toISOString()
  const write = raw
    ? partialUpdateWrite(full, { count, at }, { updateTime: raw.updateTime })
    : { currentDocument: { exists: false }, update: { name: full, fields: toFsDoc({ count, at }) } }
  // A parallel request that loses the commit (exists:false or a stale updateTime) has already spent the slot, so it is
  // refused rather than waved through: otherwise N requests at once all pass. A 5xx is the store being unavailable, not
  // a decision about this member, and it lets the request through as before.
  const w = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [write] }) })
  return !w.ok && w.status < 500
}

export function dedupeRef(targetType, postId, commentId) {
  if (targetType === 'comment') return commentId
  return postId
}

// Validated Firestore path of a post or comment. Throws 400 on a bad type or unsafe id.
export function targetPathOf(targetType, postId, commentId) {
  if (targetType === 'post') return docPath('communityPosts', postId)
  if (targetType === 'comment') return docPath('communityPosts', postId, 'comments', commentId)
  throw Object.assign(new Error('Invalid target'), { status: 400 })
}

// What the member still has, read from the collection rather than from the stored counter, because the stored counter is
// the field that can be wrong. Comments live under each post, so their count is a collection-group count.
async function countAuthored(base, fsHeaders, { collectionId, uid, allDescendants = false }) {
  const filters = [
    { fieldPath: 'uid', op: 'EQUAL', value: { stringValue: uid } },
    { fieldPath: 'status', op: 'NOT_IN', value: { arrayValue: { values: [{ stringValue: 'deleted' }, { stringValue: 'deleted_by_user' }] } } }
  ]
  const structuredQuery = { from: [{ collectionId, ...(allDescendants ? { allDescendants: true } : {}) }], where: { compositeFilter: { op: 'AND', filters } } }
  const r = await fetch(`${base}:runAggregationQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery, aggregations: [{ alias: 'n', count: {} }] } }) })
  if (!r.ok) throw new Error('count failed')
  const j = await r.json()
  return Number(j?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0)
}

// The likes a member actually has, summed from the rows that still exist rather than read off the deleted row's own
// counter. Returns null when the recount cannot be read, so the caller leaves the stored value alone instead of inventing
// one: a correction taken from the number it is correcting is not a correction.
async function sumAuthoredLikes(base, fsHeaders, uid) {
  const sumOf = async (collectionId, allDescendants) => {
    const filters = [
      { fieldPath: 'uid', op: 'EQUAL', value: { stringValue: uid } },
      { fieldPath: 'status', op: 'NOT_IN', value: { arrayValue: { values: [{ stringValue: 'deleted' }, { stringValue: 'deleted_by_user' }] } } }
    ]
    const structuredQuery = { from: [{ collectionId, ...(allDescendants ? { allDescendants: true } : {}) }], where: { compositeFilter: { op: 'AND', filters } } }
    const r = await fetch(`${base}:runAggregationQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery, aggregations: [{ alias: 'n', sum: { field: { fieldPath: 'likesCount' } } }] } }) })
    if (!r.ok) throw new Error('sum failed')
    const j = await r.json()
    const v = j?.[0]?.result?.aggregateFields?.n
    return Number(v?.integerValue ?? v?.doubleValue ?? 0)
  }
  try {
    return (await sumOf('communityPosts', false)) + (await sumOf('comments', true))
  } catch { return null }
}

// The withdrawal for a deleted post or comment: the write that moves the author's counter and their badges, to go in the
// same commit as the deletion. A delete never raises a counter, so a stored count already below the recount is left for
// the dashboard's correction path instead of being bumped up by a deletion. If the count cannot be read, the counter still
// goes down by the one row being deleted, so the delete never fails. Losing a badge here is silent by design: no dialog
// and no error, the member deletes, and the next profile read has fewer badges.
async function withdrawalWriteFor({ base, fsHeaders, read, targetType, target, alsoFields = null }) {
  const alreadyDeleted = target?.status === 'deleted' || target?.status === 'deleted_by_user' || target?.deletedByUser === true
  if (alreadyDeleted || !target?.uid) return null
  const authorRaw = await read(`communityProfiles/${target.uid}`)
  if (!authorRaw) return null
  // alsoFields is the same profile write that a best-answer withdrawal already wants to make. One commit cannot carry two
  // writes to one document, so that write is merged into this one instead of colliding with it.
  const author = { ...fromFsDoc(authorRaw), ...(alsoFields || {}) }
  const next = {}
  const field = targetType === 'post' ? 'postsCount' : 'commentsCount'
  const stored = Math.max(0, Math.floor(Number(author[field]) || 0))
  if (stored) {
    let remaining = stored - 1
    try {
      const recounted = targetType === 'post'
        ? await countAuthored(base, fsHeaders, { collectionId: 'communityPosts', uid: target.uid })
        : await countAuthored(base, fsHeaders, { collectionId: 'comments', uid: target.uid, allDescendants: true })
      remaining = Math.min(recounted, remaining)
    } catch { /* keep the one-less fallback */ }
    next[field] = remaining
  }
  // The likes the deleted content carried stop counting with it: a vote on something that no longer exists describes
  // nothing. Points are untouched by this, because points are a ledger of what was awarded and not a live count of what
  // exists, and rewriting a ledger is how it stops being one.
  const likes = Math.max(0, Math.floor(Number(target.likesCount) || 0))
  if (likes) next.likesReceived = Math.max(0, Math.floor(Number(author.likesReceived) || 0) - likes)
  if (!Object.keys(next).length) return null
  const patch = withdrawalPatch({ profile: author, next })
  if (!patch) return null
  return { name: authorRaw.name, fields: { ...(alsoFields || {}), ...patch.fields }, updateTime: authorRaw.updateTime }
}

// A reporter only counts toward auto-hide when the account is established (age + username).
export function isTrustedReporter(profile, nowMs = Date.now()) {
  const created = Date.parse(profile?.createdAt || '')
  return !!profile?.username && Number.isFinite(created) && nowMs - created >= REPORT_TRUST_MIN_AGE_MS && !profile?.banned
}

export function computeNextVoteState(prevVote = 0, requestedVote = 1) {
  const prev = prevVote === 1 ? 1 : prevVote === -1 ? -1 : 0
  const req = requestedVote === 1 ? 1 : -1
  const nextVote = prev === req ? 0 : req
  const likeDelta = (nextVote === 1 ? 1 : 0) - (prev === 1 ? 1 : 0)
  const dislikeDelta = (nextVote === -1 ? 1 : 0) - (prev === -1 ? 1 : 0)
  const authorPointsDelta = likeDelta * POINTS.like + dislikeDelta * 0
  return { prevVote: prev, nextVote, likeDelta, dislikeDelta, authorPointsDelta }
}

// Staff = owner or an entry in /admins — and ONLY for a verified email (an unverified
// email/password account using the owner's address must never pass).
// Muse #48: speaking AS Rafeeq is not a moderation power. isStaffOrOwner answers "may this person act on the
// community", and any staff permission answered yes - so a staffer hired to review school prices could post as
// «رفيق» with the official badge. The official voice needs the community permission itself (or the owner).
export async function canSpeakAsOfficial(base, fsHeaders, user) {
  const email = user && user.emailVerified ? user.email : ''
  if (!email) return false
  if (await isOwnerEmail(email, e => readOwnerGrant(e, { base, headers: fsHeaders }))) return true
  const r = await fetch(`${base}/admins/${encodeURIComponent(email.toLowerCase())}`, { headers: fsHeaders })
  if (!r.ok) return false
  const doc = fromFsDoc(await r.json().catch(() => null)) || {}
  if (doc.role === 'superadmin') return true
  const perms = doc.perms && typeof doc.perms === 'object' ? doc.perms : {}
  return perms.community === true
}

// Speaking as «رفيق» is a write in the app's own voice, and it left no record: afterwards a persona post could not be
// told from one a member wrote, and the only evidence was the person's own memory. The permission is separate now
// (canSpeakAsOfficial, above); the trace was still missing, so every persona write carries its own audit row in the same
// commit as the write itself (Muse P0 #2, 22 Dec 2026). A voice the app used can always be traced to the person who used it.
export function officialVoiceAudit({ root, by, action, targetId = '', postId = '', room = '' }) {
  return {
    currentDocument: { exists: false },
    update: {
      name: `${root}/auditLog/${crypto.randomUUID()}`,
      fields: toFsDoc({
        by: String(by || ''),
        action: String(action || ''),
        targetId: String(targetId || ''),
        postId: String(postId || ''),
        room: String(room || ''),
        ts: new Date().toISOString()
      })
    }
  }
}

async function isStaffOrOwner(base, fsHeaders, user) {
  const email = user && user.emailVerified ? user.email : ''
  if (!email) return false
  if (await isOwnerEmail(email, e => readOwnerGrant(e, { base, headers: fsHeaders }))) return true
  const r = await fetch(`${base}/admins/${encodeURIComponent(email.toLowerCase())}`, { headers: fsHeaders })
  if (!r.ok) return false
  const doc = fromFsDoc(await r.json().catch(() => null)) || {}
  if (doc.role === 'superadmin' || doc.role === 'moderator') return true
  const perms = doc.perms && typeof doc.perms === 'object' ? doc.perms : {}
  return Object.values(perms).some(Boolean)
}

async function readUserSubscription(base, fsHeaders, uid, nowMs = Date.now()) {
  try {
    const r = await fetch(`${base}/subscriptions/${encodeURIComponent(uid)}`, { headers: fsHeaders })
    if (r.ok) {
      const sub = fromFsDoc(await r.json())
      return computeSubscriptionStatus(sub,nowMs)
    }
    return computeSubscriptionStatus(null,nowMs)
  } catch {
    return computeSubscriptionStatus(null,nowMs)
  }
}

async function getModerationConfig(base, fsHeaders) {
  try {
    const r = await fetch(`${base}/settings/moderation`, { headers: fsHeaders })
    if (r.ok) {
      const d = fromFsDoc(await r.json())
      return {
        blockedWords: Array.isArray(d.blockedWords) && d.blockedWords.length ? [...new Set([...d.blockedWords,...REVIEW_WORD_ADDITIONS])] : DEFAULT_BLOCKED_WORDS,
        whitelistWords: Array.isArray(d.whitelistWords) ? d.whitelistWords : [],
        reservedUsernames: [...new Set([...DEFAULT_RESERVED_USERNAMES, ...(Array.isArray(d.reservedUsernames) ? d.reservedUsernames : [])])],
        customTags: Array.isArray(d.customTags) ? d.customTags : []
      }
    }
  } catch {}
  return { blockedWords: DEFAULT_BLOCKED_WORDS, whitelistWords: [], reservedUsernames: DEFAULT_RESERVED_USERNAMES, customTags: [] }
}

function isUserBlocked(profile, nowMs = Date.now()) {
  if (!profile) return { blocked: false }
  if (profile.banned) return { blocked: true, error: 'تم حظر حسابك من المشاركة في الكوميونيتي' }
  if (profile.mutedUntil && new Date(profile.mutedUntil).getTime() > nowMs) {
    return { blocked: true, error: 'حسابك مكتوم مؤقتاً من النشر والتعليق' }
  }
  return { blocked: false }
}

// Copies the author's profile fields onto their posts and comments. Batched, and every batch's answer
// is counted: a batch the server refused used to be dropped by .catch(() => {}) and nobody knew the
// author's name had been updated in one place and not the other.
async function cascadeAuthorUpdates(base, sa, fsHeaders, uid, fields) {
  let failed = 0
  try {
    const writes = []
    const qRes = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'communityPosts' }],
          where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } },
          limit: 200
        }
      })
    })
    if (qRes.ok) {
      const rows = await qRes.json()
      for (const row of rows) {
        if (!row?.document?.name) continue
        const docData = fromFsDoc(row.document)
        if (docData.isOfficialRafeeq) continue
        writes.push(partialUpdateWrite(row.document.name, fields, { exists: true }))
      }
    }
    const cRes = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'comments', allDescendants: true }],
          where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } },
          limit: 300
        }
      })
    })
    if (cRes.ok) {
      const cRows = await cRes.json()
      for (const row of cRows) {
        if (!row?.document?.name) continue
        const docData = fromFsDoc(row.document)
        if (docData.isOfficialRafeeq) continue
        writes.push(partialUpdateWrite(row.document.name, fields, { exists: true }))
      }
    }
    for (let i = 0; i < writes.length; i += 200) {
      const written = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: writes.slice(i, i + 200) }) }).catch(() => null)
      if (!written || !written.ok) failed += 1
    }
  } catch { failed += 1 }
  return { ok: failed === 0, failed }
}


async function sendFcmToUid(sa, base, fsHeaders, targetUid, title, body, dataPayload = {}) {
  if (!sa || !isSafeId(targetUid)) return
  try {
    const tr = await fetch(`${base}/fcmTokens/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
    if (!tr.ok) return
    const td = fromFsDoc(await tr.json())
    if (!td?.token) return
    const fcmToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
    await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${fcmToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(fcmMessage(td.token, title, String(body).slice(0, 200), dataPayload))
    }).then(async r => { if (await isDeadTokenResponse(r)) await fetch(`${base}/fcmTokens/${encodeURIComponent(targetUid)}`, { method: 'DELETE', headers: fsHeaders }).catch(() => {}) }).catch(() => {})
  } catch {}
}

// Deleting a post or comment leaves its inbox notifications behind unless we remove them here.
// Best effort: a failure never blocks the delete. Capped at 200 docs per call (free-tier writes).
export async function removeInboxForTarget(base, fsHeaders, field, value) {
  try {
    if (!['postId', 'commentId'].includes(field) || !value || !isSafeId(value)) return 0
    const qRes = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'messages' }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: String(value) } } }, limit: 200 } })
    })
    if (!qRes.ok) return 0
    const names = (await qRes.json()).map(row => row?.document?.name).filter(Boolean)
    if (!names.length) return 0
    const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: names.map(name => ({ delete: name })) }) })
    return r.ok ? names.length : 0
  } catch { return 0 }
}

async function notifyUserInboxAndPush(sa, base, fsHeaders, targetUid, title, body, postId, fromType = 'community_mention', commentId = '') {
  if (!targetUid || !isSafeId(targetUid)) return
  try {
    await fetch(`${base}/messages`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        fields: toFsDoc({
          title,
          body: String(body || '').slice(0, 160),
          kind: 'inbox',
          to: 'group',
          toUids: [targetUid],
          postId: postId || '',
          commentId: commentId || '',
          from: fromType,
          ts: new Date().toISOString()
        })
      })
    })
    await sendFcmToUid(sa, base, fsHeaders, targetUid, title, body, { targetTab: 'community', postId: String(postId || ''), commentId: String(commentId || '') })
  } catch {}
}

// The notification body carried the commenter's text whole, so one comment could push a wall of someone else's words
// into the post owner's inbox and onto their phone, and a flood of comments multiplied it (independent review). Mentions
// already sliced to 160; this is the same cap, in one place, for every notification that echoes a member's text.
export function notificationPreview(text) {
  const oneLine = String(text || '').replace(/\s+/g, ' ').trim()
  // The cut can land inside an emoji, which is two UTF-16 units; a lone high surrogate is not text.
  return oneLine.length > 160 ? `${oneLine.slice(0, 159).replace(/[\uD800-\uDBFF]$/, '')}\u2026` : oneLine
}

// An edit can add a handle the text did not have. Those people are being spoken to now and are told now; the ones
// who were already there were told when it was first written, and a second notice for an unchanged mention is noise.
export function addedMentionHandles(beforeText, afterText) {
  const before = new Set(usernameMentions(beforeText || '').handles)
  return usernameMentions(afterText || '').handles.filter(handle => !before.has(handle))
}

async function notifyMentions(sa, base, fsHeaders, text, fromName, fromUid, postId, commentId = '') {
  const handles = usernameMentions(text).handles
  const notified = new Set()
  for (const h of handles) {
    try {
      const uRes = await fetch(`${base}/usernames/${encodeURIComponent(h)}`, { headers: fsHeaders })
      if (!uRes.ok) continue
      const uDoc = fromFsDoc(await uRes.json())
      if (!uDoc?.uid || uDoc.uid === fromUid || notified.has(uDoc.uid)) continue
      notified.add(uDoc.uid)
      const mention = await storedNotification('community_mention', { name: fromName || 'عضو', text: notificationPreview(text) })
      await notifyUserInboxAndPush(sa, base, fsHeaders, uDoc.uid, mention.title, mention.body, postId, 'community_mention', commentId)
    } catch {}
  }
  return notified
}

// The counters are what the badges are earned from, so a correction has to be able to show the rows behind them
// before it writes. Posts are a plain count of the author's rows. Comments are counted as documents, which is not the
// same as comments a person can open: a comment under a purged post still exists as a row. The two come back apart so
// the dashboard can never print one as if it were the other.
async function counterRecount(base, fsHeaders, uid) {
  const count = async (collectionId, allDescendants = false) => {
    const structuredQuery = { from: [{ collectionId, ...(allDescendants ? { allDescendants: true } : {}) }], where: { fieldPath: 'uid', op: 'EQUAL', value: { stringValue: uid } } }
    const r = await fetch(`${base}:runAggregationQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery, aggregations: [{ alias: 'n', count: {} }] } }) })
    if (!r.ok) return null
    const j = await r.json().catch(() => null)
    const n = j?.[0]?.result?.aggregateFields?.n?.integerValue
    return n === undefined ? null : Number(n)
  }
  return { postsCount: await count('communityPosts'), commentRows: await count('comments', true) }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  // The guest's read-only feed (29 Dec 2026): GET, no sign-in, cached - see server/_publicFeed.js.
  if (req.method === 'GET' && req.query?.action === 'public_feed') {
    const feedSa = getServiceAccount()
    if (!feedSa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })
    return publicFeed(req, res, feedSa)
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول بجوجل أولاً' })
  if (!user.email || user.isAnonymous || !user.emailVerified) return res.status(403).json({ error: 'المشاركة متاحة للحسابات المسجلة بجوجل فقط' })

  const { action } = req.body || {}
  if(action==='moderation_capabilities'){
    res.setHeader('Cache-Control','no-store')
    const result=await moderationCapabilities(req,requireStaff)
    return res.status(result.status).json(result.body)
  }
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  const now = Date.now()
  const nowIso = new Date(now).toISOString()

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    const root=`projects/${sa.project_id}/databases/(default)/documents`
    const readRewardDoc=async path=>{const r=await fetch(base+'/'+path,{headers:fsHeaders});if(r.status===404)return null;if(!r.ok)throw Error('تعذر تأكيد بيانات المكافآت.');return r.json()}
    if (['create_post','edit_own_post','create_comment','vote','best_answer'].includes(action)) {
      const published=await fetch(`${base}/settings/liveControl`,{headers:fsHeaders})
      if(!published.ok&&published.status!==404)return res.status(503).json({error:'تعذر تأكيد حالة المجتمع.', code:'community_state_unconfirmed'})
      if(published.ok&&liveSection(fromFsDoc(await published.json()),'community').state!=='active'){
        return res.status(403).json({error:'المشاركة في المجتمع متوقفة حاليًا.'})
      }
    }
    if(typeof action==='string'&&action.startsWith('points_')){
      const bpRes=await fetch(`${base}/communityProfiles/${encodeURIComponent(user.uid)}`,{headers:fsHeaders})
      if(!bpRes.ok&&bpRes.status!==404)return res.status(503).json({code:'community_account_state_unavailable'})
      if(bpRes.ok&&fromFsDoc(await bpRes.json())?.banned)return res.status(403).json({code:'community_account_banned'})
      return await handleRewards({req,res,action,user,base,root,headers:fsHeaders,now,secret:sa.private_key})
    }
    const ptsRules = await loadPointsRules(base, fsHeaders)
    const subscription = await readUserSubscription(base, fsHeaders, user.uid, now)
    const isPro=subscription.isPro
    const proAppearanceUntil=isPro?(subscription.expiresAt||''):''

    const profRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
    const profRaw = profRes.ok ? await profRes.json() : null
    // One definition of a new profile, shared with the money paths (server/_communityProfile.js): a two-field write on
    // a missing profile used to leave this screen with a member who had no name, points or badges.
    const curProf = profRaw ? fromFsDoc(profRaw) : newCommunityProfile({ uid: user.uid, isPro, proAppearanceUntil, now: nowIso })

    // Own-profile write: an existing profile only gets the changed fields (guarded against concurrent
    // vote/point updates); a brand-new profile is written in full.
    const ownProfileWrite = changes => {
      const name = `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`
      return profRaw
        ? partialUpdateWrite(name, changes)
        : { currentDocument: { exists: false }, update: { name, fields: toFsDoc({ ...curProf, ...changes }) } }
    }

    if (action === 'update_profile') {
      const displayName = displayNameValue(req.body?.displayName)
      if (!profRes.ok && profRes.status !== 404) return res.status(503).json({ code: 'profile_unconfirmed', error: 'تعذر تأكيد البروفايل الحالي. مفيش تغيير اتحفظ.' })
      let minLen = 5
      try {
        const cfgR = await fetch(`${base}/settings/app`, { headers: fsHeaders })
        if (cfgR.ok) {
          const cfgD = fromFsDoc(await cfgR.json())
          if (Number(cfgD.minUsernameLen) >= 3 && Number(cfgD.minUsernameLen) <= 10) minLen = Number(cfgD.minUsernameLen)
        }
      } catch {}
      const usernameChoice = profileUsername(req.body?.username, curProf.username, minLen)
      const rawUsername = usernameChoice.username
      if (!usernameChoice.ok) return res.status(400).json({ code: 'username_length', minUsernameLen: minLen, error: `الاسم الجديد لازم يكون من ${minLen} إلى20 حرف أو رقم. الاسم الحالي المخصص من الإدارة ممكن يفضل زي ما هو.` })
      const avatarId = String(req.body?.avatarId || curProf.avatarId || 'av_1').trim()
      const frameId = String(req.body?.frameId || curProf.frameId || 'default').trim()
      const emoteId = String(req.body?.emoteId || curProf.emoteId || 'none').trim()
      const gender = req.body?.gender === undefined ? (curProf.gender || 'unspecified') : ALLOWED_GENDERS.has(req.body.gender) ? req.body.gender : 'unspecified'
      const reqColor = String(req.body?.nameColor || '').trim().slice(0, 20)
      const nameColor = req.body?.nameColor === undefined ? (curProf.nameColor || '') : (isPro && /^#[0-9a-fA-F]{6}$/.test(reqColor)) ? reqColor : (reqColor === '' ? '' : curProf.nameColor || '')

      if (!displayName) return res.status(400).json({ code: 'display_name_length', error: 'اكتب اسم عرض من1إلى40حرف. اسم واحد يكفي، ومش لازم الاسم الرسمي.' })
      const requestedAvatar=AVATARS.find(item=>item.id===avatarId)
      const requestedFrame=AVATAR_FRAMES.find(item=>item.id===frameId)
      const backgroundId=typeof req.body?.backgroundId==='string'?req.body.backgroundId:(curProf.backgroundId||'')
      const selections=[['avatar',avatarId,curProf.avatarId],['frame',frameId,curProf.frameId],['background',backgroundId,curProf.backgroundId||'']]
      const studioChanges=selections.filter(([,id,previous])=>isStudioAssetId(id)&&id!==previous)
      if(backgroundId&&!isStudioAssetId(backgroundId))return res.status(400).json({code:'background_invalid',error:'الخلفية غير صالحة.'})
      if(studioChanges.length){
        const response=await fetch(`${base}/settings/profileAssets`,{headers:fsHeaders})
        const assets=response.ok?profileAssets(fromFsDoc(await response.json()))?.assets:[]
        if(studioChanges.some(([kind,id])=>!visibleProfileAsset(assets,id,kind,isPro))){
          return res.status(403).json({code:'asset_unpublished_or_pro',error:'الأصل مش منشور أو محتاج اشتراك ساري.'})
        }
      }
      // null means the grant list could not be read, which is not the same as "no reward": a payer told their reward
      // does not exist loses something they bought, so an unreadable list stops the save with a sentence instead.
      const rewardUntil=async(kind,target)=>{try{return await rewardTargetExpiry(base,fsHeaders,user.uid,kind,target,now)}catch{return null}}
      const avatarRewardUntil=requestedAvatar?.proOnly?await rewardUntil('avatar',avatarId):''
      const frameRewardUntil=requestedFrame?.proOnly?await rewardUntil('frame',frameId):''
      if(avatarRewardUntil===null||frameRewardUntil===null)return res.status(503).json({code:'asset_reward_unconfirmed',error:'مقدرناش نتأكد إن مكافأة الأصل ده سارية. مفيش تغيير اتحفظ، جرّب تاني.'})
      if(avatarId!==curProf.avatarId&&!isStudioAssetId(avatarId)){
        if(!requestedAvatar){
          const config=validAvatarImage(avatarId)?await fetch(`${base}/settings/app`,{headers:fsHeaders}):null
          const approved=config?.ok&&fromFsDoc(await config.json()).customAvatars?.some?.(item=>item.public===true&&item.url===avatarId)
          if(!approved)return res.status(400).json({code:'avatar_unpublished',error:'الصورة الرمزية مش منشورة.'})
        }else if((requestedAvatar.vipOnly||requestedAvatar.proOnly&&!isPro)&&!avatarRewardUntil){
          return res.status(403).json({code:'avatar_not_allowed',error:'الصورة الرمزية محتاجة صلاحية أو مكافأة سارية.'})
        }
      }
      if(frameId!==curProf.frameId&&!isStudioAssetId(frameId)&&(!requestedFrame||((requestedFrame.vipOnly||requestedFrame.proOnly&&!isPro)&&!frameRewardUntil))){
        return res.status(403).json({code:'frame_not_allowed',error:'الإطار محتاج صلاحية أو مكافأة سارية.'})
      }

      const modCfg = await getModerationConfig(base, fsHeaders)
      const nameCheck = checkProfanity(`${displayName} ${usernameChoice.retained ? '' : rawUsername}`, modCfg)
      if (!nameCheck.ok) return res.status(400).json({ code: 'name_not_allowed', error: 'الاسم أو اليوزرنيم يحتوي على كلمات غير مسموحة' })

      if (rawUsername !== curProf.username && isReservedUsername(rawUsername, modCfg.reservedUsernames)) return res.status(403).json({ code: 'username_reserved', error: 'اسم المستخدم محجوز للإدارة أو من الأسماء المميزة المحمية.' })
      const claim = await usernameClaimWrites({ base, headers: fsHeaders, projectId: sa.project_id, uid: user.uid, previous: curProf.username, next: rawUsername, nowIso })
      if (!claim.ok) return res.status(claim.status).json({ code: claim.code, error: claim.error })
      const writes = claim.writes

      const badges = computeEarnedBadges({ ...curProf, isPro })
      const safeFrame = frameId
      const safeEmote = (emoteId.startsWith('vip_') && curProf.emoteId !== emoteId) ? (curProf.emoteId || 'none') : (!isPro && (emoteId === 'crown' || emoteId === 'flame') ? 'none' : emoteId)
      const myRefCode = curProf.referralCode || referralCodeForUid(user.uid)
          const changes = { uid: user.uid, displayName, username: rawUsername, avatarId, frameId: safeFrame, backgroundId, avatarRewardUntil, frameRewardUntil, proAppearanceUntil, emoteId: safeEmote, gender, nameColor, referralCode: myRefCode, isPro, badges, updatedAt: nowIso }
      const updated = { ...curProf, ...changes }
      const profName = `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`
      const profWrite = profRaw ? partialUpdateWrite(profName, changes, { updateTime: profRaw.updateTime }) : { currentDocument: { exists: false }, update: { name: profName, fields: toFsDoc({ ...curProf, ...changes }) } }
      writes.push(profWrite)
      writes.push({ update: { name: `projects/${sa.project_id}/databases/(default)/documents/referralCodes/${myRefCode}`, fields: toFsDoc({ uid: user.uid, code: myRefCode, createdAt: curProf.createdAt || nowIso }) } })
      const wr = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!wr.ok) return res.status(409).json({ code: 'profile_changed', error: 'الاسم أو بيانات الحساب اتغيرت أثناء الحفظ. مفيش تغيير جزئي اتحفظ، حاول تاني.' })

      await cascadeAuthorUpdates(base, sa, fsHeaders, user.uid, {
        authorName: displayName,
        authorUsername: rawUsername,
        authorAvatar: avatarId,
        authorNameColor: nameColor,
        authorIsPro: isPro
      })
      return res.status(200).json({ ok: true, profile: updated })
    }

    const filterRoot=`projects/${sa.project_id}/databases/(default)/documents`
    const blk = isUserBlocked(curProf, now)
    if (blk.blocked && !String(action || '').startsWith('admin_')) {
      return res.status(403).json({ error: blk.error })
    }

    
    if (action === 'claim_referral') {
      const cleanCode = String(req.body?.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      if (!cleanCode || cleanCode.length < 6) return res.status(400).json({ error: 'كود الدعوة غير صالح' })
      if (curProf.referredBy) return res.status(409).json({ error: 'تم استخدام كود دعوة لهذا الحساب من قبل' })
      const rcRes = await fetch(`${base}/referralCodes/${encodeURIComponent(cleanCode)}`, { headers: fsHeaders })
      if (!rcRes.ok) return res.status(404).json({ error: 'كود الدعوة غير موجود' })
      const rcDoc = fromFsDoc(await rcRes.json())
      if (!rcDoc?.uid || rcDoc.uid === user.uid) return res.status(400).json({ error: 'لا يمكنك استخدام كود الدعوة الخاص بك' })
      const refProfRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(rcDoc.uid)}`, { headers: fsHeaders })
      if (!refProfRes.ok) return res.status(404).json({ error: 'حساب الداعي غير موجود' })
      const refRaw = await refProfRes.json()
      const refProf = fromFsDoc(refRaw)
      const refBonus = Math.max(0, Number(ptsRules.referralInviter ?? 15))
      const welcomeBonus = Math.max(0, Number(ptsRules.referralInvitee ?? 5))
      const nextRefPts = (Number(refProf.points) || 0) + refBonus
      const nextMyPts = (Number(curProf.points) || 0) + welcomeBonus
      const referralWrites = [
        ownProfileWrite({ referredBy: rcDoc.uid, referredCode: cleanCode, points: nextMyPts, updatedAt: nowIso }),
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${rcDoc.uid}`, { points: nextRefPts, referralsCount: (Number(refProf.referralsCount) || 0) + 1, updatedAt: nowIso }, { updateTime: refRaw.updateTime }),
        // Referral ledger: one row per invited account (exists:false makes a second claim fail atomically)
        { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/referrals/${user.uid}`, fields: toFsDoc({ inviteeUid: user.uid, inviterUid: rcDoc.uid, code: cleanCode, status: 'registered', inviterBonus: refBonus, inviteeBonus: welcomeBonus, ts: nowIso }) } }
      ]
      // Both balances move here, so both ledger rows travel with them in the same commit.
      for (const entry of [
        { uid: rcDoc.uid, delta: refBonus, reason: 'مكافأة دعوة صديق جديد', refId: user.uid, actor: user.uid },
        { uid: user.uid, delta: welcomeBonus, reason: 'مكافأة الانضمام عبر كود دعوة', refId: rcDoc.uid, actor: rcDoc.uid }
      ]) {
        const ledger = memberPointsLedgerWrite({ root: `projects/${sa.project_id}/databases/(default)/documents`, category: 'referral', at: nowIso, ...entry })
        if (ledger) referralWrites.push(ledger)
      }
      const wr = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({ writes: referralWrites })
      })
      if (!wr.ok) return res.status(409).json({ error: 'تعذر تفعيل كود الدعوة' })
      return res.status(200).json({ ok: true, points: nextMyPts, welcomeBonus })
    }

    if (action === 'bookmark') {
      const { postId, bookmarked } = req.body || {}
      if (!isSafeId(postId)) return res.status(400).json({ error: 'postId مطلوب' })
      const result=await setCommunityBookmark({base,headers:fsHeaders,uid:user.uid,postId,bookmarked,nowIso})
      return res.status(result.status).json(result.body)
    }

    function todayIso() { return new Date().toISOString().slice(0, 10) }
function calcDailyCappedPoints(prof, addPts, rules = POINTS) {
  const prevDate = prof.dailyActionDate || ''
  const prevDaily = prevDate === todayIso() ? (Number(prof.dailyActionPoints) || 0) : 0
  const allowed = Math.max(0, Math.min(addPts, (rules?.dailyActionCap || 10) - prevDaily))
  return {
    nextPoints: Math.max(0, (Number(prof.points) || 0) + allowed),
    dailyActionDate: todayIso(),
    dailyActionPoints: prevDaily + allowed
  }
}

    if (action === 'create_post') {
      if (!(await isStaffOrOwner(base, fsHeaders, user)) && !hasProfileIdentity(curProf)) return res.status(400).json({ error: 'أكمل اسم العرض واسم المستخدم (@username) في حسابك قبل النشر في المجتمع.' })
      const { room, title, body, tag = 'question', asOfficialRafeeq = false } = req.body || {}
      if (!ALLOWED_ROOMS.has(room)) return res.status(400).json({ error: 'الغرفة غير صالحة' })
      const postRlId = `post_${user.uid}`
      const postRlRes = await fetch(`${base}/rateLimits/${encodeURIComponent(postRlId)}`, { headers: fsHeaders })
      const postRlRaw = postRlRes.ok ? await postRlRes.json() : null
      const postRl = postRlRaw ? fromFsDoc(postRlRaw) : null
      if (postRl && now - Number(postRl.lastAttemptMs || 0) < POST_RATE_MS) {
        return res.status(429).json({ error: 'استنى دقيقة بين كل منشور والتاني' })
      }
      const cleanTag = (ALLOWED_TAGS.has(tag) || /^[a-z0-9_-]{2,32}$/i.test(String(tag || '').trim())) ? String(tag).trim() : 'question'
      const cleanTitle = String(title || '').trim().slice(0, 120)
      const cleanBody = String(body || '').trim().slice(0, 1500)
      if (cleanBody.length < 4) {
        return res.status(400).json({ error: 'اكتب تفاصيل واضحة للمشاركة (4 أحرف على الأقل).' })
      }

      const modCfg = await getModerationConfig(base, fsHeaders)
      const profCheck = checkProfanity(`${cleanTitle} ${cleanBody}`, modCfg)

      // The «مشرف المجتمع» badge and the post are a community power, not a staff one (independent review, W6a-1).
      const staffPostOk = await canSpeakAsOfficial(base, fsHeaders, user)
      const official = asOfficialRafeeq ? staffPostOk : false
      const postId = `post_${now}_${user.uid.slice(0, 6)}`
      const capP = calcDailyCappedPoints(curProf, ptsRules.post, ptsRules)
      const nextPoints = capP.nextPoints
      const nextPosts = (Number(curProf.postsCount) || 0) + 1
      const nextBadges = computeEarnedBadges({ ...curProf, isPro, points: nextPoints, postsCount: nextPosts })

      const postFields = {
        id: postId,
        room,
        tag: cleanTag,
        uid: user.uid,
        authorName: official ? 'رفيق' : (curProf.displayName || 'مستخدم رفيق'),
        authorUsername: official ? 'rafeeq' : (curProf.username || ''),
        authorAvatar: official ? 'rafeeq_logo' : (curProf.avatarId || 'av_1'),
        authorFrame: official ? 'gold' : (curProf.frameId || 'default'),
        authorGender: curProf.gender || 'unspecified',
        authorNameColor: official ? '#F4B942' : (curProf.nameColor || ''),
        authorCustomTag: official ? { label: 'فريق رفيق', bg: '#123F46', text: '#F4B942' } : (curProf.customTag || (staffPostOk ? { label: 'مشرف المجتمع', bg: '#1E3A8A', text: '#BAE6FD' } : null)),
        authorIsPro: official ? true : isPro,
        // A persona write carries no points field at all: a number under «رفيق» would either be the app's own score
        // (invented) or the staff member's real total, which is the same leak, quieter.
        ...(official ? {} : { authorPoints: nextPoints }),
        isOfficialRafeeq: official,
        authorVerified: official ? true : !!curProf.isVerified,
        pinned: false,
        locked: false,
        title: cleanTitle,
        body: cleanBody,
        likesCount: 0,
        dislikesCount: 0,
        commentsCount: 0,
        acceptedCommentId: '',
        reportCount: 0,
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso
      }

      if (!profCheck.ok) {
        postFields.status='hold';if(!official)postFields.authorPoints=Number(curProf.points)||0
        const reviewId=`review_${postId}`
        const held=await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes:[{currentDocument:postRlRaw?.updateTime?{updateTime:postRlRaw.updateTime}:{exists:false},update:{name:`${filterRoot}/rateLimits/${postRlId}`,fields:toFsDoc({uid:user.uid,lastAttemptMs:now,updatedAt:nowIso})}},{currentDocument:{exists:false},update:{name:`${filterRoot}/communityPosts/${postId}`,fields:toFsDoc(postFields)}},filterReviewWrite(filterRoot,{id:reviewId,type:'post',postId,uid:user.uid,email:user.email,matchedWord:profCheck.matchedWord,text:cleanBody,title:cleanTitle,nowIso})]})})
        if(!held.ok)return res.status(409).json({error:'تعذر حفظ النص للمراجعة. النص ما اتنشرش، جرّب تاني.'})
        return res.status(202).json({ok:true,reviewRequired:true,reviewId,code:'filter_review_required',message:FILTER_REVIEW_WARNING})
      }
      const profFields = { isPro, proAppearanceUntil, points: nextPoints, dailyActionDate: capP.dailyActionDate, dailyActionPoints: capP.dailyActionPoints, postsCount: nextPosts, badges: nextBadges, updatedAt: nowIso }
      const postDelta = nextPoints - (Number(curProf.points) || 0)
      const writes = [
        { update: { name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${postRlId}`, fields: toFsDoc({ uid: user.uid, lastAttemptMs: now, updatedAt: nowIso }) } },
        { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, fields: Object.fromEntries(Object.entries(postFields).map(([k, v]) => [k, toFsValue(v)])) } }
      ]
      // A persona post is not personal activity: no postsCount, no badges, no points. The ledger stays a full record of
      // every award, which is exactly why a persona write must not create one.
      const postLedger = memberPointsLedgerWrite({ root: `projects/${sa.project_id}/databases/(default)/documents`, uid: user.uid, delta: postDelta, category: 'interaction', reason: 'نشر مشاركة في المجتمع', refId: postId, actor: user.uid, at: nowIso })
      writes.push(...personalActivityWrites(official, { profileWrite: ownProfileWrite, profileFields: profFields, ledger: postLedger }))
      // The persona post itself is audited: who spoke as «رفيق», in which room, on which post.
      if (official) writes.push(officialVoiceAudit({ root: `projects/${sa.project_id}/databases/(default)/documents`, by: user.email, action: 'official_post', targetId: postId, postId, room: String(room || '') }))
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({ writes })
      })
      if (!r.ok) {
        const errTxt = await r.text().catch(() => '')
        console.error('create_post commit failed:', r.status, errTxt.slice(0, 300))
        return res.status(500).json({ error: 'تعذر نشر المشاركة، حاول مرة أخرى.', code: 'post_publish_failed' })
      }
      await notifyMentions(sa, base, fsHeaders, `${cleanTitle} ${cleanBody}`, postFields.authorName, user.uid, postId)
      return res.status(200).json({ ok: true, post: postFields, points: nextPoints, badges: nextBadges })
    }

    if (action === 'edit_own_post') {
      const { postId, title, body, tag } = req.body || {}
      if (!isSafeId(postId)) return res.status(400).json({ error: 'postId غير صالح' })
      const postRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(postRes.status === 404 ? 404 : 503).json({ error: 'تعذر تأكيد المشاركة الحالية.' })
      const postRaw = await postRes.json(), post = fromFsDoc(postRaw)
      // Editing someone else's post, and skipping the edit window, is the moderation action STAFF_PERM exists for:
      // it needs the community permission, not any staff row (independent review, W6a-1).
      const staffOk = await canSpeakAsOfficial(base, fsHeaders, user)
      if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالتعديل' })
      if (!staffOk && !postEditAllowed(post.createdAt, isPro)) return res.status(403).json({ error: POST_EDIT_LOCKED_MESSAGE })
      if (post.status !== 'active') return res.status(409).json({ error: 'تعديل النص متاح للمنشور الظاهر فقط. السجل المحذوف أو المخفي مش هيتغير.' })
      if ((req.body?.expectedBody !== undefined && req.body.expectedBody !== post.body) || (req.body?.expectedTitle !== undefined && req.body.expectedTitle !== (post.title || ''))) return res.status(409).json({ error: 'المنشور اتغير من وقت فتح التعديل. احتفظ بنصك وراجع النسخة الحالية.' })
      const cleanTitle = String(title ?? post.title ?? '').trim(), cleanBody = String(body ?? post.body ?? '').trim()
      if (cleanTitle.length > 120 || cleanBody.length > 1500 || cleanBody.length < 4) return res.status(400).json({ error: 'العنوان بحد أقصى 120 حرف، والنص من 4 إلى 1500 حرف. النص ما اتقصّش أو اتحفظش.' })
      const cleanTag = (ALLOWED_TAGS.has(tag) || /^[a-z0-9_-]{2,32}$/i.test(String(tag || '').trim())) ? String(tag).trim() : (post.tag || 'question')
      if (cleanTitle === (post.title || '') && cleanBody === post.body && cleanTag === (post.tag || 'question')) return res.status(200).json({ ok: true, title: cleanTitle, body: cleanBody, tag: cleanTag, editedAt: post.editedAt || '' })
      const modCfg = await getModerationConfig(base, fsHeaders)
      const profCheck = checkProfanity(`${cleanTitle} ${cleanBody}`, modCfg)
      const result = await prepareOwnPostEdit({ base, headers: fsHeaders, root: filterRoot, postId, postRaw, post, user, staffEdit: staffOk, candidate: { title: cleanTitle, body: cleanBody, tag: cleanTag }, flagged: !profCheck.ok, matchedWord: profCheck.matchedWord || '', nowIso, now })
      // An edit can add a handle the post did not have. That person is being spoken to now, so they are told now;
      // handles that were already there were told when the post was first written and are not told again.
      if (result.status === 200 && result.body?.ok) {
        const added = addedMentionHandles(`${post.title || ''} ${post.body || ''}`, `${cleanTitle} ${cleanBody}`)
        if (added.length) await notifyMentions(sa, base, fsHeaders, added.map(handle => `@${handle}`).join(' '), post.authorName || 'عضو', post.uid, postId)
      }
      return res.status(result.status).json(result.body)
    }

    if (action === 'create_comment') {
      if (!(await isStaffOrOwner(base, fsHeaders, user)) && !hasProfileIdentity(curProf)) return res.status(400).json({ error: 'أكمل اسم العرض واسم المستخدم (@username) في حسابك قبل التعليق في المجتمع.' })
      const { postId, body, parentCommentId = '', replyToUsername = '', asOfficialRafeeq = false } = req.body || {}
      const cleanBody = String(body || '').trim().slice(0, 1000)
      if (!isSafeId(postId) || cleanBody.length < 2) return res.status(400).json({ error: 'اكتب تعليقاً واضحاً' })
      if (parentCommentId && !isSafeId(parentCommentId)) return res.status(400).json({ error: 'بيانات الرد غير صالحة' })

      const modCfg = await getModerationConfig(base, fsHeaders)
      const profCheck = checkProfanity(cleanBody, modCfg)

      const rlId = `comm_${user.uid}`
      const rlRes = await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}`, { headers: fsHeaders })
      const rlRaw = rlRes.ok ? await rlRes.json() : null
      const rl = rlRaw ? fromFsDoc(rlRaw) : null
      if (rl && now - Number(rl.lastAttemptMs || 0) < 4000) {
        return res.status(429).json({ error: 'انتظر 4 ثواني بين التعليقات' })
      }

      const postRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const postDoc = await postRes.json()
      const post = fromFsDoc(postDoc)
      if (post.status !== 'active') return res.status(400).json({ error: 'المشاركة مش متاحة للتعليقات' })
      if (parentCommentId) {
        const parentRes = await fetch(`${base}/${targetPathOf('comment', postId, parentCommentId)}`, { headers: fsHeaders })
        if (!parentRes.ok) return res.status(404).json({ error: 'التعليق الأصلي غير موجود' })
        const parentComment = fromFsDoc(await parentRes.json())
        if (parentComment.status !== 'active') return res.status(400).json({ error: 'التعليق الأصلي مش متاح للردود' })
      }
      // Commenting on a locked thread and speaking as «رفيق» are the same permission: the community one.
      const staffOk = await canSpeakAsOfficial(base, fsHeaders, user)
      if (post.locked && !staffOk) return res.status(403).json({ error: 'تم قفل التعليقات على هذه المشاركة من الإدارة' })

      const official = asOfficialRafeeq ? staffOk : false
      const commentId = `c_${now}_${user.uid.slice(0, 6)}`
      const capC = calcDailyCappedPoints(curProf, ptsRules.comment, ptsRules)
      const nextPoints = capC.nextPoints
      const nextComments = (Number(curProf.commentsCount) || 0) + 1
      const nextBadges = computeEarnedBadges({ ...curProf, isPro, points: nextPoints, commentsCount: nextComments })

      const cFields = {
        id: commentId,
        postId,
        parentCommentId: String(parentCommentId || '').slice(0, 80),
        replyToUsername: String(replyToUsername || '').slice(0, 64),
        uid: user.uid,
        authorName: official ? 'رفيق' : (curProf.displayName || 'مستخدم رفيق'),
        authorUsername: official ? 'rafeeq' : (curProf.username || ''),
        authorAvatar: official ? 'rafeeq_logo' : (curProf.avatarId || 'av_1'),
        authorFrame: official ? 'gold' : (curProf.frameId || 'default'),
        authorNameColor: official ? '#F4B942' : (curProf.nameColor || ''),
        authorCustomTag: official ? { label: 'فريق رفيق', bg: '#123F46', text: '#F4B942' } : (curProf.customTag || (staffOk ? { label: 'مشرف المجتمع', bg: '#1E3A8A', text: '#BAE6FD' } : null)),
        authorIsPro: official ? true : isPro,
        // A persona write carries no points field at all: a number under «رفيق» would either be the app's own score
        // (invented) or the staff member's real total, which is the same leak, quieter.
        ...(official ? {} : { authorPoints: nextPoints }),
        isOfficialRafeeq: official,
        authorVerified: official ? true : !!curProf.isVerified,
        body: cleanBody,
        likesCount: 0,
        dislikesCount: 0,
        isAccepted: false,
        reportCount: 0,
        status: 'active',
        createdAt: nowIso
      }

      if (!profCheck.ok) {
        cFields.status='hold';if(!official)cFields.authorPoints=Number(curProf.points)||0
        const reviewId=`review_${commentId}`
        const held=await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes:[{currentDocument:rlRaw?.updateTime?{updateTime:rlRaw.updateTime}:{exists:false},update:{name:`${filterRoot}/rateLimits/${rlId}`,fields:toFsDoc({uid:user.uid,lastAttemptMs:now,updatedAt:nowIso})}},{currentDocument:{exists:false},update:{name:`${filterRoot}/communityPosts/${postId}/comments/${commentId}`,fields:toFsDoc(cFields)}},filterReviewWrite(filterRoot,{id:reviewId,type:'comment',postId,commentId,uid:user.uid,email:user.email,matchedWord:profCheck.matchedWord,text:cleanBody,nowIso})]})})
        if(!held.ok)return res.status(409).json({error:'تعذر حفظ التعليق للمراجعة. التعليق ما اتنشرش، جرّب تاني.'})
        return res.status(202).json({ok:true,reviewRequired:true,reviewId,code:'filter_review_required',message:FILTER_REVIEW_WARNING})
      }
      const profFields = { isPro, proAppearanceUntil, points: nextPoints, dailyActionDate: capC.dailyActionDate, dailyActionPoints: capC.dailyActionPoints, commentsCount: nextComments, badges: nextBadges, updatedAt: nowIso }
      const commentDelta = nextPoints - (Number(curProf.points) || 0)
      const writes = [
        { update: { name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${rlId}`, fields: { uid: toFsValue(user.uid), lastAttemptMs: toFsValue(now) } } },
        { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}/comments/${commentId}`, fields: Object.fromEntries(Object.entries(cFields).map(([k, v]) => [k, toFsValue(v)])) } },
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, { commentsCount: (Number(post.commentsCount) || 0) + 1, updatedAt: nowIso }, { updateTime: postDoc.updateTime })
      ]
      // Same rule as a persona post: the member's uid stays for the audit trail, and their own commentsCount, badges
      // and points stay out of it.
      const commentLedger = memberPointsLedgerWrite({ root: `projects/${sa.project_id}/databases/(default)/documents`, uid: user.uid, delta: commentDelta, category: 'interaction', reason: 'إضافة تعليق في المجتمع', refId: commentId, actor: user.uid, at: nowIso })
      writes.push(...personalActivityWrites(official, { profileWrite: ownProfileWrite, profileFields: profFields, ledger: commentLedger }))
      if (official) writes.push(officialVoiceAudit({ root: `projects/${sa.project_id}/databases/(default)/documents`, by: user.email, action: 'official_comment', targetId: commentId, postId }))
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({ writes })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر إضافة التعليق، حاول مرة أخرى' })
      const mentionedUids = await notifyMentions(sa, base, fsHeaders, cleanBody, cFields.authorName, user.uid, postId, commentId)
      if (parentCommentId) {
        try {
          const pcRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(parentCommentId)}`, { headers: fsHeaders })
          if (pcRes.ok) {
            const pc = fromFsDoc(await pcRes.json())
            if (pc?.uid && pc.uid !== user.uid && !mentionedUids.has(pc.uid)) {
              mentionedUids.add(pc.uid)
              const reply = await storedNotification('community_reply', { name: cFields.authorName || 'عضو', text: notificationPreview(cleanBody) })
              await notifyUserInboxAndPush(sa, base, fsHeaders, pc.uid, reply.title, reply.body, postId, 'community_reply', commentId)
            }
          }
        } catch {}
      }
      if (post.uid && post.uid !== user.uid && !mentionedUids.has(post.uid)) {
        const onPost = await storedNotification('community_comment', { name: cFields.authorName || 'عضو', text: notificationPreview(cleanBody) })
        // A comment on the post itself is a comment, not a reply: the type is what the inbox labels it with and
        // what decides where tapping it goes.
        await notifyUserInboxAndPush(sa, base, fsHeaders, post.uid, onPost.title, onPost.body, postId, 'community_comment', commentId)
      }
      return res.status(200).json({ ok: true, comment: cFields, points: nextPoints, badges: nextBadges })
    }

    if (action === 'vote') {
      const { targetType, postId, commentId, vote } = req.body || {}
      const targetPath = targetPathOf(targetType, postId, commentId)
      const targetRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!targetRes.ok) return res.status(404).json({ error: 'العنصر غير موجود' })
      const targetDoc = await targetRes.json()
      const target = fromFsDoc(targetDoc)
      if (target.uid === user.uid) return res.status(400).json({ error: 'لا يمكنك تقييم منشورك أو تعليقك الشخصي.' })
      if (await overActionLimit(sa, base, fsHeaders, user.uid, 'vote', 60, 60000))
        return res.status(429).json({ error: 'تصويتات كتير في وقت قصير. استنى شوية.', code: 'rate_limited' })

      const voteId = `${targetType}_${dedupeRef(targetType, postId, commentId)}_${user.uid}`
      const voteRes = await fetch(`${base}/communityVotes/${encodeURIComponent(voteId)}`, { headers: fsHeaders })
      const voteRaw = voteRes.ok ? await voteRes.json() : null
      const prevVoteDoc = voteRaw ? fromFsDoc(voteRaw) : null
      const evalVote = computeNextVoteState(prevVoteDoc?.vote || 0, vote)

      const nextLikes = Math.max(0, (Number(target.likesCount) || 0) + evalVote.likeDelta)
      const nextDislikes = Math.max(0, (Number(target.dislikesCount) || 0) + evalVote.dislikeDelta)

      const writes = [
        { currentDocument: voteRaw?.updateTime ? { updateTime: voteRaw.updateTime } : { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityVotes/${voteId}`, fields: toFsDoc({ uid: user.uid, targetId: commentId || postId, vote: evalVote.nextVote, updatedAt: nowIso }) } },
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/${targetPath}`, { likesCount: nextLikes, dislikesCount: nextDislikes }, { updateTime: targetDoc.updateTime })
      ]

      if (target.uid && isSafeId(target.uid) && evalVote.authorPointsDelta !== 0) {
        const aRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(target.uid)}`, { headers: fsHeaders })
        if (aRes.ok) {
          const aRaw = await aRes.json()
          const aProf = fromFsDoc(aRaw)
          const likeDay = new Date().toISOString().slice(0, 10)
          const prevLikePts = aProf.dailyLikeDate === likeDay ? (Number(aProf.dailyLikePts) || 0) : 0
          const likeCap = Number(ptsRules?.dailyLikeCap ?? POINTS.dailyLikeCap) || 25
          const deltaPts = evalVote.authorPointsDelta > 0
            ? Math.max(0, Math.min(evalVote.authorPointsDelta, likeCap - prevLikePts))
            : evalVote.authorPointsDelta
          const nextLikePts = Math.max(0, prevLikePts + deltaPts)
          const nextPts = Math.max(0, (Number(aProf.points) || 0) + deltaPts)
          const nextLikesRec = Math.max(0, (Number(aProf.likesReceived) || 0) + evalVote.likeDelta)
          const nextBadges = computeEarnedBadges({ ...aProf, points: nextPts, likesReceived: nextLikesRec })
          writes.push(partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${target.uid}`, { points: nextPts, likesReceived: nextLikesRec, badges: nextBadges, dailyLikeDate: likeDay, dailyLikePts: nextLikePts }, { updateTime: aRaw.updateTime }))
        }
      }

      if(evalVote.nextVote===1&&evalVote.likeDelta>0&&target.status==='active'&&isTrustedReporter(curProf,now)&&isSafeId(target.uid)){
        const ref=user.uid+'|'+target.uid
        const awarded=await fetch(`${base}/qualifiedAwards/${awardKey('qualifiedLike',ref)}`,{headers:fsHeaders})
        if(awarded.status===404){
          const day=cairoPeriod(new Date(now))
          const capId=awardKey('daily',target.uid+'|'+day)
          const quotaResponse=await fetch(`${base}/qualifiedLikeDays/${capId}`,{headers:fsHeaders})
          if(quotaResponse.ok||quotaResponse.status===404){
            const quota=quotaResponse.ok?await quotaResponse.json():null
            const previous=fromFsDoc(quota||{}).count||0
            const amount=Math.min(ptsRules.qualifiedLike,ptsRules.recipientDailyLikes-previous)
            if(amount>0){
              writes.push(...qualifiedAwardWrites({root,kind:'qualifiedLike',reference:ref,uid:target.uid,actor:user.uid,points:amount,at:nowIso}))
              writes.push(partialUpdateWrite(`${root}/qualifiedLikeDays/${capId}`,{count:previous+amount,day},{...(quota?{updateTime:quota.updateTime}:{exists:false})}))
            }
          }
        }
      }
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تحديث التقييم' })
      if (evalVote.nextVote === 1 && evalVote.likeDelta > 0 && target.uid && target.uid !== user.uid) {
        const profDisp = curProf?.displayName && !curProf.displayName.startsWith('عضو رفيق ') ? curProf.displayName : ''
        const likerName = String(profDisp || (curProf?.username ? `@${curProf.username}` : '') || user.name || 'عضو في رفيق')
        const like = await storedNotification(targetType === 'post' ? 'community_like_post' : 'community_like_comment', { name: likerName, text: targetType === 'post' ? String(target.title || target.body || '').slice(0, 60) : String(target.body || '').slice(0, 60) })
        await notifyUserInboxAndPush(sa, base, fsHeaders, target.uid, like.title, like.body, postId, 'community_like', commentId || '').catch(() => {})
      }
      return res.status(200).json({ ok: true, myVote: evalVote.nextVote, likesCount: nextLikes, dislikesCount: nextDislikes })
    }

    if (action === 'best_answer') {
      const { postId, commentId, unselect = false } = req.body || {}
      const postPath = targetPathOf('post', postId)
      const commentPath = targetPathOf('comment', postId, commentId)
      const postRes = await fetch(`${base}/${postPath}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const postDoc = await postRes.json()
      const post = fromFsDoc(postDoc)
      const staffOk = await canSpeakAsOfficial(base, fsHeaders, user)
      if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'صاحب السؤال فقط يحدد أفضل إجابة' })

      const cRes = await fetch(`${base}/${commentPath}`, { headers: fsHeaders })
      if (!cRes.ok) return res.status(404).json({ error: 'التعليق غير موجود' })
      const cDoc = await cRes.json()
      const comment = fromFsDoc(cDoc)
      if(post.uid===comment.uid||post.status!=='active'||comment.status!=='active')return res.status(400).json({error:'الإجابة دي مش مؤهلة للاختيار.'})
      if (unselect !== true && post.acceptedCommentId === commentId) return res.status(200).json({ ok: true, acceptedCommentId: commentId })
      if (unselect === true && post.acceptedCommentId !== commentId) return res.status(409).json({ error: 'الإجابة المقبولة اتغيرت. حدّث السؤال قبل إزالة الاختيار.' })
      if (await overActionLimit(sa, base, fsHeaders, user.uid, 'best', 30, 3600000))
        return res.status(429).json({ error: 'تغييرات كتير في أفضل إجابة. استنى شوية.', code: 'rate_limited' })
      const nextAcceptedId = unselect === true ? '' : commentId

      const docName = p => `projects/${sa.project_id}/databases/(default)/documents/${p}`
      const writes = [
        partialUpdateWrite(docName(postPath), { acceptedCommentId: nextAcceptedId, updatedAt: nowIso }, { updateTime: postDoc.updateTime }),
        partialUpdateWrite(docName(commentPath), { isAccepted: unselect !== true }, { updateTime: cDoc.updateTime })
      ]
      const authoritativePolicy=await readRewardDoc('rewardPolicies/bestAnswer')
      if(authoritativePolicy&&!validBestAnswerPolicy(fromFsDoc(authoritativePolicy)))return res.status(503).json({error:'سياسة المكافآت غير صالحة. مفيش تغيير اتحفظ.', code:'reward_policy_invalid'})
      const rewardSettings={bestAnswerPolicy:authoritativePolicy?fromFsDoc(authoritativePolicy):{enabled:false,bonus:15}}
      const existingReward=await readRewardDoc('qualifiedAwards/'+awardKey('bestAnswer',postId))
      const rewardPlan=authoritativePolicy||fromFsDoc(existingReward||{}).policyVersion===1?await planBestAnswerReward({root,read:readRewardDoc,postId,postRaw:postDoc,nextCommentId:nextAcceptedId,nextCommentRaw:unselect===true?null:cDoc,withdraw:unselect===true,actor:user.uid,eligible:post.uid===user.uid&&isTrustedReporter(curProf,now),settings:rewardSettings,at:nowIso}):{handled:false,writes:[]}
      // Points are tracked per author: switching the accepted answer moves the bonus instead of
      // granting it again (prevents farming by toggling between two comments).
      const pointDeltas = new Map()
      const addDelta = (uid, pts, cnt) => {
        if (!uid || uid === post.uid || !isSafeId(uid)) return
        const cur = pointDeltas.get(uid) || { pts: 0, cnt: 0 }
        pointDeltas.set(uid, { pts: cur.pts + pts, cnt: cur.cnt + cnt })
      }
      if (post.acceptedCommentId && isSafeId(post.acceptedCommentId) && unselect !== true) {
        const prevPath = targetPathOf('comment', postId, post.acceptedCommentId)
        const pRes = await fetch(`${base}/${prevPath}`, { headers: fsHeaders })
        if (pRes.ok) {
          const pDoc = await pRes.json()
          const prev = fromFsDoc(pDoc)
          writes.push(partialUpdateWrite(docName(prevPath), { isAccepted: false }, { updateTime: pDoc.updateTime }))
          addDelta(prev.uid, -POINTS.bestAnswer, -1)
        }
      }
      if (unselect !== true) addDelta(comment.uid, POINTS.bestAnswer, 1)
      // Un-accepting has to take the bonus back. Without this, accept then un-accept then accept again mints
      // POINTS.bestAnswer every round: un-accept never wrote a negative, so the profile kept every previous round
      // (independent review). The comment document is already un-marked in `writes` above; this is the points half.
      // The 409 above guarantees post.acceptedCommentId === commentId here, so the author is already in hand: no extra
      // read, and no way for a failed read to skip the withdrawal silently.
      if (unselect === true) addDelta(comment.uid, -POINTS.bestAnswer, -1)

      for (const [uid, d] of rewardPlan.handled?[]:pointDeltas) {
        if (!d.pts && !d.cnt) continue
        const aRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(uid)}`, { headers: fsHeaders })
        if (!aRes.ok) continue
        const aRaw = await aRes.json()
        const aProf = fromFsDoc(aRaw)
        const nextPts = Math.max(0, (Number(aProf.points) || 0) + d.pts)
        const nextBest = Math.max(0, (Number(aProf.bestAnswersCount) || 0) + d.cnt)
        const nextBadges = computeEarnedBadges({ ...aProf, points: nextPts, bestAnswersCount: nextBest })
        writes.push(partialUpdateWrite(docName(`communityProfiles/${uid}`), { points: nextPts, bestAnswersCount: nextBest, badges: nextBadges }, { updateTime: aRaw.updateTime }))
      }

      writes.push(...rewardPlan.writes)
      if(unselect!==true&&!rewardPlan.handled&&!post.acceptedCommentId&&post.uid===user.uid&&isTrustedReporter(curProf,now)){
        writes.push(...qualifiedAwardWrites({root,kind:'bestAnswer',reference:postId,uid:comment.uid,actor:user.uid,points:ptsRules.bestAnswer,at:nowIso}))
      }
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تعيين أفضل إجابة' })
      return res.status(200).json({ ok: true, acceptedCommentId: nextAcceptedId })
    }

    if (action === 'delete_item') {
      const { targetType, postId, commentId } = req.body || {}
      const targetPath = targetPathOf(targetType, postId, commentId)
      const tRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!tRes.ok) return res.status(404).json({ error: 'غير موجود' })
      const deletionRaw=await tRes.json()
      const target = fromFsDoc(deletionRaw)
      const staffOk = await canSpeakAsOfficial(base, fsHeaders, user)
      if (target.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالحذف' })

      const isUserSelfDelete = target.uid === user.uid
      const delStatus = isUserSelfDelete ? 'deleted_by_user' : 'deleted'
      const deletionPost=targetType==='post'?deletionRaw:await readRewardDoc('communityPosts/'+postId)
      if(!deletionPost)return res.status(404).json({error:'المشاركة غير موجودة'})
      const rewardWrites=targetType==='post'&&isUserSelfDelete?[]:await bestAnswerDeletionWrites({root,read:readRewardDoc,postId,targetType,commentId,postRaw:deletionPost,actor:user.uid,at:nowIso})
      const deletionChanges={status:delStatus,deletedByUser:isUserSelfDelete,deletedAt: nowIso,updatedAt:nowIso,...(rewardWrites.length?(targetType==='post'?{acceptedCommentId:''}:{isAccepted:false}):{})}
      // A best-answer withdrawal writes the same profile document, and one commit cannot carry two writes to one document.
      // When that happens the two are merged into a single profile write rather than one of them being dropped.
      const authorPath=`communityProfiles/${target.uid}`
      const rewardIdx=rewardWrites.findIndex(w=>w?.update?.name===authorPath)
      const withdrawal=await withdrawalWriteFor({ base, fsHeaders, read: readRewardDoc, targetType, target, alsoFields: rewardIdx===-1?null:fromFsDoc(rewardWrites[rewardIdx].update) })
      const mergedRewards=rewardIdx!==-1&&withdrawal?rewardWrites.map((w,i)=>i===rewardIdx?partialUpdateWrite(withdrawal.name,withdrawal.fields,{updateTime:withdrawal.updateTime}):w):rewardWrites
      const r = await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes:[partialUpdateWrite(deletionRaw.name,deletionChanges,{updateTime:deletionRaw.updateTime}),...mergedRewards,...(withdrawal&&rewardIdx===-1?[partialUpdateWrite(withdrawal.name,withdrawal.fields,{updateTime:withdrawal.updateTime})]:[])]})})
      // The commit is the delete. Until 9 Dec this result was never read, so a refused write (the usual one is a
      // 409 FAILED_PRECONDITION from the updateTime precondition, when something else wrote the row between the
      // read above and this commit) reached the client as 200 {ok:true}: the post left the screen and stayed
      // published. Every other commit in this file is checked; this one was the only one that was not.
      if (!r.ok) return res.status(409).json({ error: 'تعذر حذف المشاركة. مفيش حاجة اتغيرت — حدّث القائمة وجرّب تاني.' })
      await removeInboxForTarget(base, fsHeaders, targetType === 'post' ? 'postId' : 'commentId', targetType === 'post' ? postId : commentId)
      return res.status(200).json({ ok: true, deleted: true })
    }

    if (action === 'report') {
      const { targetType, postId, commentId, reason, note = '' } = req.body || {}
      if (!ALLOWED_REPORT_REASONS.has(reason)) return res.status(400).json({ error: 'سبب البلاغ غير صالح' })
      const targetPath = targetPathOf(targetType, postId, commentId)
      const tRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!tRes.ok) return res.status(404).json({ error: 'العنصر غير موجود' })
      const tDoc = await tRes.json()
      const target = fromFsDoc(tDoc)
      if (target.uid === user.uid) return res.status(400).json({ error: 'لا يمكنك الإبلاغ عن محتواك' })
      if (await overActionLimit(sa, base, fsHeaders, user.uid, 'report', 6, 3600000))
        return res.status(429).json({ error: 'بلاغات كتير في وقت قصير. استنى شوية.', code: 'rate_limited' })

      // Only established accounts move the auto-hide counter; every report is still stored for staff.
      const counted = isTrustedReporter(curProf, now)
      const repId = `rep_${targetType}_${dedupeRef(targetType, postId, commentId)}_${user.uid}`
      const nextCount = (Number(target.reportCount) || 0) + (counted ? 1 : 0)
      const nextStatus = counted && nextCount >= 3 && (target.status || 'active') === 'active' ? 'hold' : (target.status || 'active')

      const writes = [
        {
          currentDocument: { exists: false },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/communityReports/${repId}`,
            fields: toFsDoc({
              targetType,
              postId,
              commentId: commentId || '',
              targetAuthorUid: target.uid || '',
              preview: String(target.title || target.body || '').slice(0, 120),
              reason,
              note: String(note || '').slice(0, 300),
              reporterUid: user.uid,
              counted,
              status: 'open',
              ts: nowIso
            })
          }
        }
      ]
      // Mirror kept for the admin "user reports" list (written only after validation).
      writes.push({
        currentDocument: { exists: false },
        update: {
          name: `projects/${sa.project_id}/databases/(default)/documents/userReports/${repId}`,
          fields: toFsDoc({ reporterUid: user.uid, postId, commentId: commentId || '', reason, status: 'open', createdAt: nowIso })
        }
      })
      if (counted) {
        writes.push(partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/${targetPath}`, { reportCount: nextCount, status: nextStatus }, { updateTime: tDoc.updateTime }))
      }
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'أبلغت عن هذا المحتوى من قبل' })
      return res.status(200).json({ ok: true, autoHidden: nextStatus === 'hold' || nextStatus === 'hidden' })
    }

    // Staff / Admin actions: each one names the box it needs (STAFF_PERM above). communityMod keeps the audience
    // the community screen already has — a community_mod record with no community box stored reaches moderation.
    const staff = await requireStaff(req, STAFF_PERM[action] ?? null, { communityMod: true })
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    const docName = p => `projects/${sa.project_id}/databases/(default)/documents/${p}`

    if (action === 'admin_edit_support_reply') {
      const result = await editSupportReply({ base, headers: fsHeaders, projectId: sa.project_id, actor: staff, ticketId: req.body?.ticketId, messageId: req.body?.messageId, text: req.body?.text, expectedText: req.body?.expectedText, nowIso })
      return res.status(result.status).json(result.body)
    }

    if (action === 'admin_review_filtered') {
      const result=await resolveFilterReview({base,headers:fsHeaders,root:filterRoot,actor:staff,reviewId:req.body?.reviewId,decision:req.body?.decision,expectedReview:req.body?.expectedReview,nowIso})
      return res.status(result.status).json(result.body)
    }

    if (action === 'admin_edit') {
      const { targetType, postId, commentId, title, body } = req.body || {}
      const targetPath = targetPathOf(targetType, postId, commentId)
      const beforeResponse = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!beforeResponse.ok) return res.status(beforeResponse.status === 404 ? 404 : 503).json({ error: 'تعذر تأكيد المحتوى الحالي.' })
      const beforeRaw = await beforeResponse.json(), before = fromFsDoc(beforeRaw)
      if (['deleted','deleted_by_user'].includes(before.status) || before.deletedByUser) return res.status(409).json({ error: 'المحتوى المحذوف محفوظ في السجل للقراءة فقط.' })
      if ((req.body?.expectedBody !== undefined && req.body.expectedBody !== before.body) || (req.body?.expectedTitle !== undefined && req.body.expectedTitle !== before.title)) return res.status(409).json({ error: 'المحتوى اتغير. احتفظ بتعديلك وراجع آخر نسخة.' })
      if(title!==undefined&&String(title).trim().length>120)return res.status(400).json({error:'العنوان حدّه120 حرف، من غير قص تلقائي'})
      if(body!==undefined&&String(body).trim().length>(targetType==='comment'?1000:1500))return res.status(400).json({error:'النص أطول من الحد المسموح، من غير قص تلقائي'})
      const fields = { updatedAt: nowIso, editedAt: nowIso, editedByAdmin: true }
      if (targetType === 'post' && title !== undefined) fields.title = String(title).trim().slice(0, 120)
      if (body !== undefined) fields.body = String(body).trim().slice(0, targetType === 'comment' ? 1000 : 1500)
      if (body !== undefined && fields.body.length < 2) return res.status(400).json({ error: 'المحتوى المعدل قصير جداً.' })
      const writes = [partialUpdateWrite(docName(targetPath), fields, { updateTime: beforeRaw.updateTime }), { currentDocument: { exists: false }, update: { name: docName(`auditLog/${crypto.randomUUID()}`), fields: { ...toFsDoc({ by: staff.email, action: 'edit_community_content', targetPath, previousTitle: before.title || '', previousBody: before.body || '', replacement: fields }), ts: { timestampValue: nowIso } } } }]
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'المحتوى اتغير أو تعذر حفظ السجل. مفيش تعديل جزئي اتحفظ.' })
      return res.status(200).json({ ok: true, editedAt: nowIso })
    }

    if (action === 'admin_pin_lock') {
      const { postId, pinned, locked } = req.body || {}
      const fields = { updatedAt: nowIso }
      if (typeof pinned === 'boolean') fields.pinned = pinned
      if (typeof locked === 'boolean') fields.locked = locked
      if(typeof pinned!=='boolean'&&typeof locked!=='boolean')return res.status(400).json({error:'حدد تغيير التثبيت أو التعليقات'})
      const path=targetPathOf('post',postId),beforeRaw=await readRewardDoc(path)
      if(!beforeRaw)return res.status(404).json({error:'المشاركة غير موجودة'})
      const before=fromFsDoc(beforeRaw)
      if(req.body.expectedPostControl&&['pinned','locked','status','title'].some(key=>JSON.stringify(before[key]??null)!==JSON.stringify(req.body.expectedPostControl[key]??null)))return res.status(409).json({error:'بيانات المنشور اتغيّرت بعد المراجعة. حدّث وراجع تاني.'})
      const writes=[partialUpdateWrite(beforeRaw.name,fields,{updateTime:beforeRaw.updateTime}),{currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:{...toFsDoc({by:staff.email,action:'control_community_post',postId,previous:{pinned:before.pinned??null,locked:before.locked??null},changes:fields}),ts:{timestampValue:nowIso}}}}]
      const r=await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes})})
      if(!r.ok)return res.status(409).json({error:'المنشور اتغيّر أو الحفظ ما اكتملش. مفيش تغيير جزئي.'})
      return res.status(200).json({ ok: true })
    }

    // The audited delete the dashboard's community tab uses for test rows: a post that is already deleted, or an
    // empty member shell. The guards live in server/_communityPurge.js. The delete and its audit row go in one commit,
    // so a purge either happened with a record of who did it or did not happen at all.
    if (action === 'admin_purge_community_row') {
      const { kind, id, reason } = req.body || {}
      if (kind !== 'post' && kind !== 'profile') return res.status(400).json({ error: 'حدد نوع السجل: منشور أو ملف' })
      const reasonText = String(reason || '').trim()
      if (reasonText.length < 5) return res.status(400).json({ error: 'اكتب سبب الحذف (٥ حروف على الأقل)' })
      let path
      try { path = docPath(kind === 'post' ? 'communityPosts' : 'communityProfiles', id) } catch { return res.status(400).json({ error: 'هوية السجل غير صالحة' }) }
      const beforeRaw = await readRewardDoc(path)
      if (!beforeRaw) return res.status(404).json({ error: 'السجل مش موجود' })
      const before = fromFsDoc(beforeRaw)
      const countOf = async (collectionId, filters = []) => {
        const structuredQuery = { from: [{ collectionId }], ...(filters.length ? { where: filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } } } : {}) }
        const r = await fetch(`${base}:runAggregationQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery, aggregations: [{ alias: 'n', count: {} }] } }) })
        if (!r.ok) throw new Error('count failed')
        const j = await r.json()
        return Number(j?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0)
      }
      const collectionCounts = async () => { try { return { posts: await countOf('communityPosts'), profiles: await countOf('communityProfiles') } } catch { return null } }
      let authoredPosts = 0
      if (kind === 'profile') {
        try { authoredPosts = await countOf('communityPosts', [{ fieldPath: 'uid', op: 'EQUAL', value: { stringValue: id } }]) } catch { return res.status(503).json({ error: 'تعذّر التأكد إن الملف له منشورات. مفيش حذف.', code: 'member_posts_unread' }) }
      }
      const countsBefore = await collectionCounts()
      const plan = purgePlan({ kind, before, authoredPosts, counts: countsBefore })
      // A dry run answers with the same plan and writes nothing. The dashboard shows it above the reason field, so the
      // first real delete of a row nobody can restore has been read on screen before it happens.
      if (req.body?.dryRun === true) return res.status(200).json({ ok: true, dryRun: true, kind, id, plan })
      if (plan.blockers.length) return res.status(409).json({ error: plan.blockers[0], blockers: plan.blockers })
      // A post deleted before the withdrawal existed can still be holding its author's counter, and the badge earned
      // from it. The purge recounts what the author still has and writes that correction in the same commit as the
      // delete, so the row and the counter cannot disagree even for a moment.
      let authorWrite = null
      let authorAudit = null
      if (kind === 'post' && before.uid) {
        try {
          const authorRaw = await readRewardDoc(`communityProfiles/${before.uid}`)
          if (authorRaw) {
            const remaining = await countAuthored(base, fsHeaders, { collectionId: 'communityPosts', uid: before.uid })
            const remainingLikes = await sumAuthoredLikes(base, fsHeaders, before.uid)
            const patch = purgeAuthorCounterPatch({ profile: fromFsDoc(authorRaw), remainingPosts: remaining, remainingLikes })
            if (Object.keys(patch.fields).length) authorWrite = partialUpdateWrite(authorRaw.name, patch.fields, { updateTime: authorRaw.updateTime })
            authorAudit = patch.audit
          }
        } catch { authorWrite = null }
      }
      const writes = [
        { delete: beforeRaw.name, currentDocument: { updateTime: beforeRaw.updateTime } },
        { currentDocument: { exists: false }, update: { name: docName(`auditLog/${crypto.randomUUID()}`), fields: { ...toFsDoc({ by: staff.email, action: 'purge_community_row', kind, id, reason: reasonText, before: plan.before, countsBefore, ...(authorAudit ? { authorCounters: authorAudit } : {}) }), ts: { timestampValue: nowIso } } } },
        ...(authorWrite ? [authorWrite] : [])
      ]
      const purgeRes = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!purgeRes.ok) return res.status(409).json({ error: 'السجل اتغيّر أو الحذف ما اكتملش. مفيش تغيير اتحفظ.' })
      const countsAfter = await collectionCounts()
      return res.status(200).json({ ok: true, kind, id, counts: { before: countsBefore, after: countsAfter } })
    }

    if (action === 'admin_update_moderation') {
      const { blockedWords = [], whitelistWords = [], reservedUsernames = DEFAULT_RESERVED_USERNAMES } = req.body || {}
      let changes
      try{changes=moderationSettingsDraft({blockedWords,whitelistWords,reservedUsernames})}catch(error){return res.status(400).json({error:error.message})}
      const previousRaw=await readRewardDoc('settings/moderation'),previous=previousRaw?fromFsDoc(previousRaw):{}
      if(req.body.expectedSettings&&JSON.stringify(moderationSettingsSnapshot(previous))!==JSON.stringify(moderationSettingsSnapshot(req.body.expectedSettings)))return res.status(409).json({error:'قوائم المراجعة اتغيّرت. حدّث وراجع المسودة من جديد.'})
      const writes=[partialUpdateWrite(docName('settings/moderation'),{...changes,updatedBy:staff.email,updatedAt:nowIso},previousRaw?{updateTime:previousRaw.updateTime}:{exists:false}),{currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:{...toFsDoc({by:staff.email,action:'update_community_moderation_lists',before:moderationSettingsSnapshot(previous),after:changes}),ts:{timestampValue:nowIso}}}}]
      const result=await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes})})
      if(!result.ok)return res.status(409).json({error:'القوائم اتغيّرت أو الحفظ ما اكتملش. مفيش تغيير جزئي.'})
      return res.status(200).json({ok:true,...changes})
    }

    if (action === 'admin_update_user') {
      const { targetUid, displayName, username, avatarId, frameId, emoteId, points, manualBadges, customTag, nameColor, pointsReason } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      const pRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
      if (!pRes.ok && pRes.status !== 404) return res.status(503).json({ error: 'تعذر تأكيد بيانات العضو. مفيش تغيير اتحفظ.', code: 'member_profile_unconfirmed' })
      const currentRaw = pRes.ok ? await pRes.json() : null
      const cur = currentRaw ? fromFsDoc(currentRaw) : { uid: targetUid, points: 0, badges: [] }
      // Points and badges are the fields a member cannot give themselves, so staff cannot either: a staffer with the
      // users permission could otherwise award their own account 10,000,000 points (independent review). The test is a
      // comparison with what is stored, not the presence of the field, because the panel posts the whole row and a
      // staffer editing only their own name must not be refused. Fail-closed on a missing staff uid, like admin_grant_pro.
      const requestedPoints = points === undefined ? undefined : parseAdminPoints(points)
      if (points !== undefined && requestedPoints === null) return res.status(400).json({ error: 'points_out_of_range', code: 'points_out_of_range' })
      const pointsChanged = points !== undefined && requestedPoints !== (Number(cur.points) || 0)
      const badgesChanged = manualBadges !== undefined
        && JSON.stringify((Array.isArray(manualBadges) ? manualBadges : []).map(String).sort())
          !== JSON.stringify((cur.manualBadges || []).map(String).sort())
      if ((pointsChanged || badgesChanged) && (!staff.uid || staff.uid === targetUid))
        return res.status(403).json({ error: 'مينفعش تعدّل النقاط أو الشارات بتاعة حسابك من لوحة الإدارة. اختار حساب تاني.', code: 'self_points' })
      if(req.body.expectedProfile!==undefined&&!profilePatchMatches(currentRaw?cur:{},req.body.expectedProfile))return res.status(409).json({error:'بيانات العضو اتغيرت من نسخة تانية. المسودة محفوظة، أعد قراءة الملف قبل الحفظ.'})
      if(req.body.expectedProfile!==undefined&&['displayName','username','avatarId','frameId','emoteId','points','manualBadges','customTag','nameColor'].some(key=>req.body[key]!==undefined&&!Object.hasOwn(req.body.expectedProfile,key)))return res.status(400).json({error:'كل حقل متغيّر محتاج قيمة مرجعية للمراجعة.'})

      const nextUsername = username === undefined ? (cur.username || '') : (username === '' && !cur.username ? '' : adminUsername(username))
      if (nextUsername === null) return res.status(400).json({ error: 'للإدارة: اليوزرنيم من1 إلى64 حرف إنجليزي أو رقم أو شرطة سفلية، من غير قص تلقائي أو مسح الاسم الحالي.' })
      const nextName = displayName !== undefined ? displayNameValue(displayName) : (cur.displayName || '')
      if(displayName!==undefined&&!nextName)return res.status(400).json({error:'اسم العرض مطلوب، اسم واحد من1إلى40حرف يكفي.'})
      if(username!==undefined&&!nextUsername)return res.status(400).json({error:'اسم المستخدم مطلوب، لا يمكن حفظه فارغًا.'})
      const nextAv = avatarId !== undefined ? String(avatarId).trim().slice(0, 40000) : (cur.avatarId || 'av_1')
      const nextFrame = frameId !== undefined ? String(frameId).trim().slice(0, 40) : (cur.frameId || 'default')
      const nextEmote = emoteId !== undefined ? String(emoteId).trim().slice(0, 40) : (cur.emoteId || 'none')
      const prevPts = Number(cur.points) || 0
      const nextPts = points !== undefined ? requestedPoints : prevPts
      const ptsDelta = nextPts - prevPts
      if (ptsDelta !== 0 && !validAdminPointsReason(pointsReason)) return res.status(400).json({ error: 'يجب ذكر سبب التعديل الإداري للنقاط' })
      // A manual grant is for a badge nothing can earn. Asking for one the award rule grants, for رفيق برو, or for an id
      // that does not exist is refused rather than dropped, so the person clicking it is told why instead of seeing a save
      // that quietly did nothing. Existing ids are left untouched when the field is not part of the edit.
      const manualIds = manualBadges === undefined ? null : (Array.isArray(manualBadges) ? manualBadges.map(b => String(b).slice(0, 40)).slice(0, 30) : [])
      if (manualIds) {
        const refused = manualIds.filter(b => !canGrantBadgeManually(b))
        if (refused.length) return res.status(400).json({ error: 'الشارات دي بتتكسب بقواعد أو بالاشتراك، مش بتتوهب يدوي: ' + refused.join('، ') })
      }
      const nextManual = manualIds || (cur.manualBadges || [])
      const cleanTag = customTag && typeof customTag === 'object'
        ? { label: String(customTag.label || '').slice(0, 30), bg: /^#[0-9a-fA-F]{6}$/.test(customTag.bg) ? customTag.bg : '#123F46', text: /^#[0-9a-fA-F]{6}$/.test(customTag.text) ? customTag.text : '#FFFFFF' }
        : null
      const nextTag = customTag !== undefined ? cleanTag : (cur.customTag || null)
      const nextColor = nameColor !== undefined ? (/^#[0-9a-fA-F]{6}$/.test(String(nameColor).trim()) ? String(nameColor).trim() : '') : (cur.nameColor || '')
      const nextBadges = computeEarnedBadges({ ...cur, points: nextPts, manualBadges: nextManual })

      const claim = await usernameClaimWrites({ base, headers: fsHeaders, projectId: sa.project_id, uid: targetUid, previous: cur.username || '', next: nextUsername, actor: staff.email, nowIso })
      if (!claim.ok) return res.status(claim.status).json({ error: claim.error })
      const writes = claim.writes
      if (nextUsername !== (cur.username || '')) writes.push({ currentDocument: { exists: false }, update: { name: docName(`auditLog/${crypto.randomUUID()}`), fields: { ...toFsDoc({ by: staff.email, action: 'admin_username_assign', targetUid, previousUsername: cur.username || '', nextUsername }), ts: { timestampValue: nowIso } } } })
      const changes = {
        uid: targetUid,
        displayName: nextName,
        username: nextUsername,
        avatarId: nextAv,
        frameId: nextFrame,
        emoteId: nextEmote,
        points: nextPts,
        manualBadges: nextManual,
        badges: nextBadges,
        customTag: nextTag,
        nameColor: nextColor,
        updatedAt: nowIso
      }
      writes.push(partialUpdateWrite(docName(`communityProfiles/${targetUid}`), changes, currentRaw ? { updateTime: currentRaw.updateTime } : { exists: false }))
      const pointsEntry = adminPointsLedgerWrite({ root, id: crypto.randomUUID(), uid: targetUid, delta: ptsDelta, reason: pointsReason, actor: staff.email || 'admin', at: nowIso })
      if (pointsEntry) writes.push(pointsEntry)
      writes.push({currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:{...toFsDoc({by:staff.email,action:'admin_profile_patch',targetUid,fields:Object.keys(req.body.expectedProfile||changes),before:Object.fromEntries(Object.keys(req.body.expectedProfile||changes).map(key=>[key,cur[key]??null])),after:Object.fromEntries(Object.keys(req.body.expectedProfile||changes).map(key=>[key,changes[key]??null]))}),ts:{timestampValue:nowIso}}}})
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر حفظ بيانات العضو' })
      await cascadeAuthorUpdates(base, sa, fsHeaders, targetUid, {
        authorName: nextName,
        authorUsername: nextUsername,
        authorAvatar: nextAv,
        authorNameColor: nextColor,
        authorCustomTag: nextTag
      })
      return res.status(200).json({ ok: true, profile: { ...cur, ...changes } })
    }

    if (action === 'admin_correct_counters') {
      const { targetUid, counters, reason, expectedCounters } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      const cRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
      if (!cRes.ok) return res.status(404).json({ error: 'ملف العضو غير موجود في القراءة الحالية.' })
      const currentRaw = await cRes.json(), cur = fromFsDoc(currentRaw)
      const dryRun = req.body?.dryRun === true
      let patch = null, patchError = ''
      try { patch = profileCounterPatch({ current: cur, next: counters, reason, actor: staff.email }) }
      catch (error) { if (!dryRun) return res.status(400).json({ error: error.message }); patchError = error.message }
      if (patch && expectedCounters && Object.keys(patch.audit.before).some(key => key !== 'badges' && Number(expectedCounters[key]) !== patch.audit.before[key])) return res.status(409).json({ error: 'العدّادات اتغيّرت بعد المراجعة. اقرأ الملف تاني.', code: 'counters_moved' })
      // The preview answers with the same numbers the commit would write, plus the rows behind them, so the person
      // correcting a badge sees the badges change before anything is saved.
      if (dryRun) return res.status(200).json({
        ok: true,
        dryRun: true,
        current: { postsCount: Number(cur.postsCount) || 0, commentsCount: Number(cur.commentsCount) || 0, likesReceived: Number(cur.likesReceived) || 0, badges: Array.isArray(cur.badges) ? cur.badges : [] },
        recount: await counterRecount(base, fsHeaders, targetUid),
        patch,
        patchError
      })
      const writes = [
        partialUpdateWrite(docName(`communityProfiles/${targetUid}`), { ...patch.fields, updatedAt: nowIso }, { updateTime: currentRaw.updateTime }),
        { currentDocument: { exists: false }, update: { name: docName(`auditLog/${crypto.randomUUID()}`), fields: { ...toFsDoc({ ...patch.audit, targetUid }), ts: { timestampValue: nowIso } } } }
      ]
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'الملف اتغيّر أو الحفظ ما اكتملش. مفيش تغيير جزئي.', code: 'commit_refused' })
      return res.status(200).json({ ok: true, ...patch.fields })
    }

    // A referral row with no ledger row behind it is the claim rule that never finished. The preview answers with
    // the same amount and balance the commit would write, and the commit only takes the number the preview showed.
    if (action === 'admin_referral_backfill') {
      const result = await referralBackfill({
        base,
        headers: fsHeaders,
        projectId: sa.project_id,
        actor: staff,
        uid: req.body?.uid,
        mode: req.body?.mode === 'commit' ? 'commit' : 'preview',
        expectedPoints: req.body?.expectedPoints,
        rate: ptsRules.referralInviter,
        nowIso
      })
      return res.status(result.status).json(result.body)
    }

    if (action === 'admin_grant_pro') {
      // Handing out Pro is the owner's decision, exactly as it is for a code (api/promo.js admin_create), an
      // extension (admin_extend) and a payment review (_paymentReview). The settings permission reaches this
      // branch, so the role check and the caller's own identity are both checked here: a staffer cannot grant
      // at all, and nobody can grant to the account they are signed in with. Without the uid comparison a
      // staffer passed their own uid and gave themselves a year, and the audit row carried their own name.
      if (staff.role !== 'owner') return res.status(403).json({ error: 'منح Pro محتاج المالك.' })
      const { targetUid, days = 30 } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      if (!staff.uid || staff.uid === targetUid) return res.status(403).json({ error: 'مينفعش تمنح Pro لنفسك. اختار حساب تاني.' })
      const d = Math.max(1, Math.min(365, Math.floor(Number(days) || 30)))
      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
      if(!subRes.ok&&subRes.status!==404)return res.status(503).json({error:'تعذر تأكيد الاشتراك الحالي', code:'subscription_unconfirmed'})
      const subRaw=subRes.ok?await subRes.json():null,cur=subRaw?fromFsDoc(subRaw):{}
      if(Object.hasOwn(req.body,'expectedSubscription')&&JSON.stringify(Object.keys({...cur,...(req.body.expectedSubscription||{})}).sort().map(key=>[key,cur[key]??null]))!==JSON.stringify(Object.keys({...cur,...(req.body.expectedSubscription||{})}).sort().map(key=>[key,req.body.expectedSubscription?.[key]??null])))return res.status(409).json({error:'الاشتراك اتغيّر بعد المراجعة'})
      const profileRaw=await readRewardDoc('communityProfiles/'+targetUid)
      if(!profileRaw)return res.status(404).json({error:'ملف العضو غير موجود'})
      const curExp = Date.parse(cur.expiresAt || '')
      const baseTime = Number.isFinite(curExp) && curExp > now ? curExp : now
      const expIso = new Date(baseTime + d * 86400000).toISOString()
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            partialUpdateWrite(docName(`subscriptions/${targetUid}`), {
              uid: targetUid,
              tier: 'pro',
              status: 'active',
              packageName: 'Admin Grant',
              startsAt: cur.startsAt || nowIso,
              expiresAt: expIso,
              grantedBy: staff.email,
              updatedAt: nowIso
            },subRaw?{updateTime:subRaw.updateTime}:{exists:false}),
            // Only touch isPro on the profile (other profile fields are preserved).
            partialUpdateWrite(docName(`communityProfiles/${targetUid}`), { isPro: true, proAppearanceUntil:expIso, updatedAt: nowIso },{updateTime:profileRaw.updateTime}),
            {currentDocument:{exists:false},update:{name:docName(`proAuditLogs/${crypto.randomUUID()}`),fields:toFsDoc({action:'admin_grant_pro',uid:targetUid,by:staff.email,actorUid:staff.uid||'',days:d,at:nowIso,previousExpiresAt:cur.expiresAt||'',expiresAt:expIso})}}
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر منح الاشتراك' })
      return res.status(200).json({ ok: true, expiresAt: expIso })
    }

    if (action === 'admin_dm_user') {
      const { targetUid, targetEmail = '', targetName = '', body } = req.body || {}
      const cleanBody = String(body || '').trim()
      if(cleanBody.length>1000)return res.status(400).json({error:'الرسالة حدها1000 حرف، من غير قص تلقائي'})
      if (!isSafeId(targetUid) || !cleanBody) return res.status(400).json({ error: 'targetUid والرسالة مطلوبان' })
      const ticketId = `dm_${now}_${targetUid.slice(0, 6)}`
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [{
            currentDocument: { exists: false },
            update: {
              name: docName(`tickets/${ticketId}`),
              fields: toFsDoc({
                uid: targetUid,
                email: String(targetEmail).slice(0, 120),
                name: String(targetName).slice(0, 80),
                serviceId: 'admin_dm',
                serviceName: 'رسالة من إدارة رفيق',
                kind: 'رسالة من الإدارة',
                text: cleanBody,
                reply: cleanBody,
                status: 'answered',
                lastBy: 'staff',
                lastReply: cleanBody,
                unreadUser: true,
                ts: nowIso,
                updatedAt: nowIso,
                sentBy: staff.email
              })
            }
          },{currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:toFsDoc({action:'community_member_direct_message',targetUid,ticketId,by:staff.email,at:nowIso})}}]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر إرسال الرسالة' })
      return res.status(200).json({ ok: true, ticketId })
    }

    if (action === 'admin_moderate') {
      const { targetType, postId, commentId, status = 'active', reportId } = req.body || {}
      if(!ALLOWED_MOD_STATUSES.has(status))return res.status(400).json({error:'حالة المراجعة غير صالحة'})
      const nextStatus = status
      const targetPath = targetPathOf(targetType, postId, commentId)
      // Filter candidates must use the atomic review decision, not the older status-only action.
      const reviewCheck=await fetch(`${base}/communityModerationLogs/review_${encodeURIComponent(targetType==='comment'?commentId:postId)}`,{headers:fsHeaders})
      if(reviewCheck.ok){const review=fromFsDoc(await reviewCheck.json());if(review.source==='automatic_filter'&&review.status==='pending')return res.status(409).json({error:'النص معلق في قائمة المراجعة. افتح المراجعة واحفظ قرار النشر من هناك.'})}
      else if(reviewCheck.status!==404)return res.status(503).json({error:'تعذر تأكيد حالة المراجعة. مفيش تغيير اتحفظ.', code:'review_state_unconfirmed'})
      // Only the status changes; title/body/author stay intact.
      const moderationRaw=await readRewardDoc(targetPath)
      if(!moderationRaw)return res.status(404).json({error:'العنصر غير موجود'})
      const currentContent=fromFsDoc(moderationRaw)
      // A member's own deletion stays theirs: moderation may not set a `deleted_by_user` item back to active
      // (independent review). Only that one status is refused - closing a report as dismissed also sends active, and
      // that must still work, so a dismissed report resolves without touching the content.
      const authorDeleted = currentContent.deletedByUser === true || currentContent.status === 'deleted_by_user'
      const restoreRefused = authorDeleted && nextStatus === 'active'
      if(req.body.expectedContent&&['status','title','body','uid'].some(key=>JSON.stringify(currentContent[key]??null)!==JSON.stringify(req.body.expectedContent[key]??null)))return res.status(409).json({error:'بيانات المحتوى اتغيّرت بعد المراجعة. حدّث وراجع تاني.'})
      let reportRaw=null
      if(reportId){
        if(!isSafeId(reportId))return res.status(400).json({error:'هوية البلاغ غير صالحة'})
        reportRaw=await readRewardDoc('communityReports/'+reportId)
        if(!reportRaw)return res.status(404).json({error:'البلاغ غير موجود'})
        const report=fromFsDoc(reportRaw)
        if(req.body.expectedReport&&['status','targetType','postId','commentId','reason','preview'].some(key=>JSON.stringify(report[key]??null)!==JSON.stringify(req.body.expectedReport[key]??null)))return res.status(409).json({error:'بيانات البلاغ اتغيّرت بعد المراجعة. حدّث وراجع تاني.'})
        if(report.status!=='open'||report.targetType!==targetType||report.postId!==postId||(targetType==='comment'&&report.commentId!==commentId))return res.status(409).json({error:'البلاغ اتغيّر أو مش لنفس المحتوى. حدّث وراجع تاني.'})
      }
      const moderationPost=targetType==='post'?moderationRaw:await readRewardDoc('communityPosts/'+postId)
      // Deliberate exception to the withdrawal rule: a moderation delete takes no counter and no badge back from the
      // author. Moderation is an action the member did not choose and it is reversible, so stripping an award for it
      // would create a state we cannot cleanly restore. If moderation ever becomes permanent, this is where that changes.
      const rewardWrites=nextStatus==='deleted'&&moderationPost?await bestAnswerDeletionWrites({root,read:readRewardDoc,postId,targetType,commentId,postRaw:moderationPost,actor:user.uid,at:nowIso}):[]
      const changes={status:nextStatus,updatedAt:nowIso,moderatedBy:staff.email,...(rewardWrites.length?(targetType==='post'?{acceptedCommentId:''}:{isAccepted:false}):{})}
      // A dismissed report on an author-deleted item resolves the report and writes no status at all, so the author's
      // deletion is neither restored nor rewritten as a moderation delete.
      if (restoreRefused && !reportRaw)
        return res.status(409).json({ error: 'العضو مسح المحتوى ده بنفسه. الإدارة مش بترجّعه.', code: 'author_deleted' })
      const writes=restoreRefused?[]:[partialUpdateWrite(moderationRaw.name,changes,{updateTime:moderationRaw.updateTime}),...rewardWrites]
      if(reportRaw)writes.push(partialUpdateWrite(reportRaw.name,{status:'resolved',resolvedBy:staff.email,resolvedAt:nowIso},{updateTime:reportRaw.updateTime}))
      writes.push({currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:{...toFsDoc({by:staff.email,action:'moderate_community_content',targetPath,reportId:reportId||'',previousStatus:fromFsDoc(moderationRaw).status||'',nextStatus}),ts:{timestampValue:nowIso}}}})
      const r=await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes})})
      if (!r.ok) return res.status(409).json({ error: 'المحتوى أو البلاغ اتغيّر أو الحفظ ما اكتملش. مفيش تغيير جزئي. حدّث وراجع تاني.' })
      if (nextStatus === 'deleted') await removeInboxForTarget(base, fsHeaders, targetType === 'post' ? 'postId' : 'commentId', targetType === 'post' ? postId : commentId)
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_cleanup_orphan_notifications') {
      // Owner only. Deletes inbox notifications whose post/comment is deleted or gone. Nothing else.
      const ownerEmail = user && user.emailVerified ? String(user.email || '').toLowerCase() : ''
      if (!(await isOwnerEmail(ownerEmail, e => readOwnerGrant(e, { base, headers: fsHeaders })))) return res.status(403).json({ error: 'للمالك فقط' })
      const qRes = await fetch(`${base}:runQuery`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'messages' }], where: { fieldFilter: { field: { fieldPath: 'postId' }, op: 'GREATER_THAN', value: { stringValue: '' } } }, limit: 300 } }) })
      if (!qRes.ok) return res.status(502).json({ error: 'تعذر قراءة الإشعارات', code: 'notifications_unread' })
      const rows = (await qRes.json()).map(row => row?.document).filter(Boolean)
      const state = new Map()
      const gone = async path => {
        if (state.has(path)) return state.get(path)
        const r = await fetch(`${base}/${path}`, { headers: fsHeaders })
        let v = false
        if (r.status === 404) v = true
        else if (r.ok) v = ['deleted', 'deleted_by_user'].includes(fromFsDoc(await r.json()).status)
        else v = null
        state.set(path, v)
        return v
      }
      const orphans = []
      for (const d of rows) {
        const m = fromFsDoc(d)
        if (!String(m.from || '').startsWith('community') || !isSafeId(m.postId)) continue
        let dead = await gone(`communityPosts/${m.postId}`)
        if (dead === false && m.commentId && isSafeId(m.commentId)) dead = await gone(`communityPosts/${m.postId}/comments/${m.commentId}`)
        if (dead === true) orphans.push(d.name)
      }
      let removed = 0
      if (req.body?.dryRun !== true) {
        for (let i = 0; i < orphans.length; i += 100) {
          const batch = orphans.slice(i, i + 100)
          const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: batch.map(name => ({ delete: name })) }) })
          if (r.ok) removed += batch.length
        }
      }
      return res.status(200).json({ ok: true, scanned: rows.length, orphans: orphans.length, removed, more: rows.length >= 300 })
    }

    if (action === 'admin_ban') {
      const { targetUid, mode = 'ban', reason = '' } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      if (!['ban', 'unban', 'mute_24h', 'mute_7d'].includes(mode)) return res.status(400).json({ error: 'نوع الإجراء غير صالح' })
      const moderationProfileRaw=await readRewardDoc('communityProfiles/'+targetUid)
      if(!moderationProfileRaw)return res.status(404).json({error:'ملف العضو غير موجود'})
      const moderationProfile=fromFsDoc(moderationProfileRaw)
      if(req.body.expectedModeration&&['banned','mutedUntil'].some(key=>JSON.stringify(moderationProfile[key]??null)!==JSON.stringify(req.body.expectedModeration[key]??null)))return res.status(409).json({error:'حالة العضو اتغيّرت بعد المراجعة. حدّث وراجع تاني.'})
      const privateModerationRaw=await readRewardDoc('communityModeration/'+targetUid)
      const mutedUntil = mode === 'mute_24h' ? new Date(now + 86400000).toISOString()
        : mode === 'mute_7d' ? new Date(now + 7 * 86400000).toISOString()
          : ''
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            // Public profile keeps only the flags the app needs; the reason and moderator stay staff-only.
            partialUpdateWrite(docName(`communityProfiles/${targetUid}`), { banned: mode === 'ban', mutedUntil, updatedAt: nowIso },{updateTime:moderationProfileRaw.updateTime}),
            {
              update: {
                name: docName(`communityModeration/${targetUid}`),
                fields: toFsDoc({ uid: targetUid, mode, banReason: mode === 'unban' ? '' : String(reason || '').slice(0, 200), moderatedBy: staff.email, updatedAt: nowIso })
              },currentDocument:privateModerationRaw?{updateTime:privateModerationRaw.updateTime}:{exists:false}
            },
            {currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:{...toFsDoc({by:staff.email,action:'moderate_community_member',targetUid,mode,reason:mode==='unban'?'':String(reason||'').slice(0,200),previousBanned:moderationProfile.banned??null,previousMutedUntil:moderationProfile.mutedUntil??null,nextBanned:mode==='ban',nextMutedUntil:mutedUntil}),ts:{timestampValue:nowIso}}}}
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تنفيذ الإجراء' })
      return res.status(200).json({ ok: true,mutedUntil,banned:mode==='ban' })
    }

    if (action === 'admin_verify') {
      const staff = await requireStaff(req, 'users')
      if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
      const { targetUid, verified = true } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      const nowIso = new Date().toISOString(),profileRaw=await readRewardDoc('communityProfiles/'+targetUid)
      if(!profileRaw)return res.status(404).json({error:'ملف العضو غير موجود'})
      const profile=fromFsDoc(profileRaw),expected=req.body.expectedVerified
      if(expected&&(Object.hasOwn(profile,'isVerified')!==expected.exists||JSON.stringify(profile.isVerified??null)!==JSON.stringify(expected.value??null)))return res.status(409).json({error:'علامة التوثيق اتغيّرت بعد المراجعة'})
      const writes=[partialUpdateWrite(docName('communityProfiles/'+targetUid),{isVerified:!!verified,updatedAt:nowIso},{updateTime:profileRaw.updateTime}),{currentDocument:{exists:false},update:{name:docName(`auditLog/${crypto.randomUUID()}`),fields:toFsDoc({action:'verify_community_member',targetUid,by:staff.email,at:nowIso,previous:profile.isVerified??null,verified:!!verified})}}]
      const updated=await fetch(`${base}:commit`,{method:'POST',headers:fsHeaders,body:JSON.stringify({writes})})
      if(!updated.ok)return res.status(409).json({error:'التوثيق اتغيّر أو الحفظ ما اكتملش. مفيش تغيير جزئي.'})
      await cascadeAuthorUpdates(base, sa, fsHeaders, targetUid, { authorVerified: !!verified })
      return res.status(200).json({ ok: true, targetUid, isVerified: !!verified })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    return serverError(res, e)
  }
}
