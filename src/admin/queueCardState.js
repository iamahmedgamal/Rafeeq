import { adminText } from './adminI18n.js'
// The queue card asks how many sections have work waiting. That number is only known once every queue has been
// read: one section read out of six is not "no section is waiting", it is an unknown, and a zero under the label
// reads as the reassuring answer. So the card takes its value and its line from here, and a partial read is the
// unread shape with the count of what was actually read, never a number standing in for the rest.
export const QUEUE_CARD_UNREAD = 'لسه ما اتقرأش'
export const QUEUE_CARD_PARTIAL = 'لسه ما اتحمّلش'

export function queueCardState({ queueTotal = 0, measured = 0, needs = 0 } = {}, lang = 'ar') {
  const total = Number(queueTotal) || 0
  const read = Number(measured) || 0
  const waiting = Number(needs) || 0
  if (!total || !read) return { value: adminText(lang, QUEUE_CARD_UNREAD), foot: '' }
  if (read < total) return { value: adminText(lang, QUEUE_CARD_PARTIAL), foot: adminText(lang, 'اتراجع {read} من {total} أقسام، والباقي لسه ما اتقرأش', { read, total }) }
  return { value: waiting, foot: adminText(lang, 'اتراجع {read} من {total} أقسام', { read, total }) }
}
