// Which Hijri date Egypt is on, from Dar al-Ifta's announced month starts.
//
// The app's own Hijri date comes from AlAdhan's Umm al-Qura calendar. Egypt follows the authority's
// sighting announcement, which agrees with Umm al-Qura in some months and differs by a day in others
// (1 Ramadan 1447: Egypt 19 Feb 2026, Umm al-Qura 18 Feb 2026). This module answers "what did Egypt
// announce" for a Gregorian day. When no announcement settles the day it says so — resolved:false —
// so the caller keeps the provider's date and knows it is uncorrected rather than corrected.
import { HIJRI_EGYPT_STARTS } from '../data/hijriEgyptStarts.js'

const DAY = 86400000
const OVERRIDE_KEY = 'rfq_hijri_egypt'
const HIJRI_CAL = 'en-u-ca-islamic-umalqura-nu-latn'
// Egypt's land borders, used when the prayer snapshot carries coordinates but no country field.
const EGYPT = { minLat: 22, maxLat: 31.7, minLng: 24.7, maxLng: 36.9 }

function utcOf(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''))
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null
}

function hijriPartsAt(t) {
  try {
    const parts = new Intl.DateTimeFormat(HIJRI_CAL, { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(t))
    const num = type => Number((parts.find(p => p.type === type) || {}).value)
    const out = { year: num('year'), month: num('month'), day: num('day') }
    return Number.isFinite(out.year) && Number.isFinite(out.month) && Number.isFinite(out.day) ? out : null
  } catch { return null }
}

function hijriYearNow() {
  const p = hijriPartsAt(Date.now())
  return p ? p.year : null
}

function prevMonthOf(hy, hm) {
  return hm === 1 ? { hy: hy - 1, hm: 12 } : { hy, hm: hm - 1 }
}

// A row is only usable if its start date really falls in the month it claims. Umm al-Qura can sit a day
// either side of an announced start, so the start is accepted as that month's day 1 or 2, or as the last
// day or two of the month before it. Anything else is a typo, not an announcement.
function rowStartsInItsMonth(row) {
  const hm = Number(row.hm)
  const ref = hijriPartsAt(utcOf(row.start))
  if (!ref || !Number.isFinite(hm) || hm < 1 || hm > 12) return false
  if (ref.month === hm && (ref.day === 1 || ref.day === 2)) return true
  const prev = hm === 1 ? 12 : hm - 1
  return ref.month === prev && ref.day >= 29
}

// One row per (Hijri year, month), the later row replacing the earlier, so an override cannot leave two
// rows for one month and two consecutive days both reading day 1. Rows older than last year are dropped
// on load, and a row whose distance from the row of the month before it is not 29-31 days is dropped too:
// that single check catches a poisoned override, a duplicate month and an impossible month length.
export function normalizeStartRows(rows) {
  const floor = hijriYearNow()
  const byMonth = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row) continue
    const hy = Number(row.hy), hm = Number(row.hm)
    if (!Number.isFinite(hy) || !Number.isFinite(hm)) continue
    if (utcOf(row.start) === null) continue
    if (floor !== null && hy < floor - 1) continue
    if (!rowStartsInItsMonth({ ...row, hy, hm })) continue
    byMonth.set(`${hy}-${hm}`, { ...row, hy, hm })
  }
  const kept = [...byMonth.values()].sort((a, b) => utcOf(a.start) - utcOf(b.start))
  return kept.filter(row => {
    const prev = prevMonthOf(row.hy, row.hm)
    const prevRow = kept.find(r => r.hy === prev.hy && r.hm === prev.hm)
    if (!prevRow) return true
    const gap = Math.round((utcOf(row.start) - utcOf(prevRow.start)) / DAY)
    return gap >= 29 && gap <= 31
  })
}

// Announced rows plus anything published later under the override key, so a new month can be added
// without a release. A malformed override is dropped by normalizeStartRows rather than moving a date.
export function egyptStartRows() {
  let extra = []
  try {
    const raw = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(OVERRIDE_KEY)) || 'null')
    if (Array.isArray(raw)) extra = raw
  } catch { extra = [] }
  return normalizeStartRows([...HIJRI_EGYPT_STARTS, ...extra])
}

// True when the prayer snapshot is for a place in Egypt. The country, not the timezone string: a phone in
// Egypt can be served a provider zone that is not Africa/Cairo, and that must not silently lose Egypt's
// calendar. Snapshots cached before the country field fall back to the Cairo zone.
export function isEgyptPlace(snapshot) {
  if (!snapshot) return false
  if (snapshot.isEgypt === true) return true
  if (snapshot.isEgypt === false) return false
  if (snapshot.timezone === 'Africa/Cairo') return true
  const lat = Number(snapshot.latitude ?? snapshot.lat)
  const lng = Number(snapshot.longitude ?? snapshot.lng)
  if (Number.isFinite(lat) && Number.isFinite(lng)) return coordsInEgypt(lat, lng)
  return false
}

// Whether coordinates sit in Egypt, for the fetch path that knows them before a country field exists.
export function coordsInEgypt(lat, lng) {
  const la = Number(lat), ln = Number(lng)
  return Number.isFinite(la) && Number.isFinite(ln) && la >= EGYPT.minLat && la <= EGYPT.maxLat && ln >= EGYPT.minLng && ln <= EGYPT.maxLng
}

