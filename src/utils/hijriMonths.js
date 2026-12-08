// The published month file: one small document that every phone reads, and the only way a new month reaches
// an installed app without a release.
//
// Two writers fill it. The watcher writes a row when Dar al-Ifta announces a month (sourceKind 'announced'),
// and the dashboard can write one by hand (sourceKind 'manual'). Both carry who wrote it, when, and on what
// source, so the line under the date can say where the date came from and a wrong date is always traceable.
// A hand-set row always beats the watcher for the month it covers: a person looking at the statement should
// never lose to a parser. The row itself is the same shape either way, so the app does not care which wrote it.
export const HIJRI_MONTHS_DOC = 'hijriMonths'
export const HIJRI_MONTHS_KEY = 'rfq_hijri_egypt'
export const HIJRI_SOURCE_KINDS = ['announced', 'manual']

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/
const utcOf = key => {
  const m = DATE_KEY.exec(String(key || ''))
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null
}
const cleanText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.trim().length <= max && !/[<>\u0000-\u001f]/.test(value.trim())

// One row, or null. A row that cannot be read exactly is dropped rather than repaired: a repaired date is a
// guess, and this file is the thing that decides which day the reader is told it is.
export function normalizeMonthRow(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const hy = Number(input.hy), hm = Number(input.hm)
  if (!Number.isInteger(hy) || hy < 1300 || hy > 1600) return null
  if (!Number.isInteger(hm) || hm < 1 || hm > 12) return null
  const start = String(input.start || '')
  const t = utcOf(start)
  if (t === null) return null
  if (new Date(t).getUTCDate() !== Number(start.slice(8, 10))) return null
  if (!HIJRI_SOURCE_KINDS.includes(input.sourceKind)) return null
  if (!cleanText(input.confirmedBy, 120)) return null
  if (!Number.isFinite(Date.parse(String(input.confirmedAt || '')))) return null
  const source = String(input.source || '')
  if (source) {
    let url = null
    try { url = new URL(source) } catch { url = null }
    if (!url || url.protocol !== 'https:' || url.username || url.password) return null
  }
  // A hand-set month is a person's decision and may have no page behind it; an announced one without the
  // statement it came from is not evidence, so it is refused.
  if (input.sourceKind === 'announced' && !source) return null
  const displaced = displacedOf(input)
  return {
    hy, hm, start,
    monthName: typeof input.monthName === 'string' && input.monthName.trim() ? input.monthName.trim().slice(0, 40) : '',
    source,
    sourceKind: input.sourceKind,
    confirmedBy: input.confirmedBy.trim(),
    confirmedAt: new Date(String(input.confirmedAt)).toISOString(),
    ...(displaced ? { displaced } : {})
  }
}

// A hand-set row that replaced a published statement carries that statement with it. Keeping it is what makes
// «رجّع لبيان دار الإفتاء» possible: the dashboard can put the announcement back instead of guessing, and the
// next person can see that the month was set by hand while a statement existed.
function displacedOf(input) {
  const raw = input?.displaced
  if (!raw || raw.sourceKind !== 'announced') return null
  const row = normalizeMonthRow({ ...raw, displaced: undefined })
  return row && row.sourceKind === 'announced' ? row : null
}

// Manual before announced; within one kind the later confirmation wins. Order decides ties, never the caller.
export function rowRank(row) {
  return [row.sourceKind === 'manual' ? 1 : 0, Date.parse(row.confirmedAt) || 0]
}

export function betterRow(a, b) {
  if (!a) return b
  if (!b) return a
  const [kindA, atA] = rowRank(a)
  const [kindB, atB] = rowRank(b)
  return kindB > kindA || (kindB === kindA && atB > atA) ? b : a
}

// One row per month, the winner picked by betterRow, sorted by the day each month starts.
export function mergeMonthRows(rows) {
  const byMonth = new Map()
  for (const raw of Array.isArray(rows) ? rows : []) {
    const row = normalizeMonthRow(raw)
    if (!row) continue
    const key = `${row.hy}-${row.hm}`
    byMonth.set(key, betterRow(byMonth.get(key), row))
  }
  return [...byMonth.values()].sort((a, b) => utcOf(a.start) - utcOf(b.start))
}

// What gets written to the document and read by the phones.
export function hijriMonthsDocument(rows, now = Date.now()) {
  return { schemaVersion: 1, rows: mergeMonthRows(rows), updatedAt: new Date(now).toISOString() }
}

// Put the announcement back for a month that was set by hand. With a displaced statement that is the statement
// itself; without one the month simply has no row again and the app falls back to the provider and the hedge.
export function revertMonthRow(rows, hy, hm) {
  const list = Array.isArray(rows) ? rows : []
  const mine = row => row && Number(row.hy) === Number(hy) && Number(row.hm) === Number(hm)
  const manual = list.find(row => mine(row) && row.sourceKind === 'manual')
  if (!manual) return { changed: false, rows: list }
  const rest = list.filter(row => !(mine(row) && row.sourceKind === 'manual'))
  return { changed: true, rows: manual.displaced ? [...rest, manual.displaced] : rest }
}

// The row for one month, for the provenance line and for the watcher's "has this month landed yet".
export function monthRow(rows, hy, hm) {
  return mergeMonthRows(rows).find(row => row.hy === Number(hy) && row.hm === Number(hm)) || null
}
