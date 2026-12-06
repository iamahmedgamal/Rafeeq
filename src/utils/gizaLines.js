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
          documentDate: clean(doc.sourcePublishedAt) || clean(doc.publishedAt),
          fare: clean(row.fare),
          fareSource: clean(row.fareSource),
          fareSourceLabel: clean(row.fareSourceLabel),
          fareSourceKind: clean(row.fareSourceKind),
          fareSourceCorroboration: clean(row.fareSourceCorroboration),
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

// A row that names a line: it prints a route, or at least its two endpoints. The parking, cooperative
// and vehicle tables in the same documents carry neither, so they are not lines and do not belong in
// the bus grid; they are kept readable through gizaNonLineRows() instead of being shown as empty cards.
export const isGizaLineRow = (row) => Boolean(String(row?.route ?? '').trim() || (row?.from && row?.to))

// The Giza document rows that are not lines, by document, so the count is visible and not silently lost.
export function gizaNonLineRows() {
  return gizaRows().filter((row) => !isGizaLineRow(row))
}

// The Giza document rows as the bus grid reads them. One list for the rider: a row keeps its printed
// number, its printed route and, where the page gave them, its ordered stops. A row without an
// ordered stop list keeps its two endpoints and is marked as such, so it is never dressed up as a
// corridor with stops it does not have. The document and its date travel with the row.
export function gizaBusRows() {
  return gizaRows().filter(isGizaLineRow).map((row) => {
    const stops = row.stops.length >= 2 ? row.stops : undefined
    return {
      id: `gizadoc_${row.id}`,
      no: row.no ?? row.route,
      type: 'نقل جماعي',
      route: row.route,
      from: row.from,
      to: row.to,
      stops,
      endpointsOnly: !stops && Boolean(row.from && row.to),
      source: row.source,
      sourceDocumentDate: row.documentDate || undefined,
      fare: row.fare || undefined,
      fareSource: row.fareSource || undefined,
      fareSourceLabel: row.fareSourceLabel || undefined,
      fareSourceKind: row.fareSourceKind || undefined,
      documentTitle: row.documentTitle,
      company: row.company,
      currentOperationConfirmed: false,
      documentRow: true,
      note: 'مسار من وثيقة محافظة الجيزة، مش تأكيد تشغيل حالي.'
    }
  })
}
