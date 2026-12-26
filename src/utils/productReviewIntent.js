// A request for human review, not the authoritative product classification.
export const PRODUCT_REVIEW_INTENTS = Object.freeze({
  boycott_review: { ar: 'مراجعة المقاطعة', en: 'Review for boycott' },
  alternative: { ar: 'اقتراح بديل', en: 'Suggest an alternative' },
  unsure: { ar: 'مش متأكد', en: 'Not sure' },
})
export const ALTERNATIVE_TO_MAX = 120

export function productReviewIntentProblem(intent, alternativeTo = '') {
  if (intent == null) return typeof alternativeTo === 'string' && !alternativeTo.trim() ? '' : 'اختار نوع مراجعة المنتج'
  if (typeof intent !== 'string' || !Object.hasOwn(PRODUCT_REVIEW_INTENTS, intent)) return 'اختار نوع مراجعة المنتج'
  if (intent === 'alternative' && (typeof alternativeTo !== 'string' || alternativeTo.trim().length < 2 || alternativeTo.trim().length > ALTERNATIVE_TO_MAX)) {
    return 'اكتب اسم المنتج اللي البديل مقترح ليه'
  }
  return ''
}
export function productReviewIntentNote(intent, alternativeTo = '') {
  if (intent == null || productReviewIntentProblem(intent, alternativeTo)) return ''
  return 'طلب المستخدم للمراجعة: ' + PRODUCT_REVIEW_INTENTS[intent].ar +
    (intent === 'alternative' ? ' — بديل عن: ' + alternativeTo.trim() : '')
}
