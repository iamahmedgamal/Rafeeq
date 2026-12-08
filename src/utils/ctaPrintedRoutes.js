import {
  CTA_PRINTED_ROUTES,
  CTA_PRINTED_STOP_INDEX,
  CTA_PRINTED_ROUTE_SOURCE,
  CTA_PRINTED_ROUTE_STATS,
} from '../data/ctaPrintedRoutes.js'

// Read path for src/data/ctaPrintedRoutes.js: the Cairo Transport Authority route table as the pages print it.
// A row is a printed path split on the document's own dashes; a segment is a piece of that printed text, and the
// two ends are the ends the page prints. Nothing here says a line runs today, carries a fare or a frequency, or
// places a stop on a map: the PDF prints route paths and nothing else.
const clean = (value) => (typeof value === 'string' ? value.trim() : '')

export const ctaPrintedRouteSource = () => ({ ...CTA_PRINTED_ROUTE_SOURCE })
export const ctaPrintedRouteStats = () => ({ ...CTA_PRINTED_ROUTE_STATS })

export const ctaPrintedRoutes = () =>
  (CTA_PRINTED_ROUTES || []).map((row) => ({
    id: clean(row.id),
    no: clean(row.no),
    page: row.page,
    path: clean(row.path),
    segments: (row.segments || []).map(clean).filter(Boolean),
    from: clean(row.from),
    to: clean(row.to),
    service: row.service === true,
    duplicateOf: row.duplicateOf ? clean(row.duplicateOf) : null,
    currentOperationConfirmed: false,
    coordinates: null,
  }))

// A route number is not unique in this document (the same number can appear on two pages, and seven rows are
// printed with the word خدمة instead of a number), so a lookup returns every row that carries it.
export const ctaPrintedRoutesByNo = (no) => {
  const wanted = clean(no)
  if (!wanted) return []
  return ctaPrintedRoutes().filter((row) => row.no === wanted)
}

export const ctaPrintedStopNames = () => Object.keys(CTA_PRINTED_STOP_INDEX || {})

// Every row that prints this stop, with the position the page gives it. The name is the printed spelling.
export const ctaPrintedStopsAt = (name) => {
  const wanted = clean(name)
  if (!wanted) return []
  return (CTA_PRINTED_STOP_INDEX[wanted] || []).map((entry) => ({ ...entry }))
}

export const ctaPrintedTerminusStops = () =>
  ctaPrintedStopNames().filter((name) => (CTA_PRINTED_STOP_INDEX[name] || []).some((entry) => entry.terminus === true))
