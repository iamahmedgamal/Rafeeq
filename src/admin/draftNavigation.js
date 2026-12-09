// Shared, cancelable navigation boundary for mounted admin editors.
export const ADMIN_DRAFT_NAVIGATION = 'rafeeq:admin-draft-navigation'
export function allowAdminNavigation(target = window) {
  return target.dispatchEvent(new Event(ADMIN_DRAFT_NAVIGATION, { cancelable: true }))
}
export function attachAdminDraftProtection(target, { dirty, busy, confirm, alert }) {
  if (!dirty && !busy) return () => {}
  const navigate = event => {
    if (busy) {
      event.preventDefault()
      alert('في عملية حفظ شغالة. استنى نتيجتها قبل مغادرة القسم.')
    } else if (!confirm('عندك مسودة لسه ما اتنشرتش.\n«موافق» = سيبها وروح.\n«إلغاء» = ارجع للتاب والمسودة زي ما هي.')) event.preventDefault()
  }
  const unload = event => { event.preventDefault(); event.returnValue = '' }
  target.addEventListener(ADMIN_DRAFT_NAVIGATION, navigate)
  target.addEventListener('beforeunload', unload)
  return () => {
    target.removeEventListener(ADMIN_DRAFT_NAVIGATION, navigate)
    target.removeEventListener('beforeunload', unload)
  }
}
export function adminHistoryIndex(state) {
  return Number.isSafeInteger(state?.rfqAdminIndex) ? state.rfqAdminIndex : 0
}
export function adminHistoryRollback(accepted, incoming) {
  const delta = adminHistoryIndex(accepted) - adminHistoryIndex(incoming)
  return delta || 1
}
