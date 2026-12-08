import crypto from 'node:crypto'
import { fromFsDoc, partialUpdateWrite, toFsDoc } from './_firebaseAdmin.js'
import { EDIT_REVIEW_WARNING } from './_filterReview.js'

export const postEditReviewId = (postId, uid) => 'review_edit_' + crypto.createHash('sha256').update(postId + '|' + uid).digest('hex').slice(0, 40)

export async function prepareOwnPostEdit({ base, headers, root, postId, postRaw, post, user, staffEdit = false, candidate, matchedWord, flagged, nowIso, now, fetcher = fetch }) {
  const fail = (status, error) => ({ status, body: { error } })
  const reviewId = postEditReviewId(postId, user.uid)
  const reviewResponse = await fetcher(`${base}/communityModerationLogs/${reviewId}`, { headers })
  if (!reviewResponse.ok && reviewResponse.status !== 404) return fail(503, 'تعذر تأكيد طلبات التعديل السابقة. مفيش تغيير اتحفظ.')
  const reviewRaw = reviewResponse.ok ? await reviewResponse.json() : null, previousReview = reviewRaw ? fromFsDoc(reviewRaw) : null
  if (previousReview && (previousReview.operation !== 'edit_post' || previousReview.postId !== postId || previousReview.requestedByUid !== user.uid)) return fail(409, 'تعذر تأكيد صاحب طلب التعديل السابق.')
  const audit = data => ({ currentDocument: { exists: false }, update: { name: `${root}/auditLog/${crypto.randomUUID()}`, fields: { ...toFsDoc({ by: user.email || user.uid, requestedByUid: user.uid, targetPath: `communityPosts/${postId}`, ...data }), ts: { timestampValue: nowIso } } } })
  const writes = []
  if (flagged) {
    if (previousReview?.status === 'pending' && previousReview.baseUpdateTime === postRaw.updateTime && previousReview.fullText === candidate.body && previousReview.title === candidate.title && previousReview.tag === candidate.tag) return { status: 202, body: { ok: true, reviewRequired: true, reviewId, message: EDIT_REVIEW_WARNING } }
    const rateId = `edit_review_${user.uid}`, rateResponse = await fetcher(`${base}/rateLimits/${rateId}`, { headers })
    if (!rateResponse.ok && rateResponse.status !== 404) return fail(503, 'تعذر تأكيد مهلة إرسال التعديل. جرّب تاني.')
    const rateRaw = rateResponse.ok ? await rateResponse.json() : null, rate = rateRaw ? fromFsDoc(rateRaw) : null
    if (rate && now - Number(rate.lastAttemptMs || 0) < 4000) return fail(429, 'انتظر 4 ثواني قبل تحديث طلب المراجعة.')
    const record = { source: 'automatic_filter', operation: 'edit_post', status: 'pending', targetType: 'post', type: 'post', postId, uid: post.uid, requestedByUid: user.uid, email: user.email || '', matchedWord, title: candidate.title, fullText: candidate.body, tag: candidate.tag, originalTitle: post.title || '', originalBody: post.body || '', originalTag: post.tag || 'question', baseUpdateTime: postRaw.updateTime, ts: nowIso }
    writes.push({ currentDocument: rateRaw?.updateTime ? { updateTime: rateRaw.updateTime } : { exists: false }, update: { name: `${root}/rateLimits/${rateId}`, fields: toFsDoc({ uid: user.uid, lastAttemptMs: now, updatedAt: nowIso }) } })
    writes.push({ currentDocument: reviewRaw?.updateTime ? { updateTime: reviewRaw.updateTime } : { exists: false }, update: { name: `${root}/communityModerationLogs/${reviewId}`, fields: toFsDoc(record) } })
    writes.push(audit({ action: 'stage_post_edit_review', reviewId, previousTitle: post.title || '', previousBody: post.body || '', replacementTitle: candidate.title, replacementBody: candidate.body, previousReview: previousReview || null }))
  } else {
    writes.push(partialUpdateWrite(`${root}/communityPosts/${postId}`, { ...candidate, editedAt: nowIso, updatedAt: nowIso, editedByAdmin: !!staffEdit }, { updateTime: postRaw.updateTime }))
    if (previousReview?.status === 'pending') writes.push(partialUpdateWrite(`${root}/communityModerationLogs/${reviewId}`, { status: 'superseded', supersededAt: nowIso, supersededByUid: user.uid }, { updateTime: reviewRaw.updateTime }))
    writes.push(audit({ action: 'edit_own_post', previousTitle: post.title || '', previousBody: post.body || '', replacementTitle: candidate.title, replacementBody: candidate.body, supersededReviewId: previousReview?.status === 'pending' ? reviewId : '' }))
  }
  const response = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  if (!response.ok) return fail(409, 'النسخة أو طلب المراجعة اتغير، أو تعذر حفظ السجل. مفيش تغيير جزئي اتحفظ. حدّث وحاول تاني.')
  return flagged ? { status: 202, body: { ok: true, reviewRequired: true, reviewId, message: EDIT_REVIEW_WARNING } } : { status: 200, body: { ok: true, ...candidate, editedAt: nowIso, supersededReview: previousReview?.status === 'pending' } }
}
