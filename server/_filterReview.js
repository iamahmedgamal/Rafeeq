import {filterReviewSnapshot} from '../src/admin/filterReviewSnapshot.js'
import crypto from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite, toFsDoc } from './_firebaseAdmin.js'

export const FILTER_REVIEW_WARNING = 'النص اتحفظ للمراجعة بسبب تشابه لفظي محتمل، ومش منشور دلوقتي. مفيش مخالفة مؤكدة أو حظر تلقائي. تجنّب توجيه الإهانة.'
export const EDIT_REVIEW_WARNING = 'التعديل اتحفظ للمراجعة بسبب تشابه لفظي محتمل. النسخة المنشورة ما اتغيرتش، ومفيش مخالفة مؤكدة أو حظر تلقائي.'

export function filterReviewWrite(root, { id, type, postId, commentId = '', uid, email, matchedWord, text, title = '', nowIso }) {
  return { currentDocument: { exists: false }, update: { name: `${root}/communityModerationLogs/${id}`, fields: toFsDoc({ source: 'automatic_filter', status: 'pending', targetType: type, type, postId, commentId, uid, email, matchedWord, title, fullText: text, preview: (title + ' ' + text).trim().slice(0, 140), ts: nowIso }) } }
}

export async function resolveFilterReview({ base, headers, root, actor, reviewId, decision, expectedReview, nowIso, fetcher = fetch }) {
  const fail = (status, error) => ({ status, body: { error } })
  if (!isSafeId(reviewId) || !['approve', 'reject'].includes(decision)) return fail(400, 'قرار المراجعة غير صالح.')
  const rr = await fetcher(`${base}/communityModerationLogs/${reviewId}`, { headers })
  if (!rr.ok) return fail(rr.status === 404 ? 404 : 503, 'تعذر تأكيد طلب المراجعة.')
  const raw = await rr.json(), review = fromFsDoc(raw)
  if (review.source !== 'automatic_filter' || review.status !== 'pending' || !isSafeId(review.postId) || !isSafeId(review.uid) || !['post', 'comment'].includes(review.targetType) || (review.targetType === 'comment' && !isSafeId(review.commentId)) || (review.operation && review.operation !== 'edit_post')) return fail(409, 'طلب المراجعة مش معلق أو بياناته محتاجة مراجعة.')
  if(expectedReview!==undefined&&JSON.stringify(filterReviewSnapshot(review))!==JSON.stringify(filterReviewSnapshot(expectedReview)))return fail(409,'طلب المراجعة اتغيّر بعد القراءة. حدّث وراجع النص الحالي قبل القرار.')
  const editing = review.operation === 'edit_post'
  if (editing && review.targetType !== 'post') return fail(409, 'نوع التعديل المقترح غير صالح.')
  const path = `communityPosts/${review.postId}` + (review.targetType === 'comment' ? `/comments/${review.commentId}` : '')
  const tr = await fetcher(`${base}/${path}`, { headers })
  if (!tr.ok && tr.status !== 404) return fail(503, 'تعذر تأكيد النسخة الحالية. مفيش تغيير اتحفظ.')
  const targetRaw = tr.ok ? await tr.json() : null, target = targetRaw ? fromFsDoc(targetRaw) : null
  const heldMatches = target?.status === 'hold' && target.uid === review.uid && target.body === review.fullText && (review.targetType !== 'post' || (target.title || '') === (review.title || ''))
  const writes = []
  let targetUnchanged = true

  if (decision === 'approve') {
    if (editing) {
      if (!target || target.status !== 'active' || target.uid !== review.uid || targetRaw.updateTime !== review.baseUpdateTime || target.body !== review.originalBody || (target.title || '') !== (review.originalTitle || '')) return fail(409, 'النسخة المنشورة اتغيرت أو اتحذفت. التعديل القديم مش هيتطبق عليها. ممكن تقفل الطلب من غير تغيير المنشور.')
      if (typeof review.fullText !== 'string' || review.fullText.trim().length < 4 || review.fullText.length > 1500 || typeof review.title !== 'string' || review.title.length > 120 || !/^[a-z0-9_-]{2,32}$/i.test(review.tag || '')) return fail(409, 'بيانات التعديل المقترح غير صالحة.')
      writes.push(partialUpdateWrite(`${root}/${path}`, { title: review.title, body: review.fullText, tag: review.tag, editedAt: nowIso, updatedAt: nowIso, editedByAdmin: true }, { updateTime: targetRaw.updateTime }))
    } else {
      if (!heldMatches) return fail(409, 'حالة المحتوى أو نصه اتغير. مش هيتنشر تلقائياً، وممكن تقفل الطلب من غير تغيير المحتوى.')
      if (review.targetType === 'comment') {
        const pr = await fetcher(`${base}/communityPosts/${review.postId}`, { headers })
        if (!pr.ok) return fail(pr.status === 404 ? 409 : 503, 'المنشور الأصلي غير متاح.')
        const parentRaw = await pr.json(), parent = fromFsDoc(parentRaw)
        if (parent.status !== 'active') return fail(409, 'لازم المنشور الأصلي يكون متاح قبل نشر التعليق.')
        if (target.parentCommentId) {
          const parentPath = `communityPosts/${review.postId}/comments/${encodeURIComponent(target.parentCommentId)}`, pcr = await fetcher(`${base}/${parentPath}`, { headers })
          if (!pcr.ok) return fail(pcr.status === 404 ? 409 : 503, 'التعليق الأصلي غير متاح للردود.')
          const parentCommentRaw = await pcr.json()
          if (fromFsDoc(parentCommentRaw).status !== 'active') return fail(409, 'التعليق الأصلي غير متاح للردود.')
          writes.push(partialUpdateWrite(`${root}/${parentPath}`, { status: 'active' }, { updateTime: parentCommentRaw.updateTime }))
        }
        writes.push(partialUpdateWrite(`${root}/communityPosts/${review.postId}`, { commentsCount: (Number(parent.commentsCount) || 0) + 1 }, { updateTime: parentRaw.updateTime }))
      }
      const profileResponse = await fetcher(`${base}/communityProfiles/${encodeURIComponent(review.uid)}`, { headers })
      if (profileResponse.ok) {
        const profileRaw = await profileResponse.json(), profile = fromFsDoc(profileRaw), field = review.targetType === 'post' ? 'postsCount' : 'commentsCount'
        writes.push(partialUpdateWrite(`${root}/communityProfiles/${review.uid}`, { [field]: (Number(profile[field]) || 0) + 1 }, { updateTime: profileRaw.updateTime }))
      } else if (profileResponse.status !== 404) return fail(503, 'تعذر تأكيد حساب صاحب النص.')
      writes.push(partialUpdateWrite(`${root}/${path}`, { status: 'active', reviewedAt: nowIso, reviewedByAdmin: true }, { updateTime: targetRaw.updateTime }))
    }
    targetUnchanged = false
  } else if (!editing && heldMatches) {
    writes.push(partialUpdateWrite(`${root}/${path}`, { status: 'hidden', reviewedAt: nowIso, reviewedByAdmin: true }, { updateTime: targetRaw.updateTime }))
    targetUnchanged = false
  }
  // Rejecting a stale/deleted candidate closes the private request only. Never restore or hide a changed public document.
  writes.push(partialUpdateWrite(`${root}/communityModerationLogs/${reviewId}`, { status: decision === 'approve' ? 'approved' : 'rejected', reviewedBy: actor.email, reviewedAt: nowIso, targetUnchanged }, { updateTime: raw.updateTime }))
  writes.push({ currentDocument: { exists: false }, update: { name: `${root}/auditLog/${crypto.randomUUID()}`, fields: { ...toFsDoc({ by: actor.email, action: 'review_filtered_content', operation: editing ? 'edit_post' : 'new_submission', reviewId, decision, targetPath: path, targetUnchanged, requestedByUid: review.requestedByUid || review.uid, previousTitle: target?.title || '', previousBody: target?.body || '', replacementTitle: decision === 'approve' ? review.title || '' : '', replacementBody: decision === 'approve' ? review.fullText : '' }), ts: { timestampValue: nowIso } } } })
  const result = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  return result.ok ? { status: 200, body: { ok: true, targetUnchanged } } : fail(409, 'المراجعة ما اتحفظتش. ممكن حالة المحتوى اتغيرت، حدّث وجرب تاني.')
}
