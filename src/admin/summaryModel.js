// Cached dashboard summary. Server side builds it (aggregate counts); the dashboard only reads that payload.
export const SUMMARY_CACHE_KEY = 'rf_admin_summary_v1'
export const SUMMARY_ENDPOINT = '/api/account'
export const STALE_AFTER_MS = 8 * 3600e3
const KEYS = ['usersTotal', 'usersGoogle', 'usersAnonymous', 'usersPassword', 'usersUnsplit', 'installs', 'eventsTotal', 'installsProd', 'eventsProd', 'landingVisits']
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
  // The launch cutoff, so the strip can say which window each half of it covers instead of repeating it per cell.
  const cutoff = when(payload?.cutoff ?? raw.cutoff)
  if (Number.isFinite(cutoff)) out.cutoff = cutoff
  for (const k of KEYS) {
    out[k] = ok[k] === false ? null : num(raw[k])
    if (typeof why[k] === 'string' && why[k]) out.reason[k] = why[k]
  }
  // The per-day series behind the charts. It is rebuilt field by field like everything else here, so a row without a
  // real date and real counts is dropped, and a series that ends up empty is no series at all rather than a flat line.
  const rows = Array.isArray(raw.series) ? raw.series : []
  const series = rows.map(row => ({
    date: typeof row?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date) ? row.date : '',
    events: num(row?.events),
    firstOpens: num(row?.firstOpens)
  })).filter(row => row.date && row.events !== null && row.firstOpens !== null)
  if (series.length) { out.series = series; out.seriesEnv = raw.seriesEnv === 'prod' ? 'prod' : '' }
  // The server could not read its stored series this time. That is not the same news as "nothing stored yet", and the
  // chart says which one it got instead of leaving the person to guess why the line is missing.
  // The server sends the state with the payload; the cached copy carries the flag itself, so a second open that reads
  // the cache keeps the same news instead of losing it.
  if (raw.seriesState === 'unreadable' || raw.seriesUnreadable === true) out.seriesUnreadable = true
  return out
}
export const isStale = (s, now = Date.now()) => !s || now - s.asOf > STALE_AFTER_MS
// The server sends a reason with its class first ("failed: http 400 ..."), so the wording is chosen by the class and
// not by the whole string. A cause that carries detail still says the same sentence, and an unknown class still says
// something instead of falling through to nothing.
const REASON_WORDS = { quota: 'حصة القراءة خلصت', denied: 'الصلاحية مرفوضة', 'not-found': 'المسار مش موجود', failed: 'القراءة فشلت' }
const reasonClass = reason => String(reason || '').trim().split(/[:\s]/)[0].toLowerCase()
// A key that waits on other keys was never attempted. It is blocked, not failed, and it must not read like a failure.
export const isBlocked = reason => /^blocked\b/i.test(String(reason || '').trim())
export function reasonText(reason, lang='ar') {
  const raw = String(reason || '').trim()
  if (!raw) return ''
  if (isBlocked(raw)) return lang==='en'?'Waiting on other numbers':'متوقف على الأرقام التانية'
  const en={quota:'Read quota exhausted',denied:'Permission denied','not-found':'Path not found',failed:'Reading failed'}
  return lang==='en'?(en[reasonClass(raw)]||en.failed):(REASON_WORDS[reasonClass(raw)] || REASON_WORDS.failed)
}
// A number nobody read is a state, not a dash. One line carries it and nothing else: a failed cell used to say
// «مش مقروء» and then «مش متاح» underneath, which is the same news twice in two sizes. The cause the server gave
// still travels as the cell's tooltip, so dropping the second line loses no information. A real zero is a number and
// never comes through here: it renders as 0. Only a failure takes the warning tone; a key waiting on other keys
// stays calm, because it did not fail.
export function nullState(value, reason = '', lang='ar') {
  if (value != null) return null
  const raw = String(reason || '').trim()
  if (isBlocked(raw)) return { text: reasonText(raw,lang), detail: '', warn: false }
  return { text: lang==='en'?'Not available':'مش متاح', detail: raw ? reasonText(raw,lang) : '', warn: Boolean(raw) }
}
// The strip holds two windows: the usage numbers are every record ever, the activity numbers start at launch.
// One line names the split, so no number has to carry a disclaimer of its own.
export function windowLine(s, zone, lang='ar') {
  const cutoff = s && Number.isFinite(s.cutoff) ? new Date(s.cutoff) : null
  if (!cutoff) return lang==='en'?'Usage: all records.':'الاستخدام: كل السجلات.'
  let day = ''
  try {
    const tz = zone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo'
    day = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', timeZone: tz }).format(cutoff)
  } catch { day = '' }
  // No terminal stop: in RTL a stop after a Latin date renders at the left edge and reads as if it led the line.
  if(lang==='en')return day?`Usage: all records. Activity: since ${day}`:'Usage: all records.'
  return day ? `الاستخدام: كل السجلات. النشاط: منذ ${day}` : 'الاستخدام: كل السجلات.'
}
// The users total counts records, not people: most of them are anonymous opens that nobody signed in to. The line
// under it names only what is certain - the anonymous opens. It does not subtract them from the total and call the
// rest registered, because that rest includes the legacy rows with no provider at all, and those are not accounts
// we can vouch for. The cells above already carry the Google count and the unsplit count separately.
export function accountSplit(s, lang='ar') {
  const total = s ? s.usersTotal : null
  const anonymous = s ? s.usersAnonymous : null
  if (total == null || anonymous == null) return ''
  return lang==='en'?`Including ${anonymous} opens without sign-in`:`منها ${anonymous} فتحة بلا تسجيل دخول`
}
// How many of the strip's numbers were actually read. A half-read strip must say so instead of looking complete.
// Arabic spells out one and two, so the read side is written in words there and as a numeral from three up.
// The total is the strip's own count and never varies, so only the read side is spelled out.
const readWord = n => (n === 1 ? 'رقم واحد' : n === 2 ? 'رقمين' : String(n))
export function readLine({ read, total, complete }, lang='ar') {
  if (complete) return ''
  // Nothing read is its own sentence: there is no rest to be unavailable when none of them came back.
  if (read === 0) return lang==='en'?`Could not read any of ${total} numbers.`:`مقدرناش نقرا ولا رقم من ${total}.`
  return lang==='en'?`Read ${read} of ${total} numbers. Rest not available.`:`قرأنا ${readWord(read)} من ${total} أرقام. الباقي مش متاح.`
}
export function readCount(values = []) {
  const total = values.length
  const read = values.filter(value => value != null).length
  return { read, total, complete: read === total }
}
// Egyptian Arabic relative time, with the singular, dual and plural forms spelled out: «قبل ساعة», «قبل ساعتين»,
// «قبل 3 ساعات», «قبل 11 ساعة». Every relative time in the dashboard goes through this one helper.
const plural = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`)
export function ageLabel(s, now = Date.now(), lang='ar') {
  if (!s) return ''
  const m = Math.max(0, Math.floor((now - s.asOf) / 6e4))
  if (m < 1) return lang==='en'?'less than a minute ago':'قبل أقل من دقيقة'
  if (m < 60) return lang==='en'?`${m} ${m===1?'minute':'minutes'} ago`:'قبل ' + plural(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')
  const h = Math.floor(m / 60)
  if (h < 24) return lang==='en'?`${h} ${h===1?'hour':'hours'} ago`:'قبل ' + plural(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')
  const d=Math.floor(h/24);return lang==='en'?`${d} ${d===1?'day':'days'} ago`:'قبل ' + plural(d, 'يوم', 'يومين', 'أيام', 'يوم')
}
export function readCache(text) { try { return parseSummary({ summary: JSON.parse(text) , asOf: JSON.parse(text)?.asOf }) } catch { return null } }
