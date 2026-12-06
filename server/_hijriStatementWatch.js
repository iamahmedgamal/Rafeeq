// Watches Dar al-Ifta for the night's month announcement, on our side, once per night that could start a month.
//
// The app never touches dar-alifta.org: one watcher reads the authority, and every phone reads the small
// published document instead. The statement appears after maghrib on the sighting night, so the watcher looks
// only inside that window, at most once every twenty minutes, and it reads two pages at most per look: the
// listing, and any article id newer than the last one it saw. Nothing else about the site is touched — no
// search, no sitemap, no query strings (robots.txt disallows them and the WAF is watching).
//
// Two things it must never do: write a date it did not read (the parser returns null and nothing is written),
// and go quiet when a night passes without a statement. The second is what missedNight() is for.
import { fetchPublicPage } from './_publicPage.js'
import { parseAnnouncement } from '../src/utils/darAlIftaStatement.js'
import { monthRow, mergeMonthRows } from '../src/utils/hijriMonths.js'

export const LISTING_URL = 'https://www.dar-alifta.org/ar/articles'
export const MIN_GAP_MS = 20 * 60 * 1000
export const MAX_PROBES = 2
// The sighting night runs from just after maghrib to a little after midnight, Cairo time.
const WINDOW_OPEN = [17, 30]
const WINDOW_CLOSE = [2, 0]
const DAY = 86400000

function cairoParts(ms) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(ms))
  const pick = type => Number((parts.find(part => part.type === type) || {}).value)
  return { y: pick('year'), m: pick('month'), d: pick('day'), hh: pick('hour'), mm: pick('minute') }
}

// Wall-clock in Cairo to an instant. Two passes settle the DST offset without a timezone library.
export function cairoMs(y, m, d, hh, mm) {
  const wanted = Date.UTC(y, m - 1, d, hh, mm)
  let guess = wanted
  for (let pass = 0; pass < 2; pass++) {
    const p = cairoParts(guess)
    guess += wanted - Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm)
  }
  return guess
}

export function addDays(key, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''))
  if (!m) return ''
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + days * DAY
  return new Date(t).toISOString().slice(0, 10)
}

// The month the next statement would open: the one after the newest row we hold, starting 29 or 30 days
// after that row's first day. Both candidate days are kept because which one it is is exactly what the
// statement decides.
export function expectedMonth(rows) {
  const known = mergeMonthRows(rows)
  const newest = known[known.length - 1]
  if (!newest) return null
  const hy = newest.hm === 12 ? newest.hy + 1 : newest.hy
  const hm = newest.hm === 12 ? 1 : newest.hm + 1
  return { hy, hm, days: [addDays(newest.start, 29), addDays(newest.start, 30)], after: newest.start }
}

// Whether right now is inside the night on which that month could be declared. One window per candidate day:
// the evening before it, from 17:30, to 02:00 on the day itself.
export function watchWindow(nowMs, rows) {
  const expected = expectedMonth(rows)
  if (!expected) return { open: false, reason: 'no_rows' }
  for (const day of expected.days) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
    if (!m) continue
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
    const eve = new Date(Date.UTC(y, mo - 1, d) - DAY)
    const startsAt = cairoMs(eve.getUTCFullYear(), eve.getUTCMonth() + 1, eve.getUTCDate(), ...WINDOW_OPEN)
    const endsAt = cairoMs(y, mo, d, ...WINDOW_CLOSE)
    if (nowMs >= startsAt && nowMs <= endsAt) return { open: true, hy: expected.hy, hm: expected.hm, days: expected.days, night: addDays(day, -1), startsAt, endsAt }
  }
  const soonest = Math.min(...expected.days.map(day => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
    const eve = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - DAY)
    return cairoMs(eve.getUTCFullYear(), eve.getUTCMonth() + 1, eve.getUTCDate(), ...WINDOW_OPEN)
  }))
  return { open: false, reason: 'outside_window', hy: expected.hy, hm: expected.hm, days: expected.days, nextWindowAt: soonest }
}

