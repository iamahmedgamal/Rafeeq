// Cached dashboard summary. Server side builds it (aggregate counts); the dashboard only reads that payload.
export const SUMMARY_CACHE_KEY = 'rf_admin_summary_v1'
export const SUMMARY_ENDPOINT = '/api/account'
export const STALE_AFTER_MS = 8 * 3600e3
const KEYS = ['usersTotal', 'usersGoogle', 'usersAnonymous', 'usersPassword', 'usersUnsplit', 'installs', 'eventsTotal', 'landingVisits']
const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
const when = v => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : v?.toMillis ? v.toMillis() : NaN)

// A key counts only when it is a real number AND its per-key ok flag is not false. Anything else is null (shown as a dash).
export function parseSummary(payload) {
  const raw = payload?.summary && typeof payload.summary === 'object' ? payload.summary : payload
  if (!raw || typeof raw !== 'object') return null
  const asOf = when(payload?.asOf ?? raw.asOf)
  if (!Number.isFinite(asOf)) return null
  const ok = raw.ok && typeof raw.ok === 'object' ? raw.ok : {}
  const why = raw.reason && typeof raw.reason === 'object' ? raw.reason : {}
  // live: the server counted these on this open. False means this is a stored copy, and the strip says so.
  // reason: why a key could not be counted, so the screen can say it instead of showing a bare dash.
  const out = { asOf, live: payload?.live === true, reason: {} }
  for (const k of KEYS) {
    out[k] = ok[k] === false ? null : num(raw[k])
    if (typeof why[k] === 'string' && why[k]) out.reason[k] = why[k]
  }
  return out
}
export const isStale = (s, now = Date.now()) => !s || now - s.asOf > STALE_AFTER_MS
// A number nobody read is a state, not a dash: «مش مقروء» says it was not read, and the line under it carries the reason
// when the server gave one. A real zero is a number and never comes through here: it renders as 0.
export function nullState(value, why = '') {
  if (value != null) return null
  return { text: 'مش مقروء', line: why ? `مش متاح: ${why}` : 'مش متاح', warn: !!why }
}
// How many of the strip's numbers were actually read. A half-read strip must say so instead of looking complete.
export function readCount(values = []) {
  const total = values.length
  const read = values.filter(value => value != null).length
  return { read, total, complete: read === total }
}
// Egyptian Arabic relative time, with the singular, dual and plural forms spelled out: «قبل ساعة», «قبل ساعتين»,
// «قبل 3 ساعات», «قبل 11 ساعة». Every relative time in the dashboard goes through this one helper.
const plural = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`)
export function ageLabel(s, now = Date.now()) {
  if (!s) return ''
  const m = Math.max(0, Math.floor((now - s.asOf) / 6e4))
  if (m < 1) return 'قبل أقل من دقيقة'
  if (m < 60) return 'قبل ' + plural(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')
  const h = Math.floor(m / 60)
  if (h < 24) return 'قبل ' + plural(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')
  return 'قبل ' + plural(Math.floor(h / 24), 'يوم', 'يومين', 'أيام', 'يوم')
}
export function readCache(text) { try { return parseSummary({ summary: JSON.parse(text) , asOf: JSON.parse(text)?.asOf }) } catch { return null } }
