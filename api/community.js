import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, toFsValue, verifyUserToken } from './_firebaseAdmin.js'
const toFsDoc = obj => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, toFsValue(v)]))
import { checkProfanity, DEFAULT_BLOCKED_WORDS } from '../src/utils/profanityFilter.js'
import { computeEarnedBadges, normalizeUsername } from '../src/utils/communityProfile.js'

const OWNERS = new Set(['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com'])
export const ALLOWED_ROOMS = new Set(['services', 'transit', 'family'])
export const ALLOWED_TAGS = new Set(['question', 'experience', 'warning', 'fee_update'])
export const ALLOWED_GENDERS = new Set(['male', 'female', 'unspecified'])
export const ALLOWED_REPORT_REASONS = new Set(['spam', 'abuse', 'misleading', 'personal_info'])
export const ALLOWED_MOD_STATUSES = new Set(['active', 'hold', 'hidden', 'deleted'])
export const DEFAULT_RESERVED_USERNAMES = ['rafeeq', 'admin', 'support', 'owner', 'staff', 'mod', 'moderator', 'official']

// Balanced anti-farming points
export const POINTS = { post: 1, comment: 1, like: 5, dislike: -2, bestAnswer: 20 }

export { computeEarnedBadges }

export function computeNextVoteState(prevVote = 0, requestedVote = 1) {
  const prev = prevVote === 1 ? 1 : prevVote === -1 ? -1 : 0
  const req = requestedVote === 1 ? 1 : -1
  const nextVote = prev === req ? 0 : req
  const likeDelta = (nextVote === 1 ? 1 : 0) - (prev === 1 ? 1 : 0)
  const dislikeDelta = (nextVote === -1 ? 1 : 0) - (prev === -1 ? 1 : 0)
  const authorPointsDelta = likeDelta * POINTS.like + dislikeDelta * POINTS.dislike
  return { prevVote: prev, nextVote, likeDelta, dislikeDelta, authorPointsDelta }
}

async function isStaffOrOwner(base, fsHeaders, email) {
  if (!email) return false
  if (OWNERS.has(email.toLowerCase())) return true
  const r = await fetch(`${base}/admins/${encodeURIComponent(email.toLowerCase())}`, { headers: fsHeaders })
  return r.ok
}

async function checkUserIsPro(base, fsHeaders, uid, nowMs = Date.now()) {
  try {
    const r = await fetch(`${base}/subscriptions/${encodeURIComponent(uid)}`, { headers: fsHeaders })
    if (!r.ok) return false
    const sub = fromFsDoc(await r.json())
    return sub.tier === 'pro' && sub.status === 'active' && (!sub.expiresAt || new Date(sub.expiresAt).getTime() > nowMs)
  } catch {
    return false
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
    const qRes = await fetch(`${base}:runQuery`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'communityPosts' }],
          where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } },
          limit: 30
        }
      })
    })
    if (!qRes.ok) return
    const rows = await qRes.json()
    const writes = []
    for (const row of rows) {
      if (!row?.document?.name) continue
      const docData = fromFsDoc(row.document)
      if (docData.isOfficialRafeeq) continue
      const updated = { ...docData, ...fields }
      writes.push({
        update: {
          name: row.document.name,
          fields: Object.fromEntries(Object.entries(updated).map(([k, v]) => [k, toFsValue(v)]))
        }
      })
    }
    if (writes.length) {
      await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes: writes.slice(0, 50) }) }).catch(() => {})
    }
  } catch {}
}


