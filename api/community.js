import { isStudioAssetId, profileAssets, visibleProfileAsset } from '../src/utils/profileAssets.js'
import { liveSection } from '../src/utils/liveControl.js'
import { validAvatarImage } from '../src/utils/cosmetics.js'
import { handleRewards, qualifiedAwardWrites, qualifiedRules, rewardTargetExpiry, awardKey, cairoPeriod } from '../server/_rewards.js'
import { computeSubscriptionStatus } from '../src/utils/proLogic.js'
import crypto from 'node:crypto'
import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { docPath, fcmMessage, fromFsDoc, getGoogleAccessToken, getServiceAccount, isDeadTokenResponse, isSafeId, partialUpdateWrite, patchFields, serverError, toFsDoc, toFsValue, verifyUserToken } from '../server/_firebaseAdmin.js'
import { checkProfanity, DEFAULT_BLOCKED_WORDS } from '../src/utils/profanityFilter.js'
import { AVATARS, AVATAR_FRAMES, computeEarnedBadges, normalizeUsername } from '../src/utils/communityProfile.js'

const OWNERS = new Set(['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com'])
export const ALLOWED_ROOMS = new Set(['services', 'transit', 'family'])
export const ALLOWED_TAGS = new Set(['question', 'experience', 'warning', 'fee_update'])
export const ALLOWED_GENDERS = new Set(['male', 'female', 'unspecified'])
export const ALLOWED_REPORT_REASONS = new Set(['spam', 'abuse', 'misleading', 'personal_info'])
export const ALLOWED_MOD_STATUSES = new Set(['active', 'hold', 'hidden', 'deleted'])
export const DEFAULT_RESERVED_USERNAMES = ['rafeeq', 'admin', 'support', 'owner', 'staff', 'mod', 'moderator', 'official']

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

export async function writePointsLedger(base, fsHeaders, { uid, delta, category = 'interaction', reason = '', refId = '', actor = 'system' }) {
  if (!uid || !delta) return
  const nowIso = new Date().toISOString()
  await fetch(`${base}/pointsLedger`, {
    method: 'POST',
    headers: fsHeaders,
    body: JSON.stringify({
      fields: toFsDoc({
        uid,
        delta: Number(delta),
        category,
        reason: String(reason || '').slice(0, 200),
        refId: String(refId || '').slice(0, 120),
        actor: String(actor || 'system').slice(0, 120),
        createdAt: nowIso
      })
    })
  }).catch(() => {})
}


export { computeEarnedBadges }

export const POST_RATE_MS = 60000
export const REPORT_TRUST_MIN_AGE_MS = 3 * 86400000

// Validated Firestore path of a post or comment. Throws 400 on a bad type or unsafe id.
export function targetPathOf(targetType, postId, commentId) {
  if (targetType === 'post') return docPath('communityPosts', postId)
  if (targetType === 'comment') return docPath('communityPosts', postId, 'comments', commentId)
  throw Object.assign(new Error('Invalid target'), { status: 400 })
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
async function isStaffOrOwner(base, fsHeaders, user) {
  const email = user && user.emailVerified ? user.email : ''
  if (!email) return false
  if (OWNERS.has(email.toLowerCase())) return true
  const r = await fetch(`${base}/admins/${encodeURIComponent(email.toLowerCase())}`, { headers: fsHeaders })
  return r.ok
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
        blockedWords: Array.isArray(d.blockedWords) && d.blockedWords.length ? d.blockedWords : DEFAULT_BLOCKED_WORDS,
        whitelistWords: Array.isArray(d.whitelistWords) ? d.whitelistWords : [],
        reservedUsernames: Array.isArray(d.reservedUsernames) && d.reservedUsernames.length ? d.reservedUsernames : DEFAULT_RESERVED_USERNAMES,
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

async function cascadeAuthorUpdates(base, sa, fsHeaders, uid, fields) {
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
      await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: writes.slice(i, i + 200) }) }).catch(() => {})
    }
  } catch {}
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

