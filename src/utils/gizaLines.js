import GIZA_LINES, {
  GIZA_PARKING_HUBS, GIZA_PARKING_HUB_STATS,
  GIZA_ROUTE_PLACES, GIZA_ROUTE_PLACE_STATS,
  GIZA_PRINTED_ROUTE_SEGMENTS, GIZA_PRINTED_ROUTE_SEGMENT_STATS,
} from '../data/gizaLines.js'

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

// The parking terminals the governorate prints: a place a rider stands and waits, read from the document's
// own اسم الموقف column. Each hub names the row it came from and carries no coordinates, because the
// documents print addresses and never positions. Nothing here claims a موقف operates today: no document in
// this set is dated, so every hub is currentOperationConfirmed:false with the date its page was read.
export const gizaParkingHubs = () =>
  (GIZA_PARKING_HUBS || []).map((hub) => ({
    id: clean(hub.id),
    name: clean(hub.name),
    printedForm: clean(hub.printedForm),
    address: clean(hub.address),
    sectors: (hub.sectorsPrinted || []).map(clean).filter(Boolean),
    documents: (hub.documents || []).map(clean).filter(Boolean),
    pages: (hub.pages || []).map(clean).filter(Boolean),
    checkedAt: clean(hub.checkedAt),
    currentOperationConfirmed: hub.currentOperationConfirmed === true,
    coordinates: null,
    refs: (hub.refs || []).map((ref) => ({
      rowId: clean(ref.rowId),
      document: clean(ref.document),
      table: clean(ref.table),
      page: ref.page ?? null,
      no: ref.no ?? null,
      printedName: clean(ref.printedName),
      address: clean(ref.address),
      source: clean(ref.source),
    })),
  }))

export const gizaParkingHubStats = () => ({ ...GIZA_PARKING_HUB_STATS })

// A موقف is looked up by the name the governorate printed, never by a normalised or guessed spelling.
export const gizaParkingHubByName = (name) => {
  const wanted = clean(name)
  if (!wanted) return null
  return gizaParkingHubs().find((hub) => hub.name === wanted || hub.refs.some((ref) => ref.printedName === wanted)) || null
}

// Route places: the printed endpoints of the Giza route documents that are not hubs. A record is the name
// as the document prints it plus the rows that print it. It carries no district and no coordinate, because
// the documents print names and never positions, and it makes no claim that the place is served today.
export const gizaRoutePlaces = () =>
  (GIZA_ROUTE_PLACES || []).map((place) => ({
    id: clean(place.id),
    name: clean(place.name),
    kind: clean(place.kind),
    printedAs: (place.printedAs || []).map(clean).filter(Boolean),
    district: null,
    coordinates: null,
    documents: (place.documents || []).map(clean).filter(Boolean),
    pages: (place.pages || []).map(clean).filter(Boolean),
    checkedAt: clean(place.checkedAt),
    currentOperationConfirmed: place.currentOperationConfirmed === true,
    refs: (place.refs || []).map((ref) => ({
      rowId: clean(ref.rowId),
      document: clean(ref.document),
      table: clean(ref.table),
      page: ref.page ?? null,
      no: ref.no ?? null,
      side: clean(ref.side),
      route: clean(ref.route),
      source: clean(ref.source),
    })),
  }))

export const gizaRoutePlaceStats = () => ({ ...GIZA_ROUTE_PLACE_STATS })

// Looked up by the exact printed name, never by a normalised spelling: two spellings of one place are two
// records on purpose, because that is what the papers print.
export const gizaRoutePlaceByName = (name) => {
  const wanted = clean(name)
  if (!wanted) return null
  return gizaRoutePlaces().find((place) => place.name === wanted) || null
}

// The printed route strings the service-vehicles document gives without a stop column, split on the
// document's own dashes. A segment is a piece of the printed line, not a stop: the paper prints a line of
// text, and the two ends here are the two ends that text itself prints. The stored row is not changed.
export const gizaPrintedRouteSegments = () =>
  (GIZA_PRINTED_ROUTE_SEGMENTS || []).map((record) => ({
    rowId: clean(record.rowId),
    document: clean(record.document),
    documentTitle: clean(record.documentTitle),
    source: clean(record.source),
    table: clean(record.table),
    page: record.page ?? null,
    no: record.no ?? null,
    printedRoute: clean(record.printedRoute),
    segments: (record.segments || []).map(clean).filter(Boolean),
    from: clean(record.from),
    to: clean(record.to),
    endpointsDerivedFromPrintedRoute: record.endpointsDerivedFromPrintedRoute === true,
    stopsReadFromPage: false,
    checkedAt: clean(record.checkedAt),
    currentOperationConfirmed: false,
    coordinates: null,
  }))

export const gizaPrintedRouteSegmentStats = () => ({ ...GIZA_PRINTED_ROUTE_SEGMENT_STATS })

export const gizaPrintedRouteSegmentsByRowId = (rowId) => {
  const wanted = clean(rowId)
  if (!wanted) return null
  return gizaPrintedRouteSegments().find((record) => record.rowId === wanted) || null
}