async function notifyMentions(base, fsHeaders, text, fromName, fromUid, postId) {
  const handles = [...new Set((String(text || '').match(/@([a-z0-9_]{3,20})/gi) || []).map(x => x.slice(1).toLowerCase()))].slice(0, 5)
  for (const h of handles) {
    try {
      const uRes = await fetch(`${base}/usernames/${encodeURIComponent(h)}`, { headers: fsHeaders })
      if (!uRes.ok) continue
      const uDoc = fromFsDoc(await uRes.json())
      if (!uDoc?.uid || uDoc.uid === fromUid) continue
      await fetch(`${base}/messages`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          fields: toFsDoc({
            title: `منشن جديد من ${fromName || 'عضو'}`,
            body: String(text || '').slice(0, 160),
            kind: 'inbox',
            to: 'group',
            toUids: [uDoc.uid],
            postId: postId || '',
            from: 'community_mention',
            ts: new Date().toISOString()
          })
        })
      })
    } catch {}
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول بجوجل أولاً' })
  if (!user.email) return res.status(403).json({ error: 'المشاركة متاحة للحسابات المسجلة بجوجل فقط' })

  const { action } = req.body || {}
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
  const now = Date.now()
  const nowIso = new Date(now).toISOString()

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    const isPro = await checkUserIsPro(base, fsHeaders, user.uid, now)

    const profRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(user.uid)}`, { headers: fsHeaders })
    const curProf = profRes.ok ? fromFsDoc(await profRes.json()) : {
      uid: user.uid,
      displayName: user.email.split('@')[0],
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

    if (action === 'update_profile') {
      const displayName = String(req.body?.displayName || '').trim().slice(0, 40)
      const rawUsername = req.body?.username !== undefined ? normalizeUsername(req.body.username) : (curProf.username || '')
      if (!rawUsername || rawUsername.length < 3) return res.status(400).json({ error: 'اسم المستخدم (@username) إجباري ولازم يكون 3 حروف إنجليزي أو أرقام على الأقل بدون مسافات.' })
      const avatarId = String(req.body?.avatarId || curProf.avatarId || 'av_1').trim()
      const frameId = String(req.body?.frameId || curProf.frameId || 'default').trim()
      const emoteId = String(req.body?.emoteId || curProf.emoteId || 'none').trim()
      const gender = ALLOWED_GENDERS.has(req.body?.gender) ? req.body.gender : 'unspecified'
      const reqColor = String(req.body?.nameColor || '').trim().slice(0, 20)
      const nameColor = (isPro && /^#[0-9a-fA-F]{6}$/.test(reqColor)) ? reqColor : (reqColor === '' ? '' : curProf.nameColor || '')

      if (displayName.length < 2) return res.status(400).json({ error: 'اكتب اسماً لا يقل عن حرفين' })
      if (rawUsername && rawUsername.length < 3) return res.status(400).json({ error: 'اليوزرنيم يجب أن يكون 3 أحرف إنجليزية/أرقام على الأقل بدون مسافات' })
      if (avatarId.startsWith('av_vip_') && curProf.avatarId !== avatarId) {
        return res.status(403).json({ error: 'هذا الأفاتار خاص وممنوح من الإدارة فقط' })
      }
      if (avatarId.startsWith('av_pro_') && !isPro) {
        return res.status(403).json({ error: 'هذه الصورة الرمزية حصرية لمشتركي رفيق برو' })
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
        writes.push({
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/usernames/${rawUsername}`,
            fields: { uid: toFsValue(user.uid), updatedAt: toFsValue(nowIso) }
          }
        })
      }

      const badges = computeEarnedBadges({ ...curProf, isPro })
      const safeFrame = (frameId.startsWith('vip_') && curProf.frameId !== frameId) ? (curProf.frameId || 'default') : (!isPro && (frameId === 'gold' || frameId === 'flame') ? 'default' : frameId)
      const safeEmote = (emoteId.startsWith('vip_') && curProf.emoteId !== emoteId) ? (curProf.emoteId || 'none') : (!isPro && (emoteId === 'crown' || emoteId === 'flame') ? 'none' : emoteId)
      const updated = { ...curProf, uid: user.uid, displayName, username: rawUsername, avatarId, frameId: safeFrame, emoteId: safeEmote, gender, nameColor, isPro, badges, updatedAt: nowIso }
      writes.push({
        update: {
          name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`,
          fields: Object.fromEntries(Object.entries(updated).map(([k, v]) => [k, toFsValue(v)]))
        }
      })

      const wr = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!wr.ok) return res.status(409).json({ error: 'تعذر حفظ البروفايل، حاول مرة أخرى' })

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

    if (action === 'bookmark') {
      const { postId } = req.body || {}
      if (!postId) return res.status(400).json({ error: 'postId مطلوب' })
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
function calcDailyCappedPoints(prof, addPts) {
  const prevDate = prof.dailyActionDate || ''
  const prevDaily = prevDate === todayIso() ? (Number(prof.dailyActionPoints) || 0) : 0
  const allowed = Math.max(0, Math.min(addPts, 10 - prevDaily))
  return {
    nextPoints: Math.max(0, (Number(prof.points) || 0) + allowed),
    dailyActionDate: todayIso(),
    dailyActionPoints: prevDaily + allowed
  }
}

    if (action === 'create_post') {
      if (!(await isStaffOrOwner(base, fsHeaders, user.email)) && (!curProf.username || curProf.username.length < 3)) return res.status(400).json({ error: 'اختر اسم مستخدم (@username) لحسابك الأول قبل النشر في المجتمع.' })
      const { room, title, body, tag = 'question', asOfficialRafeeq = false } = req.body || {}
      if (!ALLOWED_ROOMS.has(room)) return res.status(400).json({ error: 'الغرفة غير صالحة' })
      const cleanTag = ALLOWED_TAGS.has(tag) ? tag : 'question'
      const cleanTitle = String(title || '').trim().slice(0, 120)
      const cleanBody = String(body || '').trim().slice(0, 1500)
      if (cleanBody.length < 4) {
        return res.status(400).json({ error: 'اكتب عنواناً (4 أحرف على الأقل) وتفاصيل (6 أحرف على الأقل) للمشاركة' })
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

      const official = asOfficialRafeeq ? await isStaffOrOwner(base, fsHeaders, user.email) : false
      const postId = `post_${now}_${user.uid.slice(0, 6)}`
      const capP = calcDailyCappedPoints(curProf, POINTS.post)
      const nextPoints = capP.nextPoints
      const nextPosts = (Number(curProf.postsCount) || 0) + 1
      const nextBadges = computeEarnedBadges({ ...curProf, isPro, points: nextPoints, postsCount: nextPosts })

      const postFields = {
        id: postId,
        room,
        tag: cleanTag,
        uid: user.uid,
        authorName: (typeof cOfficial !== 'undefined' ? cOfficial : official) ? 'رفيق' : (curProf.displayName || 'مستخدم رفيق'),
        authorUsername: official ? 'rafeeq' : (curProf.username || ''),
        authorAvatar: official ? 'rafeeq_official' : (curProf.avatarId || 'av_1'),
        authorGender: curProf.gender || 'unspecified',
        authorNameColor: official ? '#F4B942' : (curProf.nameColor || ''),
        authorCustomTag: official ? { label: 'فريق رفيق', bg: '#123F46', text: '#F4B942' } : (curProf.customTag || null),
        authorIsPro: official ? true : isPro,
        authorPoints: nextPoints,
        isOfficialRafeeq: official,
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

      const profFields = { ...curProf, isPro, points: nextPoints, dailyActionDate: capP.dailyActionDate, dailyActionPoints: capP.dailyActionPoints, postsCount: nextPosts, badges: nextBadges, updatedAt: nowIso }
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, fields: Object.fromEntries(Object.entries(postFields).map(([k, v]) => [k, toFsValue(v)])) } },
            { update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`, fields: Object.fromEntries(Object.entries(profFields).map(([k, v]) => [k, toFsValue(v)])) } }
          ]
        })
      })
      if (!r.ok) return res.status(500).json({ error: 'تعذر نشر المشاركة' })
      return res.status(200).json({ ok: true, post: postFields, points: nextPoints, badges: nextBadges })
    }

    if (action === 'edit_own_post') {
      const { postId, title, body, tag } = req.body || {}
      const postRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const post = fromFsDoc(await postRes.json())
      const staffOk = await isStaffOrOwner(base, fsHeaders, user.email)
      if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالتعديل' })
      if (!isPro && !staffOk) return res.status(403).json({ error: 'تعديل المنشورات بعد النشر متاح لمشتركي رفيق برو' })

      const cleanTitle = String(title || post.title).trim().slice(0, 120)
      const cleanBody = String(body || post.body).trim().slice(0, 1500)
      const modCfg = await getModerationConfig(base, fsHeaders)
      const profCheck = checkProfanity(`${cleanTitle} ${cleanBody}`, modCfg)
      if (!profCheck.ok) return res.status(400).json({ error: 'النص يحتوي على كلمات مخالفة لقواعد المجتمع' })

      await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, {
        method: 'PATCH',
        headers: fsHeaders,
        body: JSON.stringify({
          fields: {
            title: toFsValue(cleanTitle),
            body: toFsValue(cleanBody),
            tag: toFsValue(ALLOWED_TAGS.has(tag) ? tag : (post.tag || 'question')),
            updatedAt: toFsValue(nowIso)
          }
        })
      })
      return res.status(200).json({ ok: true, title: cleanTitle, body: cleanBody })
    }

    if (action === 'create_comment') {
      const cOfficial = req.body?.asOfficialRafeeq ? await isStaffOrOwner(base, fsHeaders, user.email) : false
      if (!(await isStaffOrOwner(base, fsHeaders, user.email)) && (!curProf.username || curProf.username.length < 3)) return res.status(400).json({ error: 'اختر اسم مستخدم (@username) لحسابك الأول قبل التعليق في المجتمع.' })
      const { postId, body, parentCommentId = '', replyToUsername = '', asOfficialRafeeq = false } = req.body || {}
      const cleanBody = String(body || '').trim().slice(0, 1000)
      if (!postId || cleanBody.length < 2) return res.status(400).json({ error: 'اكتب تعليقاً واضحاً' })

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
      const rl = rlRes.ok ? fromFsDoc(await rlRes.json()) : null
      if (rl && now - Number(rl.lastAttemptMs || 0) < 4000) {
        return res.status(429).json({ error: 'انتظر 4 ثواني بين التعليقات' })
      }

      const postRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const postDoc = await postRes.json()
      const post = fromFsDoc(postDoc)
      if (post.status === 'deleted') return res.status(400).json({ error: 'تم حذف هذه المشاركة' })
      const staffOk = await isStaffOrOwner(base, fsHeaders, user.email)
      if (post.locked && !staffOk) return res.status(403).json({ error: 'تم قفل التعليقات على هذه المشاركة من الإدارة' })

      const official = asOfficialRafeeq ? staffOk : false
      const commentId = `c_${now}_${user.uid.slice(0, 6)}`
      const capC = calcDailyCappedPoints(curProf, POINTS.comment)
      const nextPoints = capC.nextPoints
      const nextComments = (Number(curProf.commentsCount) || 0) + 1
      const nextBadges = computeEarnedBadges({ ...curProf, isPro, points: nextPoints, commentsCount: nextComments })

      const cFields = {
        id: commentId,
        postId,
        parentCommentId: String(parentCommentId || '').slice(0, 80),
        replyToUsername: String(replyToUsername || '').slice(0, 30),
        uid: user.uid,
        authorName: (typeof cOfficial !== 'undefined' ? cOfficial : official) ? 'رفيق' : (curProf.displayName || 'مستخدم رفيق'),
        authorUsername: official ? 'rafeeq' : (curProf.username || ''),
        authorAvatar: official ? 'rafeeq_official' : (curProf.avatarId || 'av_1'),
        authorNameColor: official ? '#F4B942' : (curProf.nameColor || ''),
        authorCustomTag: official ? { label: 'فريق رفيق', bg: '#123F46', text: '#F4B942' } : (curProf.customTag || null),
        authorIsPro: official ? true : isPro,
        authorPoints: nextPoints,
        isOfficialRafeeq: official,
        body: cleanBody,
        likesCount: 0,
        dislikesCount: 0,
        isAccepted: false,
        reportCount: 0,
        status: 'active',
        createdAt: nowIso
      }

      const profFields = { ...curProf, isPro, points: nextPoints, dailyActionDate: capC.dailyActionDate, dailyActionPoints: capC.dailyActionPoints, commentsCount: nextComments, badges: nextBadges, updatedAt: nowIso }
      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            { update: { name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${rlId}`, fields: { uid: toFsValue(user.uid), lastAttemptMs: toFsValue(now) } } },
            { currentDocument: { exists: false }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}/comments/${commentId}`, fields: Object.fromEntries(Object.entries(cFields).map(([k, v]) => [k, toFsValue(v)])) } },
            { currentDocument: { updateTime: postDoc.updateTime }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, fields: Object.fromEntries(Object.entries({ ...post, commentsCount: (Number(post.commentsCount) || 0) + 1, updatedAt: nowIso }).map(([k, v]) => [k, toFsValue(v)])) } },
            { update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`, fields: Object.fromEntries(Object.entries(profFields).map(([k, v]) => [k, toFsValue(v)])) } }
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'تعذر إضافة التعليق، حاول مرة أخرى' })
      return res.status(200).json({ ok: true, comment: cFields, points: nextPoints, badges: nextBadges })
    }

    if (action === 'vote') {
      const { targetType, postId, commentId, vote } = req.body || {}
      if (!postId || (targetType !== 'post' && targetType !== 'comment')) return res.status(400).json({ error: 'بيانات التصويت ناقصة' })
      const targetPath = targetType === 'post' ? `communityPosts/${postId}` : `communityPosts/${postId}/comments/${commentId}`
      const targetRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!targetRes.ok) return res.status(404).json({ error: 'العنصر غير موجود' })
      const targetDoc = await targetRes.json()
      const target = fromFsDoc(targetDoc)
      if (target.uid === user.uid) return res.status(400).json({ error: 'لا يمكنك تقييم منشورك أو تعليقك الشخصي.' })

      const voteId = `${targetType}_${commentId || postId}_${user.uid}`
      const voteRes = await fetch(`${base}/communityVotes/${encodeURIComponent(voteId)}`, { headers: fsHeaders })
      const prevVoteDoc = voteRes.ok ? fromFsDoc(await voteRes.json()) : null
      const evalVote = computeNextVoteState(prevVoteDoc?.vote || 0, vote)

      const nextLikes = Math.max(0, (Number(target.likesCount) || 0) + evalVote.likeDelta)
      const nextDislikes = Math.max(0, (Number(target.dislikesCount) || 0) + evalVote.dislikeDelta)

      const writes = [
        { update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityVotes/${voteId}`, fields: { uid: toFsValue(user.uid), targetId: toFsValue(commentId || postId), vote: toFsValue(evalVote.nextVote), updatedAt: toFsValue(nowIso) } } },
        { currentDocument: { updateTime: targetDoc.updateTime }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/${targetPath}`, fields: Object.fromEntries(Object.entries({ ...target, likesCount: nextLikes, dislikesCount: nextDislikes }).map(([k, v]) => [k, toFsValue(v)])) } }
      ]

      if (target.uid && evalVote.authorPointsDelta !== 0) {
        const aRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(target.uid)}`, { headers: fsHeaders })
        if (aRes.ok) {
          const aProf = fromFsDoc(await aRes.json())
          const nextPts = Math.max(0, (Number(aProf.points) || 0) + evalVote.authorPointsDelta)
          const nextLikesRec = Math.max(0, (Number(aProf.likesReceived) || 0) + evalVote.likeDelta)
          const nextBadges = computeEarnedBadges({ ...aProf, points: nextPts, likesReceived: nextLikesRec })
          writes.push({ update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${target.uid}`, fields: Object.fromEntries(Object.entries({ ...aProf, points: nextPts, likesReceived: nextLikesRec, badges: nextBadges }).map(([k, v]) => [k, toFsValue(v)])) } })
        }
      }

      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تحديث التقييم' })
      return res.status(200).json({ ok: true, myVote: evalVote.nextVote, likesCount: nextLikes, dislikesCount: nextDislikes })
    }

    if (action === 'best_answer') {
      const { postId, commentId } = req.body || {}
      const postRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { headers: fsHeaders })
      if (!postRes.ok) return res.status(404).json({ error: 'المشاركة غير موجودة' })
      const postDoc = await postRes.json()
      const post = fromFsDoc(postDoc)
      const staffOk = await isStaffOrOwner(base, fsHeaders, user.email)
      if (post.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'صاحب السؤال فقط يحدد أفضل إجابة' })

      const cRes = await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`, { headers: fsHeaders })
      if (!cRes.ok) return res.status(404).json({ error: 'التعليق غير موجود' })
      const cDoc = await cRes.json()
      const comment = fromFsDoc(cDoc)
      if (post.acceptedCommentId === commentId) return res.status(200).json({ ok: true, acceptedCommentId: commentId })

      const writes = [
        { currentDocument: { updateTime: postDoc.updateTime }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}`, fields: Object.fromEntries(Object.entries({ ...post, acceptedCommentId: commentId, updatedAt: nowIso }).map(([k, v]) => [k, toFsValue(v)])) } },
        { currentDocument: { updateTime: cDoc.updateTime }, update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityPosts/${postId}/comments/${commentId}`, fields: Object.fromEntries(Object.entries({ ...comment, isAccepted: true }).map(([k, v]) => [k, toFsValue(v)])) } }
      ]

      if (comment.uid && comment.uid !== post.uid) {
        const aRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(comment.uid)}`, { headers: fsHeaders })
        if (aRes.ok) {
          const aProf = fromFsDoc(await aRes.json())
          const nextPts = (Number(aProf.points) || 0) + POINTS.bestAnswer
          const nextBest = (Number(aProf.bestAnswersCount) || 0) + 1
          const nextBadges = computeEarnedBadges({ ...aProf, points: nextPts, bestAnswersCount: nextBest })
          writes.push({ update: { name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${comment.uid}`, fields: Object.fromEntries(Object.entries({ ...aProf, points: nextPts, bestAnswersCount: nextBest, badges: nextBadges }).map(([k, v]) => [k, toFsValue(v)])) } })
        }
      }

      const r = await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      if (!r.ok) return res.status(409).json({ error: 'تعذر تعيين أفضل إجابة' })
      return res.status(200).json({ ok: true, acceptedCommentId: commentId })
    }

    if (action === 'delete_item') {
      const { targetType, postId, commentId } = req.body || {}
      const targetPath = targetType === 'post' ? `communityPosts/${postId}` : `communityPosts/${postId}/comments/${commentId}`
      const tRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!tRes.ok) return res.status(404).json({ error: 'غير موجود' })
      const target = fromFsDoc(await tRes.json())
      const staffOk = await isStaffOrOwner(base, fsHeaders, user.email)
      if (target.uid !== user.uid && !staffOk) return res.status(403).json({ error: 'غير مسموح بالحذف' })

      const isUserSelfDelete = target.uid === user.uid
      const delStatus = isUserSelfDelete ? 'deleted_by_user' : 'deleted'
      await fetch(`${base}/${targetPath}`, {
        method: 'PATCH',
        headers: fsHeaders,
        body: JSON.stringify({ fields: { status: toFsValue(delStatus), deletedByUser: toFsValue(isUserSelfDelete), updatedAt: toFsValue(nowIso) } })
      })
      return res.status(200).json({ ok: true })
    }

    if (action === 'report') {
      fetch(`${base}/userReports`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ fields: { reporterUid: toFsValue(user.uid), postId: toFsValue(String(req.body?.postId||'')), commentId: toFsValue(String(req.body?.commentId||'')), reason: toFsValue(String(req.body?.reason||'مخالفة')), status: toFsValue('open'), createdAt: toFsValue(nowIso) } }) }).catch(() => {})
      const { targetType, postId, commentId, reason, note = '' } = req.body || {}
      if (!ALLOWED_REPORT_REASONS.has(reason)) return res.status(400).json({ error: 'سبب البلاغ غير صالح' })
      const targetPath = targetType === 'post' ? `communityPosts/${postId}` : `communityPosts/${postId}/comments/${commentId}`
      const tRes = await fetch(`${base}/${targetPath}`, { headers: fsHeaders })
      if (!tRes.ok) return res.status(404).json({ error: 'العنصر غير موجود' })
      const tDoc = await tRes.json()
      const target = fromFsDoc(tDoc)

      const repId = `rep_${targetType}_${commentId || postId}_${user.uid}`
      const nextCount = (Number(target.reportCount) || 0) + 1
      const nextStatus = nextCount >= 3 ? 'hold' : (target.status || 'active')

      const r = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            {
              currentDocument: { exists: false },
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/communityReports/${repId}`,
                fields: {
                  targetType: toFsValue(targetType),
                  postId: toFsValue(postId),
                  commentId: toFsValue(commentId || ''),
                  targetAuthorUid: toFsValue(target.uid || ''),
                  preview: toFsValue(String(target.title || target.body || '').slice(0, 120)),
                  reason: toFsValue(reason),
                  note: toFsValue(String(note || '').slice(0, 300)),
                  reporterUid: toFsValue(user.uid),
                  status: toFsValue('open'),
                  ts: toFsValue(nowIso)
                }
              }
            },
            {
              currentDocument: { updateTime: tDoc.updateTime },
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/${targetPath}`,
                fields: Object.fromEntries(Object.entries({ ...target, reportCount: nextCount, status: nextStatus }).map(([k, v]) => [k, toFsValue(v)]))
              }
            }
          ]
        })
      })
      if (!r.ok) return res.status(409).json({ error: 'أبلغت عن هذا المحتوى من قبل' })
      return res.status(200).json({ ok: true, autoHidden: nextStatus === 'hold' || nextStatus === 'hidden' })
    }

    // Staff / Admin full control actions
    const staff = await requireStaff(req)
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })

    if (action === 'admin_edit') {
      const { targetType, postId, commentId, title, body } = req.body || {}
      const targetPath = targetType === 'post' ? `communityPosts/${postId}` : `communityPosts/${postId}/comments/${commentId}`
      const fields = { updatedAt: toFsValue(nowIso), editedByAdmin: toFsValue(staff.email) }
      if (targetType === 'post' && title !== undefined) fields.title = toFsValue(String(title).trim().slice(0, 120))
      if (body !== undefined) fields.body = toFsValue(String(body).trim().slice(0, 1500))
      await fetch(`${base}/${targetPath}`, { method: 'PATCH', headers: fsHeaders, body: JSON.stringify({ fields }) })
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_pin_lock') {
      const { postId, pinned, locked } = req.body || {}
      const fields = { updatedAt: toFsValue(nowIso) }
      if (typeof pinned === 'boolean') fields.pinned = toFsValue(pinned)
      if (typeof locked === 'boolean') fields.locked = toFsValue(locked)
      await fetch(`${base}/communityPosts/${encodeURIComponent(postId)}`, { method: 'PATCH', headers: fsHeaders, body: JSON.stringify({ fields }) })
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_update_moderation') {
      const { blockedWords = [], whitelistWords = [], reservedUsernames = DEFAULT_RESERVED_USERNAMES } = req.body || {}
      const cleanBlocked = [...new Set((blockedWords || []).map(w => String(w).trim()).filter(Boolean))].slice(0, 500)
      const cleanWhitelist = [...new Set((whitelistWords || []).map(w => String(w).trim()).filter(Boolean))].slice(0, 300)
      const cleanReserved = [...new Set((reservedUsernames || []).map(w => normalizeUsername(w)).filter(Boolean))].slice(0, 200)
      await fetch(`${base}/settings/moderation`, {
        method: 'PATCH',
        headers: fsHeaders,
        body: JSON.stringify({
          fields: {
            blockedWords: toFsValue(cleanBlocked),
            whitelistWords: toFsValue(cleanWhitelist),
            reservedUsernames: toFsValue(cleanReserved),
            updatedBy: toFsValue(staff.email),
            updatedAt: toFsValue(nowIso)
          }
        })
      })
      return res.status(200).json({ ok: true, blockedWords: cleanBlocked, whitelistWords: cleanWhitelist, reservedUsernames: cleanReserved })
    }

    if (action === 'admin_update_user') {
      const { targetUid, displayName, username, avatarId, frameId, emoteId, points, manualBadges, customTag, nameColor } = req.body || {}
      if (!targetUid) return res.status(400).json({ error: 'targetUid مطلوب' })
      const pRes = await fetch(`${base}/communityProfiles/${encodeURIComponent(targetUid)}`, { headers: fsHeaders })
      const cur = pRes.ok ? fromFsDoc(await pRes.json()) : { uid: targetUid, points: 0, badges: [] }

      const nextUsername = username !== undefined ? normalizeUsername(username) : (cur.username || '')
      const nextName = displayName !== undefined ? String(displayName).trim().slice(0, 40) : (cur.displayName || 'مستخدم')
      const nextAv = avatarId !== undefined ? String(avatarId).trim() : (cur.avatarId || 'av_1')
      const nextPts = points !== undefined ? Math.max(0, Number(points) || 0) : (Number(cur.points) || 0)
      const nextManual = Array.isArray(manualBadges) ? manualBadges : (cur.manualBadges || [])
      const nextTag = customTag !== undefined ? customTag : (cur.customTag || null)
      const nextColor = nameColor !== undefined ? String(nameColor).trim() : (cur.nameColor || '')
      const nextBadges = computeEarnedBadges({ ...cur, points: nextPts, manualBadges: nextManual })

      const writes = []
      if (nextUsername && nextUsername !== cur.username) {
        if (cur.username) writes.push({ delete: `projects/${sa.project_id}/databases/(default)/documents/usernames/${cur.username}` })
        writes.push({
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/usernames/${nextUsername}`,
            fields: { uid: toFsValue(targetUid), updatedAt: toFsValue(nowIso), assignedBy: toFsValue(staff.email) }
          }
        })
      }
      const updated = {
        ...cur,
        uid: targetUid,
        displayName: nextName,
        username: nextUsername,
        avatarId: nextAv,
        points: nextPts,
        manualBadges: nextManual,
        badges: nextBadges,
        customTag: nextTag,
        nameColor: nextColor,
        updatedAt: nowIso
      }
      writes.push({
        update: {
          name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${targetUid}`,
          fields: Object.fromEntries(Object.entries(updated).map(([k, v]) => [k, toFsValue(v)]))
        }
      })
      await fetch(`${base}:commit`, { method: 'POST', headers: fsHeaders, body: JSON.stringify({ writes }) })
      await cascadeAuthorUpdates(base, sa, fsHeaders, targetUid, {
        authorName: nextName,
        authorUsername: nextUsername,
        authorAvatar: nextAv,
        authorNameColor: nextColor,
        authorCustomTag: nextTag
      })
      return res.status(200).json({ ok: true, profile: updated })
    }

    if (action === 'admin_grant_pro') {
      const { targetUid, days = 30 } = req.body || {}
      if (!targetUid) return res.status(400).json({ error: 'targetUid مطلوب' })
      const expIso = new Date(now + Math.max(1, Number(days) || 30) * 86400000).toISOString()
      await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/subscriptions/${targetUid}`,
                fields: {
                  uid: toFsValue(targetUid),
                  tier: toFsValue('pro'),
                  status: toFsValue('active'),
                  packageName: toFsValue('Admin Grant'),
                  expiresAt: toFsValue(expIso),
                  grantedBy: toFsValue(staff.email),
                  updatedAt: toFsValue(nowIso)
                }
              }
            },
            {
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${targetUid}`,
                fields: { isPro: toFsValue(true), updatedAt: toFsValue(nowIso) }
              }
            }
          ]
        })
      })
      return res.status(200).json({ ok: true, expiresAt: expIso })
    }

    if (action === 'admin_dm_user') {
      const { targetUid, targetEmail = '', targetName = '', body } = req.body || {}
      const cleanBody = String(body || '').trim().slice(0, 1000)
      if (!targetUid || !cleanBody) return res.status(400).json({ error: 'targetUid والرسالة مطلوبان' })
      const ticketId = `dm_${now}_${targetUid.slice(0, 6)}`
      await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: `projects/${sa.project_id}/databases/(default)/documents/tickets/${ticketId}`,
                fields: {
                  uid: toFsValue(targetUid),
                  email: toFsValue(targetEmail),
                  name: toFsValue(targetName),
                  serviceId: toFsValue('admin_dm'),
                  serviceName: toFsValue('رسالة من إدارة رفيق'),
                  kind: toFsValue('رسالة من الإدارة'),
                  text: toFsValue(cleanBody),
                  reply: toFsValue(cleanBody),
                  status: toFsValue('answered'),
                  lastBy: toFsValue('staff'),
                  lastReply: toFsValue(cleanBody),
                  unreadUser: toFsValue(true),
                  ts: toFsValue(nowIso),
                  updatedAt: toFsValue(nowIso)
                }
              }
            }
          ]
        })
      })
      return res.status(200).json({ ok: true, ticketId })
    }

    if (action === 'admin_moderate') {
      const { targetType, postId, commentId, status = 'active', reportId } = req.body || {}
      const nextStatus = ALLOWED_MOD_STATUSES.has(status) ? status : 'active'
      const targetPath = targetType === 'post' ? `communityPosts/${postId}` : `communityPosts/${postId}/comments/${commentId}`
      await fetch(`${base}/${targetPath}`, {
        method: 'PATCH',
        headers: fsHeaders,
        body: JSON.stringify({ fields: { status: toFsValue(nextStatus), updatedAt: toFsValue(nowIso) } })
      })
      if (reportId) {
        await fetch(`${base}/communityReports/${encodeURIComponent(reportId)}`, {
          method: 'PATCH',
          headers: fsHeaders,
          body: JSON.stringify({ fields: { status: toFsValue('resolved'), resolvedBy: toFsValue(staff.email), resolvedAt: toFsValue(nowIso) } })
        })
      }
      return res.status(200).json({ ok: true })
    }

    if (action === 'admin_ban') {
      const { targetUid, mode = 'ban', reason = '' } = req.body || {}
      if (!targetUid) return res.status(400).json({ error: 'targetUid مطلوب' })
      const fields = {
        banned: toFsValue(mode === 'ban'),
        mutedUntil: toFsValue(
          mode === 'mute_24h' ? new Date(now + 86400000).toISOString()
            : mode === 'mute_7d' ? new Date(now + 7 * 86400000).toISOString()
              : ''
        ),
        banReason: toFsValue(mode === 'unban' ? '' : String(reason || '').slice(0, 200)),
        moderatedBy: toFsValue(staff.email),
        updatedAt: toFsValue(nowIso)
      }
      await fetch(`${base}/communityProfiles/${encodeURIComponent(targetUid)}`, {
        method: 'PATCH',
        headers: fsHeaders,
        body: JSON.stringify({ fields })
      })
      return res.status(200).json({ ok: true })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    return res.status(500).json({ error: e.message || 'Server error' })
  }
}
