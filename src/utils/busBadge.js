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
