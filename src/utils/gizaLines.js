import GIZA_LINES from '../data/gizaLines.js'

// Read path for src/data/gizaLines.js. The Giza documents carry routes as printed text and, where the page was
// read properly, an ordered list of stops. Riders get the ordered stops; a row with no stop list keeps its
// printed route and is marked as such rather than being given invented stops.
const clean = (value) => (typeof value === 'string' ? value.trim() : '')

export const gizaDocuments = () =>
  (GIZA_LINES.documents || []).map((doc) => ({
    id: doc.id,
    title: clean(doc.title),
    source: clean(doc.source),
    sourceMd5: clean(doc.sourceMd5),
    publisher: clean(doc.publisher),
    pages: doc.pages ?? null,
  }))

export function gizaRows() {
  const rows = []
  for (const doc of GIZA_LINES.documents || []) {
    for (const table of doc.tables || []) {
      for (const row of table.rows || []) {
        const stops = Array.isArray(row.stops) ? row.stops.map(clean).filter(Boolean) : []
        rows.push({
          id: clean(row.id),
          document: doc.id,
          documentTitle: clean(doc.title),
          source: clean(doc.source),
          company: clean(table.title),
          no: row.no ?? null,
          route: clean(row.route),
          from: clean(row.from),
          to: clean(row.to),
          stops,
          page: Array.isArray(row.pages) && row.pages.length ? row.pages[0] : row.stopsSource?.page ?? null,
          checkedAt: clean(row.sourceCheckedAt) || clean(row.stopsSource?.readAt),
          currentOperationConfirmed: row.currentOperationConfirmed === true,
          stopsReadFromPage: stops.length >= 2,
        })
      }
    }
  }
  return rows
}

// A line is usable as a stop-by-stop route only when the page gave at least two stops in order.
export const gizaRowsWithStops = () => gizaRows().filter((row) => row.stops.length >= 2)

export const gizaRowById = (id) => gizaRows().find((row) => row.id === id) || null

export function gizaMatches(row, query) {
  const q = clean(query).toLowerCase()
  if (!q) return true
  const hay = [row.no, row.company, row.route, row.from, row.to, ...row.stops].join(' ').toLowerCase()
  return hay.includes(q)
}
