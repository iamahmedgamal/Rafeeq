import { proTravelText } from './proTravelI18n.js'

// What the member is told when the receipt they just uploaded is one the server already has.
//
// "Already on file, follow its status" is true for a request that is still waiting. It is not the whole
// truth for one that is already settled: the member reads a calm line and waits for a review that already
// happened and ended without Pro. So the answer carries the earlier request's status, and a settled
// receipt says what happened to it, with the next step in the same line. Each status keeps its own word:
// a refused payment was not cancelled, and a refunded one was not refused.

export const PROOF_ALREADY_ON_FILE = requestId => `الطلب (${requestId}) متسجل بالفعل. تابع حالته من طلباتي.`

export const PROOF_ALREADY_REJECTED = 'الإيصال ده اتقدّم قبل كده والطلب اترفض — ارفع إيصال جديد أو كلّم الدعم.'

export const PROOF_ALREADY_CANCELLED = 'الإيصال ده اتقدّم قبل كده والطلب اتلغى — ارفع إيصال جديد أو كلّم الدعم.'

export const PROOF_ALREADY_FAILED = 'الإيصال ده اتقدّم قبل كده والطلب فشل — ارفع إيصال جديد أو كلّم الدعم.'

export const PROOF_ALREADY_REFUNDED = 'الإيصال ده اتقدّم قبل كده والطلب اترجع مبلغه — لو لسه عايز Pro ارفع إيصال جديد.'

const SETTLED = {
  rejected: PROOF_ALREADY_REJECTED,
  cancelled: PROOF_ALREADY_CANCELLED,
  failed: PROOF_ALREADY_FAILED,
  refunded: PROOF_ALREADY_REFUNDED
}

export function duplicateProofText({ requestId = '', previousStatus = '', lang = 'ar' } = {}) {
  const ar = SETTLED[previousStatus] || PROOF_ALREADY_ON_FILE(requestId)
  if (lang !== 'en') return ar
  return SETTLED[previousStatus] ? proTravelText(lang, ar) : proTravelText(lang, 'الطلب ({requestId}) متسجل بالفعل. تابع حالته من طلباتي.', { requestId })
}
