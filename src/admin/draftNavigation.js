// Shared, cancelable navigation boundary for mounted admin editors.
export const ADMIN_DRAFT_NAVIGATION = 'rafeeq:admin-draft-navigation'
export function allowAdminNavigation(target = window) {
  return target.dispatchEvent(new Event(ADMIN_DRAFT_NAVIGATION, { cancelable: true }))
}
// The second flag is «a save is in flight», and only that. A screen that is still fetching its data is not saving
// anything, and arming this guard for a fetch made a tab click inside the first second of a load raise a save alert
// over work that did not exist. Loading stays out of this boundary.
export function attachAdminDraftProtection(target, { dirty, saving, confirm, alert, lang = 'ar' }) {
  if (!dirty && !saving) return () => {}
  const navigate = event => {
    if (saving) {
      event.preventDefault()
      alert(lang === 'en' ? 'A save is in progress. Wait for its result before leaving this section.' : 'في عملية حفظ شغالة. استنى نتيجتها قبل مغادرة القسم.')
    } else if (!confirm(lang === 'en' ? 'You have a draft that has not been published yet.\nOK = leave it and go.\nCancel = go back to the tab with the draft as it is.' : 'عندك مسودة لسه ما اتنشرتش.\n«موافق» = سيبها وروح.\n«إلغاء» = ارجع للتاب والمسودة زي ما هي.')) event.preventDefault()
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
