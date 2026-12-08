// Editing your own community post: free for 15 minutes after publishing, Pro any time (staff are handled separately).
export const POST_EDIT_FREE_MINUTES = 15
const toMs = value => {
  if (!value) return NaN
  if (typeof value.toDate === 'function') return value.toDate().getTime()
  if (typeof value.seconds === 'number') return value.seconds * 1000
  return new Date(value).getTime()
}
export function postEditAllowed(createdAt, isPro, now = Date.now()) {
  if (isPro) return true
  const created = toMs(createdAt)
  if (!Number.isFinite(created)) return false
  const age = now - created
  return age >= -60000 && age <= POST_EDIT_FREE_MINUTES * 60000
}
export const POST_EDIT_LOCKED_MESSAGE = 'التعديل مجاني لأول 15 دقيقة بعد النشر. بعد كده التعديل لمشتركي رفيق برو.'
