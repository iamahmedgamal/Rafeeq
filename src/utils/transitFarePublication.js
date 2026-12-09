// Transit fare rows are leaving the bundle one table at a time and moving to the dashboard. A published table is
// only allowed to replace the bundled one when every row names where its number came from and when that source was
// read: a fare without a source and a read date is the thing this move must not introduce. Anything refused here
// leaves the bundled table in place, so a bad publication can never blank a fare the app already ships.
const DAY = /^\d{4}-\d{2}-\d{2}$/
const httpsSource = value => {
  try { const url = new URL(String(value || '')); return url.protocol === 'https:' && !url.username && !url.password } catch { return false }
}
const cleanText = (value, max) => typeof value === 'string' && value.trim() && value.trim().length <= max && !/[<>\u0000-\u001f]/.test(value) ? value.trim() : ''
const validDay = (value, today) => DAY.test(String(value || '')) && !Number.isNaN(Date.parse(value + 'T00:00:00Z'))
  && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value && value <= today

export const TRANSIT_FARE_TABLES = Object.freeze(['cairoBusTariff', 'metroTickets'])
export const TRANSIT_FARE_MAX_ROWS = 400

// One row: the printed key of the table row, its fare as text (the printed document keeps "25 - 13" as it is),
// the source it was read from, and the day that source was read.
export function transitFareRow(raw, today = new Date().toISOString().slice(0, 10)) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const key = cleanText(raw.key, 40), fare = cleanText(raw.fare, 40), source = String(raw.source || '').trim()
  if (!key || !fare || !httpsSource(source) || !validDay(raw.checkedAt, today)) return null
  const row = { key, fare, source: new URL(source).href, checkedAt: raw.checkedAt }
  const note = raw.note === undefined ? '' : cleanText(raw.note, 300)
  if (note) row.note = note
  return row
}

export function normalizeTransitFares(input, today = new Date().toISOString().slice(0, 10)) {
  const table = input?.table, rows = input?.rows
  if (!TRANSIT_FARE_TABLES.includes(table) || !Array.isArray(rows) || !rows.length || rows.length > TRANSIT_FARE_MAX_ROWS) return null
  const clean = [], seen = new Set()
  for (const raw of rows) {
    const row = transitFareRow(raw, today)
    if (!row || seen.has(row.key)) return null
    seen.add(row.key)
    clean.push(row)
  }
  return { schemaVersion: 1, table, rows: clean }
}

// A document that arrived but kept nothing usable must not replace what the device already shows.
normalizeTransitFares.refused = input => {
  try { return !normalizeTransitFares(input) } catch { return true }
}