// The Hijri day Egypt is on for a Gregorian dateKey. resolved:false means no announcement settles this day:
// no announced month covers it, or it is the last day of a month whose length is not known, or it is the
// day before an announced start whose previous month has no row.
// The month table the home-screen widget receives, cut to the fields it reads. The widget shows the same
// table the app dates from, so the two cannot disagree about which day of the month it is.
export function widgetHijriRows() {
  return egyptStartRows().map(row => ({ hy: row.hy, hm: row.hm, start: row.start }))
}

// A day the announced table does not cover still gets a date: the calculated Umm al-Qura calendar, marked
// estimated. A marked estimate beats a date that vanishes from the screen, and it is the same calendar the
// home-screen widget already falls back to when the table stops, so the two cannot disagree.
function estimateAt(t) {
  const p = hijriPartsAt(t)
  return p
    ? { day: p.day, month: p.month, year: p.year, resolved: false, estimated: true, source: '', sourceKind: 'estimated' }
    : null
}

// The Hijri words the home header prints. An estimated day says so on the same line, in the same words the
// widget and the daily card use, so a calculated day is never shown as the authority's statement. A day with
// no words keeps the row with «—» instead of collapsing it and shifting the layout under it.
export const HIJRI_ESTIMATE_MARK = '(تقدير)'
export function hijriHomeLabel(words, estimated) {
  const text = String(words == null ? '' : words).trim()
  if (!text) return '—'
  return estimated === true ? `${text} ${HIJRI_ESTIMATE_MARK}` : text
}

export function egyptHijri(dateKey, rows = egyptStartRows()) {
  const t = utcOf(dateKey)
  if (t === null) return null
  const list = normalizeStartRows(rows)
  const lengthOf = row => {
    const next = { hy: row.hm === 12 ? row.hy + 1 : row.hy, hm: row.hm === 12 ? 1 : row.hm + 1 }
    const nextRow = list.find(r => r.hy === next.hy && r.hm === next.hm)
    return nextRow ? Math.round((utcOf(nextRow.start) - utcOf(row.start)) / DAY) : null
  }
  let best = null
  for (const row of list) {
    const offset = Math.round((t - utcOf(row.start)) / DAY)
    if (offset < 0) continue
    const length = lengthOf(row)
    const lastKnownDay = length ? length - 1 : 28
    if (offset > lastKnownDay) continue
    if (!best || utcOf(row.start) > utcOf(best.row.start)) best = { row, offset, length }
  }
  if (best) {
    const day = best.offset + 1
    const certain = best.length ? day <= best.length : day <= 29
    // A row written before the file carried a kind is still an announcement when it names its statement.
    const kind = best.row.sourceKind || (best.row.source ? 'announced' : '')
    return { day, month: Number(best.row.hm), year: Number(best.row.hy), resolved: certain, source: best.row.source || '', sourceKind: kind }
  }
  // The day before an announced start is the last day of the month before it, and its number is that
  // month's length — arithmetic from two announced starts, never a default.
  const eve = list.find(row => Math.round((utcOf(row.start) - t) / DAY) === 1)
  if (eve) {
    const prev = prevMonthOf(Number(eve.hy), Number(eve.hm))
    const prevRow = list.find(r => r.hy === prev.hy && r.hm === prev.hm)
    if (!prevRow) return { ...estimateAt(t), source: eve.source || '' }
    const length = Math.round((utcOf(eve.start) - utcOf(prevRow.start)) / DAY)
    if (length < 29 || length > 31) return { ...estimateAt(t), source: eve.source || '' }
    return { day: length, month: prev.hm, year: prev.hy, resolved: true, lastDayOfMonth: true, source: eve.source || '' }
  }
  // الجدول خلص: مفيش صف بيغطي اليوم. التاريخ ما يختفيش — بنعرض التقويم الحسابي وبنعلّمه إنه تقدير،
  // عشان محدش يفتكر إن ده بيان دار الإفتاء.
  return estimateAt(t)
}

// The Hijri string in the app's own "DD-MM-YYYY" shape, Egypt first and the provider as the fallback.
export function hijriForPlace(dateKey, umalqura, isEgypt, rows) {
  const api = String(umalqura || '')
  if (!isEgypt) return { date: api, resolved: true, egypt: false }
  const e = egyptHijri(dateKey, rows)
  if (!e || e.resolved !== true) return { date: api, resolved: false, egypt: true }
  return { date: `${e.day}-${e.month}-${e.year}`, resolved: true, egypt: true, source: e.source, sourceKind: e.sourceKind || '' }
}

// The device's own Hijri date in the same shape, for a first open before any schedule has loaded.
export function deviceHijriApi(value = new Date(), timeZone) {
  const d = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(d.getTime())) return ''
  try {
    const parts = new Intl.DateTimeFormat(HIJRI_CAL, { ...(timeZone ? { timeZone } : {}), day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d)
    const num = type => Number((parts.find(p => p.type === type) || {}).value)
    const out = `${num('day')}-${num('month')}-${num('year')}`
    return /^\d{1,2}-\d{1,2}-\d{4}$/.test(out) ? out : ''
  } catch { return '' }
}

// Days on which the app must not assert Ramadan or Eid, because a one-day disagreement could put the reader
// on the wrong side of the month: the end of Sha'ban, the end of Ramadan, and the days of Dhul-Hijjah around
// Arafah and Eid. Callers AND this with their own "unresolved" flag.
export function isUnsettledBoundary(hijriDateStr) {
  const [d, m] = String(hijriDateStr || '').split('-').map(Number)
  if (!Number.isFinite(d) || !Number.isFinite(m)) return false
  if (m === 8) return d >= 29
  if (m === 9) return d >= 28
  if (m === 12) return d >= 8 && d <= 11
  return false
}
