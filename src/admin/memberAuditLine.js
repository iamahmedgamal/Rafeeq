import {auditActionLabel} from '../utils/auditLabels.js'

// The label when the log has one, the raw action id when it does not. A row with an unknown action is still shown: a
// log that hides the rows it cannot name reads as a complete log and is not one (owner's decision, 23 Dec 2026).
export const memberAuditLine = (row, at) => {
  const action = String(row?.action || '').trim()
  if (!action) return at('من غير إجراء مسجّل')
  const label = auditActionLabel(action)
  return label === action || label.startsWith('عملية غير معروفة:') ? action : label
}

// A row's moment, split so the screen cannot reorder it: the bidi algorithm turns «23 ديسمبر 2026، 1:42 م» into
// «ديسمبر 23 م 1:42، 2026» in an RTL paragraph, which reads as neither language. The date and the clock are separate
// pieces, the clock is Latin digits and always with its ص/م, and the zone is Cairo whatever the device is: an
// operations log is read against Cairo time, not against the reader's laptop.
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const memberAuditStamp = (value, { lang = 'ar', timeZone = 'Africa/Cairo' } = {}) => {
  const date = value instanceof Date ? value : value?.toDate ? value.toDate() : new Date(value)
  if (!date || !Number.isFinite(date.getTime())) return { date: '', time: '', period: '' }
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'numeric', year: 'numeric' })
    .formatToParts(date).map(part => [part.type, part.value]))
  const months = lang === 'en' ? EN_MONTHS : AR_MONTHS
  const clock = Object.fromEntries(new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true })
    .formatToParts(date).map(part => [part.type, part.value]))
  return {
    date: `${parts.day} ${months[Number(parts.month) - 1]} ${parts.year}`,
    time: `${clock.hour}:${clock.minute}`,
    period: lang === 'en' ? (/PM/i.test(clock.dayPeriod || '') ? 'PM' : 'AM') : (/^م/.test(clock.dayPeriod || '') ? 'م' : 'ص')
  }
}