async function notifyMentions(sa, base, fsHeaders, text, fromName, fromUid, postId) {
  const handles = [...new Set((String(text || '').match(/@([a-z0-9_]{3,20})/gi) || []).map(x => x.slice(1).toLowerCase()))].slice(0, 5)
  const notified = new Set()
  for (const h of handles) {
    try {
      const uRes = await fetch(`${base}/usernames/${encodeURIComponent(h)}`, { headers: fsHeaders })
      if (!uRes.ok) continue
      const uDoc = fromFsDoc(await uRes.json())
      if (!uDoc?.uid || uDoc.uid === fromUid || notified.has(uDoc.uid)) continue
      notified.add(uDoc.uid)
      await notifyUserInboxAndPush(sa, base, fsHeaders, uDoc.uid, `منشن جديد في المجتمع من ${fromName || 'عضو'}`, String(text || '').slice(0, 160), postId, 'community_mention')
    } catch {}
  }
  return notified
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول بجوجل أولاً' })
  if (!user.email || user.isAnonymous || !user.emailVerified) return res.status(403).json({ error: 'المشاركة متاحة للحسابات المسجلة بجوجل فقط' })

  const { action } = req.body || {}
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  const now = Date.now()
  const nowIso = new Date(now).toISOString()

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    const root=`projects/${sa.project_id}/databases/(default)/documents`
    if (['create_post','edit_own_post','create_comment','vote','best_answer'].includes(action)) {
      const published=await fetch(`${base}/settings/liveControl`,{headers:fsHeaders})
      if(!published.ok&&published.status!==404)return res.status(503).json({error:'تعذر تأكيد حالة المجتمع.'})
      if(published.ok&&liveSection(fromFsDoc(await published.json()),'community').state!=='active'){
        return res.status(403).json({error:'المشاركة في المجتمع متوقفة حاليًا.'})
      }
    }
    if(typeof action==='string'&&action.startsWith('points_'))return await handleRewards({req,res,action,user,base,root,headers:fsHeaders,now,secret:sa.private_key})
    const ptsRules = await loadPointsRules(base, fsHeaders)
    const subscription = await readUserSubscription(base, fsHeaders, user.uid, now)
    const isPro=subscription.isPro
    const proAppearanceUntil=isPro?(subscription.expiresAt||''):''

    const profRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
    const profRaw = profRes.ok ? await profRes.json() : null
    const curProf = profRaw ? fromFsDoc(profRaw) : {
      uid: user.uid,
      // Never derive the public name from the email address (it would leak the address publicly)
      displayName: `عضو رفيق ${user.uid.slice(-4)}`,
      username: '',
      avatarId: 'av_1',
      gender: 'unspecified',
      nameColor: '',
      customTag: null,
      manualBadges: [],
      isPro,
      points: 0,
      badges: isPro ? ['pro_supporter'] : [],
      postsCount: 0,
      commentsCount: 0,
      bestAnswersCount: 0,
      likesReceived: 0,
      banned: false,
      mutedUntil: '',
      createdAt: nowIso
    }

    // Own-profile write: an existing profile only gets the changed fields (guarded against concurrent
    // vote/point updates); a brand-new profile is written in full.
    const ownProfileWrite = changes => {
      const name = `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`
      return profRaw
        ? partialUpdateWrite(name, changes)
        : { currentDocument: { exists: false }, update: { name, fields: toFsDoc({ ...curProf, ...changes }) } }
    }

    if (action === 'update_profile') {
      const displayName = String(req.body?.displayName || '').trim().slice(0, 40)
      const rawUsername = req.body?.username !== undefined ? normalizeUsername(req.body.username) : (curProf.username || '')
      let minLen = 5
      try {
        const cfgR = await fetch(`${base}/settings/app`, { headers: fsHeaders })
        if (cfgR.ok) {
          const cfgD = fromFsDoc(await cfgR.json())
          if (Number(cfgD.minUsernameLen) >= 3 && Number(cfgD.minUsernameLen) <= 10) minLen = Number(cfgD.minUsernameLen)
        }
      } catch {}
      const effectiveMin = (curProf.username && curProf.username.length >= 3 && rawUsername === curProf.username) ? 3 : minLen
      if (!rawUsername || rawUsername.length < effectiveMin) return res.status(400).json({ error: `اسم المستخدم (@username) إجباري ولازم يكون ${effectiveMin} حروف إنجليزي أو أرقام على الأقل بدون مسافات.` })
      const avatarId = String(req.body?.avatarId || curProf.avatarId || 'av_1').trim()
      const frameId = String(req.body?.frameId || curProf.frameId || 'default').trim()
      const emoteId = String(req.body?.emoteId || curProf.emoteId || 'none').trim()
      const gender = ALLOWED_GENDERS.has(req.body?.gender) ? req.body.gender : 'unspecified'
      const reqColor = String(req.body?.nameColor || '').trim().slice(0, 20)
      const nameColor = (isPro && /^#[0-9a-fA-F]{6}$/.test(reqColor)) ? reqColor : (reqColor === '' ? '' : curProf.nameColor || '')

      if (displayName.length < 2) return res.status(400).json({ error: 'اكتب اسماً لا يقل عن حرفين' })
      if (rawUsername && rawUsername.length < 3) return res.status(400).json({ error: 'اليوزرنيم يجب أن يكون 3 أحرف إنجليزية/أرقام على الأقل بدون مسافات' })
      const requestedAvatar=AVATARS.find(item=>item.id===avatarId)
      const requestedFrame=AVATAR_FRAMES.find(item=>item.id===frameId)
      const backgroundId=typeof req.body?.backgroundId==='string'?req.body.backgroundId:(curProf.backgroundId||'')
      const selections=[['avatar',avatarId,curProf.avatarId],['frame',frameId,curProf.frameId],['background',backgroundId,curProf.backgroundId||'']]
      const studioChanges=selections.filter(([,id,previous])=>isStudioAssetId(id)&&id!==previous)
      if(backgroundId&&!isStudioAssetId(backgroundId))return res.status(400).json({error:'الخلفية غير صالحة.'})
      if(studioChanges.length){
        const response=await fetch(`${base}/settings/profileAssets`,{headers:fsHeaders})
        const assets=response.ok?profileAssets(fromFsDoc(await response.json()))?.assets:[]
        if(studioChanges.some(([kind,id])=>!visibleProfileAsset(assets,id,kind,isPro))){
          return res.status(403).json({error:'الأصل مش منشور أو محتاج اشتراك ساري.'})
        }
      }
      const avatarRewardUntil=requestedAvatar?.proOnly?await rewardTargetExpiry(base,fsHeaders,user.uid,'avatar',avatarId,now):''
      const frameRewardUntil=requestedFrame?.proOnly?await rewardTargetExpiry(base,fsHeaders,user.uid,'frame',frameId,now):''
      if(avatarId!==curProf.avatarId&&!isStudioAssetId(avatarId)){
        if(!requestedAvatar){
          const config=validAvatarImage(avatarId)?await fetch(`${base}/settings/app`,{headers:fsHeaders}):null
          const approved=config?.ok&&fromFsDoc(await config.json()).customAvatars?.some?.(item=>item.public===true&&item.url===avatarId)
          if(!approved)return res.status(400).json({error:'الصورة الرمزية مش منشورة.'})
        }else if((requestedAvatar.vipOnly||requestedAvatar.proOnly&&!isPro)&&!avatarRewardUntil){
          return res.status(403).json({error:'الصورة الرمزية محتاجة صلاحية أو مكافأة سارية.'})
        }
      }
      if(frameId!==curProf.frameId&&!isStudioAssetId(frameId)&&(!requestedFrame||((requestedFrame.vipOnly||requestedFrame.proOnly&&!isPro)&&!frameRewardUntil))){
        return res.status(403).json({error:'الإطار محتاج صلاحية أو مكافأة سارية.'})
      }

      const modCfg = await getModerationConfig(base, fsHeaders)
      const nameCheck = checkProfanity(`${displayName} ${rawUsername}`, modCfg)
      if (!nameCheck.ok) return res.status(400).json({ error: 'الاسم أو اليوزرنيم يحتوي على كلمات غير مسموحة' })

      const writes = []
      if (rawUsername && rawUsername !== curProf.username) {
        if (modCfg.reservedUsernames.includes(rawUsername)) {
          return res.status(403).json({ error: `اسم المستخدم @${rawUsername} محجوز للإدارة` })
        }
        const uRes = await fetch(`${base}/usernames/${encodeURIComponent(rawUsername)}`, { headers: fsHeaders })
        if (uRes.ok) {
          const uDoc = fromFsDoc(await uRes.json())
          if (uDoc.uid && uDoc.uid !== user.uid) {
            return res.status(409).json({ error: `اسم المستخدم @${rawUsername} مستخدم بالفعل، اختر اسماً آخر` })
          }
        }
        if (curProf.username) {
          writes.push({ delete: `projects/${sa.project_id}/databases/(default)/documents/usernames/${curProf.username}` })
        }
        const uWrite = {
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/usernames/${rawUsername}`,
            fields: { uid: toFsValue(user.uid), updatedAt: toFsValue(nowIso) }
          }
        }
        if (!uRes.ok) uWrite.currentDocument = { exists: false }
        writes.push(uWrite)
      }

      const badges = computeEarnedBadges({ ...curProf, isPro })
      const safeFrame = frameId
      const safeEmote = (emoteId.startsWith('vip_') && curProf.emoteId !== emoteId) ? (curProf.emoteId || 'none') : (!isPro && (emoteId === 'crown' || emoteId === 'flame') ? 'none' : emoteId)
      const myRefCode = curProf.referralCode || referralCodeForUid(user.uid)
          const changes = { uid: user.uid, displayName, username: rawUsername, avatarId, frameId: safeFrame, backgroundId, avatarRewardUntil, frameRewardUntil, proAppearanceUntil, emoteId: safeEmote, gender, nameColor, referralCode: myRefCode, isPro, badges, updatedAt: nowIso }
      const updated = { ...curProf, ...changes }
      const profName = `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`
      const profWrite = profRaw ? partialUpdateWrite(profName, changes) : { currentDocument: { exists: false }, update: { name: profName, fields: toFsDoc({ ...curProf, ...changes }) } }
      const wr = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: [profWrite] }) })
      if (!wr.ok) {
        const errTxt = await wr.text().catch(() => '')
        return res.status(500).json({ error: `تعذر حفظ البروفايل (${wr.status}): ${errTxt.slice(0, 120)}` })
      }
      writes.push({ update: { name: `projects/${sa.project_id}/databases/(default)/documents/referralCodes/${myRefCode}`, fields: toFsDoc({ uid: user.uid, code: myRefCode, createdAt: curProf.createdAt || nowIso }) } })
      if (writes.length) {
        await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) }).catch(() => {})
      }

      await cascadeAuthorUpdates(base, sa, fsHeaders, user.uid, {
        authorName: displayName,
        authorUsername: rawUsername,
        authorAvatar: avatarId,
        authorNameColor: nameColor,
        authorIsPro: isPro
      })
      return res.status(200).json({ ok: true, profile: updated })
    }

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
      const wr = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            ownProfileWrite({ referredBy: rcDoc.uid, referredCode: cleanCode, points: nextMyPts, updatedAt: nowIso }),
            partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${rcDoc.uid}`, { points: nextRefPts, referralsCount: (Number(refProf.referralsCount) || 0) + 1, updatedAt: nowIso }, { updateTime: refRaw.updateTime }),
            // Referral ledger: one row per invited account (exists:false makes a second claim fail atomically)
            { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/referrals/${user.uid}`, fields: toFsDoc({ inviteeUid: user.uid, inviterUid: rcDoc.uid, code: cleanCode, status: 'registered', inviterBonus: refBonus, inviteeBonus: welcomeBonus, ts: nowIso }) } }
          ]
        })
      })
      if (!wr.ok) return res.status(409).json({ error: 'تعذر تفعيل كود الدعوة' })
      await writePointsLedger(base, fsHeaders, { uid: rcDoc.uid, delta: refBonus, category: 'referral', reason: 'مكافأة دعوة صديق جديد', refId: user.uid, actor: user.uid })
      await writePointsLedger(base, fsHeaders, { uid: user.uid, delta: welcomeBonus, category: 'referral', reason: 'مكافأة الانضمام عبر كود دعوة', refId: rcDoc.uid, actor: rcDoc.uid })
      return res.status(200).json({ ok: true, points: nextMyPts, welcomeBonus })
    }

    if (action === 'bookmark') {
      const { postId } = req.body || {}
      if (!isSafeId(postId)) return res.status(400).json({ error: 'postId مطلوب' })
      const bmId = `${user.uid}_${postId}`
      const bmRef = `${base}/communityBookmarks/${encodeURIComponent(bmId)}`
      const existing = await fetch(bmRef, { headers: fsHeaders })
      if (existing.ok) {
        await fetch(bmRef, { method: 'DELETE', headers: fsHeaders })
        return res.status(200).json({ ok: true, bookmarked: false })
      }
      await fetch(bmRef, {
        method: 'PATCH',
        headers: fsHeaders,
        body: JSON.stringify({ fields: { uid: toFsValue(user.uid), postId: toFsValue(postId), createdAt: toFsValue(nowIso) } })
      })
      return res.status(200).json({ ok: true, bookmarked: true })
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
      if (!(await isStaffOrOwner(base, fsHeaders, user)) && (!curProf.username || curProf.username.length < 3)) return res.status(400).json({ error: 'اختر اسم مستخدم (@username) لحسابك الأول قبل النشر في المجتمع.' })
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
      if (!profCheck.ok) {
        await fetch(`${base}/communityModerationLogs`, {
          method: 'POST',
          headers: fsHeaders,
          body: JSON.stringify({
            fields: {
              uid: toFsValue(user.uid),
              email: toFsValue(user.email),
              type: toFsValue('post'),
              matchedWord: toFsValue(profCheck.matchedWord || ''),
              preview: toFsValue(`${cleanTitle}: ${cleanBody}`.slice(0, 140)),
              ts: toFsValue(nowIso)
            }
          })
        }).catch(() => {})
        return res.status(400).json({ error: 'النص يحتوي على كلمات مخالفة لقواعد المجتمع، يرجى التعديل.' })
      }

      const staffPostOk = await isStaffOrOwner(base, fsHeaders, user)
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
        authorPoints: nextPoints,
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

      const profFields = { isPro, proAppearanceUntil, points: nextPoints, dailyActionDate: capP.dailyActionDate, dailyActionPoints: capP.dailyActionPoints, postsCount: nextPosts, badges: nextBadges, updatedAt: nowIso }
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            { update: { name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${postRlId}`, fields: toFsDoc({ uid: user.uid, lastAttemptMs: now, updatedAt: nowIso }) } },
            { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, fields: Object.fromEntries(Object.entries(postFields).map(([k, v]) => [k, toFsValue(v)])) } },
            ownProfileWrite(profFields)
          ]
        })
      })
      if (!r.ok) {
        const errTxt = await r.text().catch(() => '')
        console.error('create_post commit failed:', r.status, errTxt.slice(0, 300))
        return res.status(500).json({ error: 'تعذر نشر المشاركة، حاول مرة أخرى.' })
      }
      await notifyMentions(sa, base, fsHeaders, `${cleanTitle} ${cleanBody}`, postFields.authorName, user.uid, postId)
      const postDelta = nextPoints - (Number(curProf.points) || 0)
      if (postDelta) await writePointsLedger(base, fsHeaders, { uid: user.uid, delta: postDelta, category: 'interaction', reason: 'نشر مشاركة في المجتمع', refId: postId, actor: user.uid })
      return res.status(200).json({ ok: true, post: postFields, points: nextPoints, badges: nextBadges })
    }

    if (action === 'edit_own_post') {
      const { postId, title, body, tag } = req.body || {}
      if (!isSafeId(postId)) return res.status(400).json({ error: 'postId غير صالح' })
      const postRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const post = fromFsDoc(await postRes.json())
      const staffOk = await isStaffOrOwner(base, fsHeaders, user)
      if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالتعديل' })
      if (!isPro && !staffOk) return res.status(403).json({ error: 'تعديل المنشورات بعد النشر متاح لمشتركي رفيق برو' })

      const cleanTitle = String(title || post.title).trim().slice(0, 120)
      const cleanBody = String(body || post.body).trim().slice(0, 1500)
      const modCfg = await getModerationConfig(base, fsHeaders)
      const profCheck = checkProfanity(`${cleanTitle} ${cleanBody}`, modCfg)
      if (!profCheck.ok) return res.status(400).json({ error: 'النص يحتوي على كلمات مخالفة لقواعد المجتمع' })

      const er = await patchFields(base, docPath('communityPosts', postId), {
        title: cleanTitle,
        body: cleanBody,
        tag: (ALLOWED_TAGS.has(tag) || /^[a-z0-9_-]{2,32}$/i.test(String(tag || '').trim())) ? String(tag).trim() : (post.tag || 'question'),
        updatedAt: nowIso, editedAt: nowIso
      }, fsHeaders)
      if (!er.ok) return res.status(409).json({ error: 'تعذر حفظ التعديل' })
      return res.status(200).json({ ok: true, title: cleanTitle, body: cleanBody, editedAt: nowIso })
    }

    if (action === 'create_comment') {
      if (!(await isStaffOrOwner(base, fsHeaders, user)) && (!curProf.username || curProf.username.length < 3)) return res.status(400).json({ error: 'اختر اسم مستخدم (@username) لحسابك الأول قبل التعليق في المجتمع.' })
      const { postId, body, parentCommentId = '', replyToUsername = '', asOfficialRafeeq = false } = req.body || {}
      const cleanBody = String(body || '').trim().slice(0, 1000)
      if (!isSafeId(postId) || cleanBody.length < 2) return res.status(400).json({ error: 'اكتب تعليقاً واضحاً' })
      if (parentCommentId && !isSafeId(parentCommentId)) return res.status(400).json({ error: 'بيانات الرد غير صالحة' })

      const modCfg = await getModerationConfig(base, fsHeaders)
      const profCheck = checkProfanity(cleanBody, modCfg)
      if (!profCheck.ok) {
        await fetch(`${base}/communityModerationLogs`, {
          method: 'POST',
          headers: fsHeaders,
          body: JSON.stringify({
            fields: {
              uid: toFsValue(user.uid),
              email: toFsValue(user.email),
              type: toFsValue('comment'),
              matchedWord: toFsValue(profCheck.matchedWord || ''),
              preview: toFsValue(cleanBody.slice(0, 140)),
              ts: toFsValue(nowIso)
            }
          })
        }).catch(() => {})
        return res.status(400).json({ error: 'التعليق يحتوي على كلمات مخالفة لقواعد المجتمع، يرجى التعديل.' })
      }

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
      if (post.status === 'deleted') return res.status(400).json({ error: 'تم حذف هذه المشاركة' })
      const staffOk = await isStaffOrOwner(base, fsHeaders, user)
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
        replyToUsername: String(replyToUsername || '').slice(0, 30),
        uid: user.uid,
        authorName: official ? 'رفيق' : (curProf.displayName || 'مستخدم رفيق'),
        authorUsername: official ? 'rafeeq' : (curProf.username || ''),
        authorAvatar: official ? 'rafeeq_logo' : (curProf.avatarId || 'av_1'),
        authorFrame: official ? 'gold' : (curProf.frameId || 'default'),
        authorNameColor: official ? '#F4B942' : (curProf.nameColor || ''),
        authorCustomTag: official ? { label: 'فريق رفيق', bg: '#123F46', text: '#F4B942' } : (curProf.customTag || (staffOk ? { label: 'مشرف المجتمع', bg: '#1E3A8A', text: '#BAE6FD' } : null)),
        authorIsPro: official ? true : isPro,
        authorPoints: nextPoints,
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

      const profFields = { isPro, proAppearanceUntil, points: nextPoints, dailyActionDate: capC.dailyActionDate, dailyActionPoints: capC.dailyActionPoints, commentsCount: nextComments, badges: nextBadges, updatedAt: nowIso }
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            { update: { name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${rlId}`, fields: { uid: toFsValue(user.uid), lastAttemptMs: toFsValue(now) } } },
            { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}/comments/${commentId}`, fields: Object.fromEntries(Object.entries(cFields).map(([k, v]) => [k, toFsValue(v)])) } },
            partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, { commentsCount: (Number(post.commentsCount) || 0) + 1, updatedAt: nowIso }, { updateTime: postDoc.updateTime }),
            ownProfileWrite(profFields)
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر إضافة التعليق، حاول مرة أخرى' })
      const mentionedUids = await notifyMentions(sa, base, fsHeaders, cleanBody, cFields.authorName, user.uid, postId)
      if (parentCommentId) {
        try {
          const pcRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(parentCommentId)}`, { headers: fsHeaders })
          if (pcRes.ok) {
            const pc = fromFsDoc(await pcRes.json())
            if (pc?.uid && pc.uid !== user.uid && !mentionedUids.has(pc.uid)) {
              mentionedUids.add(pc.uid)
              await notifyUserInboxAndPush(sa, base, fsHeaders, pc.uid, `رد جديد من ${cFields.authorName}`, cleanBody, postId, 'community_reply', commentId)
            }
          }
        } catch {}
      }
      if (post.uid && post.uid !== user.uid && !mentionedUids.has(post.uid)) {
        await notifyUserInboxAndPush(sa, base, fsHeaders, post.uid, `تعليق جديد على مشاركتك من ${cFields.authorName}`, cleanBody, postId, 'community_reply', commentId)
      }
      const cDelta = nextPoints - (Number(curProf.points) || 0)
      if (cDelta) await writePointsLedger(base, fsHeaders, { uid: user.uid, delta: cDelta, category: 'interaction', reason: 'إضافة تعليق في المجتمع', refId: postId, actor: user.uid })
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

      const voteId = `${targetType}_${commentId || postId}_${user.uid}`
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
        await notifyUserInboxAndPush(sa, base, fsHeaders, target.uid, `إعجاب جديد من ${likerName}`, targetType === 'post' ? `أعجب بمشاركتك: ${String(target.title || target.body || '').slice(0, 60)}` : `أعجب بتعليقك: ${String(target.body || '').slice(0, 60)}`, postId, 'community_like', commentId || '').catch(() => {})
      }
      return res.status(200).json({ ok: true, myVote: evalVote.nextVote, likesCount: nextLikes, dislikesCount: nextDislikes })
    }

    if (action === 'best_answer') {
      const { postId, commentId } = req.body || {}
      const postPath = targetPathOf('post', postId)
      const commentPath = targetPathOf('comment', postId, commentId)
      const postRes = await fetch(`${base}/${postPath}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const postDoc = await postRes.json()
      const post = fromFsDoc(postDoc)
      const staffOk = await isStaffOrOwner(base, fsHeaders, user)
      if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'صاحب السؤال فقط يحدد أفضل إجابة' })

      const cRes = await fetch(`${base}/${commentPath}`, { headers: fsHeaders })
      if (!cRes.ok) return res.status(404).json({ error: 'التعليق غير موجود' })
      const cDoc = await cRes.json()
      const comment = fromFsDoc(cDoc)
      if(post.uid===comment.uid||post.status!=='active'||comment.status!=='active')return res.status(400).json({error:'الإجابة دي مش مؤهلة للاختيار.'})
      if (post.acceptedCommentId === commentId) return res.status(200).json({ ok: true, acceptedCommentId: commentId })

      const docName = p => `projects/${sa.project_id}/databases/(default)/documents/${p}`
      const writes = [
        partialUpdateWrite(docName(postPath), { acceptedCommentId: commentId, updatedAt: nowIso }, { updateTime: postDoc.updateTime }),
        partialUpdateWrite(docName(commentPath), { isAccepted: true }, { updateTime: cDoc.updateTime })
      ]
      // Points are tracked per author: switching the accepted answer moves the bonus instead of
      // granting it again (prevents farming by toggling between two comments).
      const pointDeltas = new Map()
      const addDelta = (uid, pts, cnt) => {
        if (!uid || uid === post.uid || !isSafeId(uid)) return
        const cur = pointDeltas.get(uid) || { pts: 0, cnt: 0 }
        pointDeltas.set(uid, { pts: cur.pts + pts, cnt: cur.cnt + cnt })
      }
      if (post.acceptedCommentId && isSafeId(post.acceptedCommentId)) {
        const prevPath = targetPathOf('comment', postId, post.acceptedCommentId)
        const pRes = await fetch(`${base}/${prevPath}`, { headers: fsHeaders })
        if (pRes.ok) {
          const pDoc = await pRes.json()
          const prev = fromFsDoc(pDoc)
          writes.push(partialUpdateWrite(docName(prevPath), { isAccepted: false }, { updateTime: pDoc.updateTime }))
          addDelta(prev.uid, -POINTS.bestAnswer, -1)
        }
      }
      addDelta(comment.uid, POINTS.bestAnswer, 1)

      for (const [uid, d] of pointDeltas) {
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

      if(!post.acceptedCommentId&&post.uid===user.uid&&isTrustedReporter(curProf,now)){
        writes.push(...qualifiedAwardWrites({root,kind:'bestAnswer',reference:postId,uid:comment.uid,actor:user.uid,points:ptsRules.bestAnswer,at:nowIso}))
      }
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تعيين أفضل إجابة' })
      return res.status(200).json({ ok: true, acceptedCommentId: commentId })
    }

    if (action === 'delete_item') {
      const { targetType, postId, commentId } = req.body || {}
      const targetPath = targetPathOf(targetType, postId, commentId)
      const tRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!tRes.ok) return res.status(404).json({ error: 'غير موجود' })
      const target = fromFsDoc(await tRes.json())
      const staffOk = await isStaffOrOwner(base, fsHeaders, user)
      if (target.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالحذف' })

      const isUserSelfDelete = target.uid === user.uid
      const delStatus = isUserSelfDelete ? 'deleted_by_user' : 'deleted'
      const r = await patchFields(base, targetPath, { status: delStatus, deletedByUser: isUserSelfDelete, deletedAt: nowIso, updatedAt: nowIso }, fsHeaders)
      if (!r.ok) return res.status(409).json({ error: 'تعذر الحذف' })
      return res.status(200).json({ ok: true })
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

      // Only established accounts move the auto-hide counter; every report is still stored for staff.
      const counted = isTrustedReporter(curProf, now)
      const repId = `rep_${targetType}_${commentId || postId}_${user.uid}`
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

    // Staff / Admin actions. The community admin tab is shown to staff with the "tickets"
    // permission, so moderation uses it; granting Pro needs "settings".
    const staffPerm = action === 'admin_grant_pro' ? 'settings' : ['tickets', 'settings']
    const staff = await requireStaff(req, staffPerm)
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    const docName = p => `projects/${sa.project_id}/databases/(default)/documents/${p}`

    if (action === 'admin_edit') {
      const { targetType, postId, commentId, title, body } = req.body || {}
      const targetPath = targetPathOf(targetType, postId, commentId)
      const fields = { updatedAt: nowIso, editedAt: nowIso, editedByAdmin: staff.email }
      if (targetType === 'post' && title !== undefined) fields.title = String(title).trim().slice(0, 120)
      if (body !== undefined) fields.body = String(body).trim().slice(0, 1500)
      const r = await patchFields(base, targetPath, fields, fsHeaders)
      if (!r.ok) return res.status(404).json({ error: 'العنصر غير موجود' })
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_pin_lock') {
      const { postId, pinned, locked } = req.body || {}
      const fields = { updatedAt: nowIso }
      if (typeof pinned === 'boolean') fields.pinned = pinned
      if (typeof locked === 'boolean') fields.locked = locked
      const r = await patchFields(base, targetPathOf('post', postId), fields, fsHeaders)
      if (!r.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_update_moderation') {
      const { blockedWords = [], whitelistWords = [], reservedUsernames = DEFAULT_RESERVED_USERNAMES } = req.body || {}
      const list = v => (Array.isArray(v) ? v : [])
      const cleanBlocked = [...new Set(list(blockedWords).map(w => String(w).trim()).filter(Boolean))].slice(0, 500)
      const cleanWhitelist = [...new Set(list(whitelistWords).map(w => String(w).trim()).filter(Boolean))].slice(0, 300)
      const cleanReserved = [...new Set(list(reservedUsernames).map(w => normalizeUsername(w)).filter(Boolean))].slice(0, 200)
      // Partial update: other moderation settings (e.g. customTags) are preserved.
      await patchFields(base, 'settings/moderation', {
        blockedWords: cleanBlocked,
        whitelistWords: cleanWhitelist,
        reservedUsernames: cleanReserved,
        updatedBy: staff.email,
        updatedAt: nowIso
      }, fsHeaders, { mustExist: false })
      return res.status(200).json({ ok: true, blockedWords: cleanBlocked, whitelistWords: cleanWhitelist, reservedUsernames: cleanReserved })
    }

    if (action === 'admin_update_user') {
      const { targetUid, displayName, username, avatarId, frameId, emoteId, points, manualBadges, customTag, nameColor, pointsReason } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      const pRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
      const cur = pRes.ok ? fromFsDoc(await pRes.json()) : { uid: targetUid, points: 0, badges: [] }

      const nextUsername = username !== undefined ? normalizeUsername(username) : (cur.username || '')
      const nextName = displayName !== undefined ? String(displayName).trim().slice(0, 40) : (cur.displayName || 'مستخدم')
      const nextAv = avatarId !== undefined ? String(avatarId).trim().slice(0, 40000) : (cur.avatarId || 'av_1')
      const nextFrame = frameId !== undefined ? String(frameId).trim().slice(0, 40) : (cur.frameId || 'default')
      const nextEmote = emoteId !== undefined ? String(emoteId).trim().slice(0, 40) : (cur.emoteId || 'none')
      const prevPts = Number(cur.points) || 0
      const nextPts = points !== undefined ? Math.max(0, Math.min(1e7, Number(points) || 0)) : prevPts
      const ptsDelta = nextPts - prevPts
      if (ptsDelta !== 0 && String(pointsReason || '').trim().length < 3) return res.status(400).json({ error: 'يجب ذكر سبب التعديل الإداري للنقاط' })
      const nextManual = Array.isArray(manualBadges) ? manualBadges.map(b => String(b).slice(0, 40)).slice(0, 30) : (cur.manualBadges || [])
      const cleanTag = customTag && typeof customTag === 'object'
        ? { label: String(customTag.label || '').slice(0, 30), bg: /^#[0-9a-fA-F]{6}$/.test(customTag.bg) ? customTag.bg : '#123F46', text: /^#[0-9a-fA-F]{6}$/.test(customTag.text) ? customTag.text : '#FFFFFF' }
        : null
      const nextTag = customTag !== undefined ? cleanTag : (cur.customTag || null)
      const nextColor = nameColor !== undefined ? (/^#[0-9a-fA-F]{6}$/.test(String(nameColor).trim()) ? String(nameColor).trim() : '') : (cur.nameColor || '')
      const nextBadges = computeEarnedBadges({ ...cur, points: nextPts, manualBadges: nextManual })

      const writes = []
      if (nextUsername && nextUsername !== cur.username) {
        const uRes = await fetch(`${base}/usernames/${encodeURIComponent(nextUsername)}`, { headers: fsHeaders })
        if (uRes.ok) {
          const uDoc = fromFsDoc(await uRes.json())
          if (uDoc.uid && uDoc.uid !== targetUid) return res.status(409).json({ error: `اسم المستخدم @${nextUsername} مستخدم بالفعل` })
        }
        if (cur.username) writes.push({ delete: docName(`usernames/${cur.username}`) })
        writes.push({ update: { name: docName(`usernames/${nextUsername}`), fields: toFsDoc({ uid: targetUid, updatedAt: nowIso, assignedBy: staff.email }) } })
      }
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
      writes.push(partialUpdateWrite(docName(`communityProfiles/${targetUid}`), changes))
      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر حفظ بيانات العضو' })
      await cascadeAuthorUpdates(base, sa, fsHeaders, targetUid, {
        authorName: nextName,
        authorUsername: nextUsername,
        authorAvatar: nextAv,
        authorNameColor: nextColor,
        authorCustomTag: nextTag
      })
      if (ptsDelta !== 0) await writePointsLedger(base, fsHeaders, { uid: targetUid, delta: ptsDelta, category: 'admin_adjustment', reason: String(pointsReason || '').trim(), refId: targetUid, actor: staff.email || 'admin' })
      return res.status(200).json({ ok: true, profile: { ...cur, ...changes } })
    }

    if (action === 'admin_grant_pro') {
      const { targetUid, days = 30 } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      const d = Math.max(1, Math.min(365, Math.floor(Number(days) || 30)))
      const subRes = await fetch(`${base}/subscriptions/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
      const cur = subRes.ok ? fromFsDoc(await subRes.json()) : {}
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
            }),
            // Only touch isPro on the profile (other profile fields are preserved).
            partialUpdateWrite(docName(`communityProfiles/${targetUid}`), { isPro: true, proAppearanceUntil:expIso, updatedAt: nowIso })
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر منح الاشتراك' })
      await fetch(`${base}/proAuditLogs`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ fields: toFsDoc({ action: 'admin_grant_pro', uid: targetUid, by: staff.email, days: d, at: nowIso }) }) }).catch(() => {})
      return res.status(200).json({ ok: true, expiresAt: expIso })
    }

    if (action === 'admin_dm_user') {
      const { targetUid, targetEmail = '', targetName = '', body } = req.body || {}
      const cleanBody = String(body || '').trim().slice(0, 1000)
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
          }]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر إرسال الرسالة' })
      return res.status(200).json({ ok: true, ticketId })
    }

    if (action === 'admin_moderate') {
      const { targetType, postId, commentId, status = 'active', reportId } = req.body || {}
      const nextStatus = ALLOWED_MOD_STATUSES.has(status) ? status : 'active'
      const targetPath = targetPathOf(targetType, postId, commentId)
      // Only the status changes; title/body/author stay intact.
      const r = await patchFields(base, targetPath, { status: nextStatus, updatedAt: nowIso, moderatedBy: staff.email }, fsHeaders)
      if (!r.ok) return res.status(404).json({ error: 'العنصر غير موجود' })
      if (reportId && isSafeId(reportId)) {
        await patchFields(base, `communityReports/${reportId}`, { status: 'resolved', resolvedBy: staff.email, resolvedAt: nowIso }, fsHeaders).catch(() => {})
      }
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_ban') {
      const { targetUid, mode = 'ban', reason = '' } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      if (!['ban', 'unban', 'mute_24h', 'mute_7d'].includes(mode)) return res.status(400).json({ error: 'نوع الإجراء غير صالح' })
      const mutedUntil = mode === 'mute_24h' ? new Date(now + 86400000).toISOString()
        : mode === 'mute_7d' ? new Date(now + 7 * 86400000).toISOString()
          : ''
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            // Public profile keeps only the flags the app needs; the reason and moderator stay staff-only.
            partialUpdateWrite(docName(`communityProfiles/${targetUid}`), { banned: mode === 'ban', mutedUntil, updatedAt: nowIso }),
            {
              update: {
                name: docName(`communityModeration/${targetUid}`),
                fields: toFsDoc({ uid: targetUid, mode, banReason: mode === 'unban' ? '' : String(reason || '').slice(0, 200), moderatedBy: staff.email, updatedAt: nowIso })
              }
            }
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تنفيذ الإجراء' })
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_verify') {
      const staff = await requireStaff(req, 'users')
      if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
      const { targetUid, verified = true } = req.body || {}
      if (!isSafeId(targetUid)) return res.status(400).json({ error: 'targetUid مطلوب' })
      const nowIso = new Date().toISOString()
      const updated = await patchFields(base, `communityProfiles/${encodeURIComponent(targetUid)}`, { isVerified: !!verified, updatedAt: nowIso }, fsHeaders)
      if (!updated.ok) return res.status(updated.status === 404 ? 404 : 503).json({ error: 'تعذر تحديث توثيق الحساب' })
      await cascadeAuthorUpdates(base, sa, fsHeaders, targetUid, { authorVerified: !!verified })
      return res.status(200).json({ ok: true, targetUid, isVerified: !!verified })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    return serverError(res, e)
  }
}
