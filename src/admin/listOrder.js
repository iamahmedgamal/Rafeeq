// Page-level ordering for admin tables.
// The rows are already read from the server in a fixed order; this sorts only the page that is in hand, in the
// browser. Nothing here changes the query, the cursor or an index, so the order covers the loaded page and the
// line under the table says exactly that.
export const PRIORITY_ORDER = 'الترتيب: المستني الأول'
export const ATTENTION_ORDER = 'الترتيب: المحتاج انتباه الأول'

// A row with no known status keeps its server position after the ranked ones: an unknown status is not a reason to
// drop the row or to invent a rank for it.
const UNRANKED = Number.MAX_SAFE_INTEGER

export const priorityRank = (status, ranks = {}) => {
  const key = String(status || '').toLowerCase()
  return Object.prototype.hasOwnProperty.call(ranks, key) ? ranks[key] : UNRANKED
}

// Stable: equal ranks keep the order the server returned.
export const orderByPriority = (rows, { statusOf = row => row && row.status, ranks = {} } = {}) =>
  (rows || [])
    .map((row, index) => ({ row, index, rank: priorityRank(statusOf(row), ranks) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(item => item.row)

// Every number here has a source: the page number is the one the screen is on, the row count is how many rows this
// page actually holds, and «فيه المزيد» is the server cursor saying there is another page.
export const orderLine = ({ label = PRIORITY_ORDER, page, count, more, lang = 'ar' }) =>
  lang === 'en'
    ? `${label === ATTENTION_ORDER ? 'Order: needs attention first' : 'Order: waiting first'} · Page ${page} · ${count} rows · ${more ? 'more available' : 'last page'}`
    : `${label} · صفحة ${page} · ${count} صف · ${more ? 'فيه المزيد' : 'آخر صفحة'}`
