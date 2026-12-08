// The health card printed the number of warning rows: it counted one place once per service and put the word
// «تحذير» on values nobody publishes. A reader saw 722 and read 722 defects. This summarises the same validator
// output the way a person reads it — how many distinct things are missing a value, of what kind, and that a
// documented omission is not an error.
import { HOURS_UNPUBLISHED } from '../utils/placeHours.js'

const MISSING_HOURS = /^Missing hours for "([^"]+)" in (.+)$/
const SCHOOL_COORDS = /^School coordinates explicitly unavailable: "([^"]+)"$/

export const WARNING_GROUPS = [
  { key: 'hours', label: 'أماكن مالهاش مواعيد منشورة رسميًا' },
  { key: 'schoolCoordinates', label: 'مدارس إحداثياتها مش متاحة بشكل موثّق' },
  { key: 'other', label: 'تحذيرات هيكلية تانية' }
]

export function summarizeDataWarnings(quality = {}) {
  const rows = []
  for (const family of ['places', 'schools', 'services', 'transit']) {
    for (const message of (quality?.[family]?.warnings || [])) rows.push({ family, message })
  }
  const seen = { hours: new Set(), schoolCoordinates: new Set(), other: new Set() }
  const counts = { hours: 0, schoolCoordinates: 0, other: 0 }
  for (const { message } of rows) {
    const hours = String(message).match(MISSING_HOURS)
    if (hours) { seen.hours.add(hours[1]); counts.hours++; continue }
    const school = String(message).match(SCHOOL_COORDS)
    if (school) { seen.schoolCoordinates.add(school[1]); counts.schoolCoordinates++; continue }
    seen.other.add(message); counts.other++
  }
  const groups = WARNING_GROUPS
    .map(group => ({ ...group, distinct: seen[group.key].size, rows: counts[group.key] }))
    .filter(group => group.distinct > 0)
  const distinct = groups.reduce((total, group) => total + group.distinct, 0)
  return {
    rows: rows.length,
    distinct,
    // One place appears once per service it belongs to, so the row count is larger than the number of places.
    repeatedRows: rows.length - distinct,
    omissions: true,
    groups
  }
}

// The sentence the card shows. It names the distinct number first, then what it is counting.
export function dataWarningSentence(summary) {
  if (!summary || !summary.distinct) return ''
  const parts = summary.groups.map(group => `${group.distinct} ${group.label}`).join('، و')
  return `${summary.distinct} قيمة مش منشورة رسميًا في بيانات التطبيق — دي مش أخطاء، دي حاجات الجهة الرسمية نفسها مش بتنشرها: ${parts}.`
}

// A place that records «غير معلنة في مصدر رسمي» is not a warning any more: the row says so itself, and the validator
// has nothing to add. The owner still needs the number, so the card counts it from the data: one place is one place
// even when two services share it. A user never sees this line; the sentence in the office sheet is for them.
export function recordedAbsences(placesByService = {}) {
  const seen = new Set()
  for (const list of Object.values(placesByService)) {
    if (!Array.isArray(list)) continue
    for (const place of list) {
      if (String(place?.hours || '').trim() === HOURS_UNPUBLISHED) seen.add(place?.id || place?.name)
    }
  }
  return seen.size
}
