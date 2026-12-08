import { fareDisplay } from './fareDisplay.js'
import { catalogEvidence } from './catalogEvidence.js'

// Which rows a person can act on today: the fare prints with the document and the date it was read, and
// that date sits inside the same freshness window the card's own label uses (catalogEvidence: 180 days).
// 0 = a fare that is current, 1 = a fare that is due for a re-read, 2 = no fare to use.
export function busFareRank(row, now = Date.now()) {
  const fare = fareDisplay(row)
  if (fare.state !== 'sourced' && fare.state !== 'reviewed') return 2
  const evidence = catalogEvidence({ verifiedAt: fare.date, sourceUrl: fare.source }, now)
  return evidence.state === 'recorded' ? 0 : 1
}

// «الأجرة موثقة» is about the fare being there at all, with the document and date it came from.
export const busHasDocumentedFare = row => busFareRank(row) < 2

// The grid opens on the lines whose fare was read most recently, so the first cards on screen carry a
// price a person can use: the newest reading leads, an older reading follows it, and a line with no fare
// keeps the order the catalog gives it underneath them.
export function orderBusesByFare(rows, now = Date.now()) {
  return (Array.isArray(rows) ? rows : [])
    .map((row, index) => ({ row, index, rank: busFareRank(row, now), date: fareDisplay(row).date || '' }))
    .sort((a, b) => a.rank - b.rank || (a.rank < 2 ? b.date.localeCompare(a.date) : 0) || a.index - b.index)
    .map(entry => entry.row)
}