// Article ids in the listing, newest first. The page is server-rendered, so the ids are in the HTML.
export function listingIds(html) {
  const ids = []
  for (const match of String(html || '').matchAll(/\/ar\/articles\/details\/(\d{1,9})/g)) {
    const id = Number(match[1])
    if (!ids.includes(id)) ids.push(id)
  }
  return ids.sort((a, b) => b - a)
}

export function newIds(html, lastSeenId, limit = MAX_PROBES) {
  const seen = Number(lastSeenId) || 0
  return listingIds(html).filter(id => id > seen).slice(0, limit)
}

export const statementUrl = id => `https://www.dar-alifta.org/ar/articles/details/${id}`

// The statement has to be the month we were waiting for, on a day close to where the calendar put it. A page
// that parses to a different month is a real statement about something else, and reporting it as ours would
// move a date for no reason.
export function confirmStatement(parsed, expected) {
  if (!parsed) return { ok: false, reason: 'unparsed' }
  if (!expected) return { ok: false, reason: 'no_expected_month' }
  if (parsed.hy !== expected.hy || parsed.hm !== expected.hm) return { ok: false, reason: 'unexpected_month' }
  const first = Date.parse(`${expected.days[0]}T00:00:00Z`)
  const last = Date.parse(`${expected.days[1]}T00:00:00Z`)
  const start = Date.parse(`${parsed.start}T00:00:00Z`)
  if (!Number.isFinite(start) || start < first - DAY || start > last + DAY) return { ok: false, reason: 'unexpected_day' }
  return { ok: true }
}

// One look. Returns what happened; the caller decides whether to write.
export async function readStatement({ now, state = {}, rows, fetchPage = fetchPublicPage }) {
  const window = watchWindow(now, rows)
  if (!window.open) return { checked: false, reason: window.reason, window }
  const lastCheck = Number(state.lastCheckMs) || 0
  if (lastCheck && now - lastCheck < MIN_GAP_MS) return { checked: false, reason: 'too_soon', window }
  let listing
  try {
    listing = await fetchPage(LISTING_URL)
  } catch (error) {
    return { checked: true, reason: 'listing_unavailable', window, detail: String(error?.message || error).slice(0, 60) }
  }
  const ids = newIds(listing.text, state.lastSeenId)
  const highest = listingIds(listing.text)[0] || Number(state.lastSeenId) || 0
  // Said in one line so a log reader does not take the first look's two ids for a mistake: with no state yet
  // there is nothing to compare against, so the two newest articles are read whatever they are.
  const note = state.lastSeenId ? undefined : 'first look: no state yet, so the newest articles were read; neither has to be a statement'
  if (!ids.length) return { checked: true, reason: 'no_new_article', window, lastSeenId: highest, note }
  for (const id of ids) {
    let page
    try {
      page = await fetchPage(statementUrl(id))
    } catch {
      continue
    }
    const parsed = parseAnnouncement(page.text)
    if (!parsed) continue
    const confirmed = confirmStatement(parsed, window)
    if (confirmed.ok) return { checked: true, reason: 'confirmed', window, id, parsed, url: statementUrl(id), lastSeenId: highest, note }
    return { checked: true, reason: confirmed.reason, window, id, parsed, url: statementUrl(id), lastSeenId: highest, note }
  }
  return { checked: true, reason: 'no_statement', window, lastSeenId: highest, idsTried: ids, note }
}

// A night that ended without the month landing. Reported once per window, and only when the row is still
// missing: a late statement the next evening is a different night's business.
export function missedNight(now, state = {}, rows) {
  const window = watchWindow(now, rows)
  if (window.open || window.reason !== 'outside_window') return null
  const expected = expectedMonth(rows)
  if (!expected) return null
  if (monthRow(rows, expected.hy, expected.hm)) return null
  const closes = expected.days.map(day => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
    return cairoMs(Number(m[1]), Number(m[2]), Number(m[3]), ...WINDOW_CLOSE)
  })
  const passed = closes.filter(at => now > at).sort((a, b) => b - a)[0]
  if (!passed) return null
  const key = `${expected.hy}-${expected.hm}-${new Date(passed).toISOString().slice(0, 10)}`
  if (state.missedReportedFor === key) return null
  return { hy: expected.hy, hm: expected.hm, closedAt: new Date(passed).toISOString(), key, days: expected.days }
}
