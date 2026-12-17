import { adminText } from './adminI18n.js'

// The panel used to read a whole collection to draw one screen: 1,000 users for a table that shows a page, plus 300
// profiles and 300 subscriptions behind it. A screen shows a page, so the panel reads a page; "more" is a second read
// with a cursor, not a bigger first read. The numbers on the screen still come from count() aggregations, which cost
// about one read per 1,000 documents.
export const PAGE_SIZE = 50

// The support desk opens its ticket list on one page too. It used to open on 300 tickets behind a live listener, 301
// documents read to draw a list the reader scrolls from the top, while the older batches under it were already 100.
// One page, the same size as those batches, held here so the screen and the pagination test read the same number.
export const DESK_PAGE = 100

// Switching tabs used to re-read every source every time. A page read in the last five minutes is still the page:
// the screen says when it was read, and «تحديث» reads again on demand.
export const FRESH_MS = 5 * 60 * 1000

export function isFresh(at, now = Date.now()) {
  return Number.isFinite(at) && at > 0 && now - at >= 0 && now - at < FRESH_MS
}

// The sources the «المستخدمون» screen draws from, in the order they are read.
export const PAGE_SOURCES = ['users', 'profiles', 'subs']

// Search over a page is search over that page. Saying so is the difference between a narrow result and a false one.
export const PAGE_SEARCH_NOTE = 'البحث في المحمّل بس'

// «محمّل 50 من أصل 426 · فيه المزيد». The loaded count and the server total are two different numbers and both are
// named. A total the server has not answered yet prints as unknown, never as zero.
export function pageFootParts({ loaded, total, hasMore, done } = {}, lang = 'ar') {
  const have = Number.isFinite(loaded) ? loaded : 0
  // «من أصل مش معروف» is a sentence where a number should be, and reads as a number that is nothing. When the
  // counter has not answered, the loaded count stands alone and the missing total is named as missing.
  const count = Number.isFinite(total) ? adminText(lang, 'محمّل {have} من أصل {total}', { have, total }) : adminText(lang, 'محمّل {have} · الإجمالي مش متاح دلوقتي', { have })
  const state = hasMore && !done ? adminText(lang, 'فيه المزيد') : done ? adminText(lang, 'خلص') : ''
  return { count, state }
}

// The same line as one string, for tests and for anywhere that cannot lay out parts. On a phone the parts are
// rendered as separate no-wrap spans, so «خلص» never lands alone on a line of its own.
export function pageFootText(foot = {}, lang = 'ar') {
  const { count, state } = pageFootParts(foot, lang)
  return state ? `${count} · ${state}` : count
}

// A count aggregation that comes back smaller than the rows already on screen is a contradiction, not a rounding.
// Saying it is better than printing whichever number arrived last and letting the screen argue with itself.
export function countContradiction({ loaded, total } = {}) {
  return Number.isFinite(total) && Number.isFinite(loaded) && total < loaded
}

// A second page must not duplicate a row that arrived on the first one.
export function mergePage(existing, page, keyOf = row => row?.uid || row?.id) {
  const seen = new Set((existing || []).map(keyOf))
  const rows = [...(existing || [])]
  for (const row of page || []) {
    if (!row) continue
    const key = keyOf(row)
    if (key != null && seen.has(key)) continue
    if (key != null) seen.add(key)
    rows.push(row)
  }
  return rows
}

// «آخر قراءة 07:31». A cache that hides its age is the problem; the cache itself is fine.
export function lastReadText(at, lang = 'ar') {
  if (!Number.isFinite(at) || at <= 0) return adminText(lang, 'لسه ما اتقرأش')
  const d = new Date(at)
  return adminText(lang, 'آخر قراءة {time}', { time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` })
}


// A single account may have several payments or assistant events.
export function mergeSourcePage(source, existing, page) {
  return source === 'payments' || source === 'ai'
    ? mergePage(existing, page, row => row?.id)
    : mergePage(existing, page)
}
