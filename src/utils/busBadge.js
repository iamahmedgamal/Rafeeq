// A badge is a promise that the number on it is one the ministry published, so a rider can look for
// that number on a bus. The Giza document tables number their rows inside each table, 1 to 80, and
// that index is a key, not a line number: printing it as a badge turns an ordinal we generated into
// something that reads like a published line. So a row whose badge is not a published number prints
// what it is instead, and the ordinal stays on the row as a stable key that never reaches the screen.
// A document row that does carry a published number sets `publishedNumber` and keeps it.
export function busBadge(row) {
  if (!row) return ''
  if (row.publishedNumber === true) return String(row.no ?? '')
  if (String(row.id || '').startsWith('gizadoc_')) return String(row.type || 'نقل جماعي')
  return String(row.no ?? '')
}

// Whether the badge is a published line number at all. Used by the gate so a new document import
// cannot quietly start printing its row index again.
export function badgeIsPublishedNumber(row) {
  if (!row) return false
  if (row.publishedNumber === true) return true
  return !String(row.id || '').startsWith('gizadoc_')
}

// What the badge shows now that the operator is printed beside it. Many catalog rows carry the
// operator's own name in front of the number ("هيئة النقل العام //69"), and printing it inside the
// badge as well as beside it puts the same words twice on one card and wraps the badge over four
// lines. So the badge drops a leading operator name that matches the row's own type label, and keeps
// everything else exactly as the catalog holds it: a qualifier like "خدمة" or a slash form is part of
// the number and stays, because two lines that differ only there must not start looking identical.
// A badge that is not a published number keeps exactly what it printed before.
const operatorLabel = (type) => String(type || '')
  .replace(/\s*\([^)]*\)\s*/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

export function busBadgeNumber(row) {
  const badge = busBadge(row)
  if (!badgeIsPublishedNumber(row)) return badge
  const label = operatorLabel(row?.type)
  if (!label || !String(badge).startsWith(label)) return badge
  const rest = String(badge).slice(label.length).replace(/^[\s:،-]+/u, '').trim()
  // What is left has to be a number of some form. A badge that was a name keeps its name.
  return /\d/.test(rest) ? rest : badge
}
