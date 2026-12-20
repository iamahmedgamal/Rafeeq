import { CTA_PRINTED_ROUTES } from '../data/ctaPrintedRoutes.js'
import { busBadgeNumber } from './busBadge.js'

// The join between a catalog bus row (PUBLIC_BUSES in src/data/transit.js) and the printed Cairo route
// read (src/data/ctaPrintedRoutes.js). It is a display join and nothing else: the catalog row keeps its
// own fare, type and source, and this file only answers "what does the operator's document print for the
// line this row carries, and on which page".
//
// Two operators can number a line the same way, so a number alone is not an identity. The join therefore
// requires the row to be a CTA row as well: a company or minibus row numbered 72 is not the CTA line 72
// and must not borrow its printed path.

const digits = (no) => String(no ?? '').replace(/[^\d]/g, '')
const cleanNo = (no) => String(no ?? '')
  .replace(/^هيئة النقل العام\s*/u, '')
  .replace(/\s+/g, '')
  .trim()
const fold = (text) => String(text ?? '')
  .replace(/[\u2013\u2014]/g, '-')
  .replace(/\s*-\s*/g, '-')
  .replace(/\s+/g, '')
  .trim()

const PRINTED_BY_NUMBER = (() => {
  const map = new Map()
  for (const row of CTA_PRINTED_ROUTES) {
    const key = digits(row.no)
    if (!key) continue
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(row)
  }
  return map
})()

const CTA_TYPE = /هيئة النقل العام|نقل عام|CTA/

export function isCtaBusRow(row) {
  if (!row) return false
  return CTA_TYPE.test(String(row.type || '')) || /bus\.pdf/i.test(String(row.source || ''))
}

// The printed row for a catalog row, or null. A row whose number the document does not print gets null
// rather than a near match: an approximate join would put another line's path under this one's number.
export function printedRouteForBusRow(row) {
  if (!isCtaBusRow(row)) return null
  const key = digits(row.no)
  if (!key) return null
  const candidates = PRINTED_BY_NUMBER.get(key) || []
  if (!candidates.length) return null
  const exact = candidates.filter((candidate) => cleanNo(candidate.no) === cleanNo(row.no))
  const pick = (exact.length ? exact : candidates)[0]
  // A corrected path comes from the dashboard (a ctaRoute row in transitData) and is layered here, not written into
  // the document's own table: the printed page still says what it says, and the correction says who read what and
  // when. A correction with no path of its own leaves the document's text alone.
  const correction = row?.printedRouteCorrection || null
  const correctedPath = correction?.path ? String(correction.path).trim() : ''
  const path = correctedPath || pick.path
  return {
    id: pick.id,
    page: pick.page,
    printedNumber: pick.no,
    path,
    segments: correctedPath ? correctedPath.split(/\s*[-–—]\s*/).filter(Boolean) : pick.segments,
    corrected: Boolean(correctedPath),
    correction: correction?.correction || null,
    // Compared against the number the badge shows, not against the raw `no` field, which sometimes
    // carries the operator's name in front of the number. Today every joined row matches; the flag is
    // here so a future import that numbers a line differently prints the document's number instead of
    // letting two different numbers pass as one.
    printedNumberDiffers: digits(pick.no) !== digits(busBadgeNumber(row)),
    pathDiffersFromCatalog: fold(path) !== fold(row.route),
  }
}
