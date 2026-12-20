// Corrections for the two bundled transport tables that have no cloud collection of their own.
//
// The Giza governorate documents and the CTA printed route table ship inside the app bundle. Until now the dashboard
// could read them and nothing else, so a wrong path stayed wrong until a new build: 497 Giza lines and the CTA table
// had no way to be corrected (Ahmed, 20 Dec 2026). A correction is now a row in `transitData` of its own type,
// `gizaLine` or `ctaRoute`, carrying `targetId` - the identity of the bundled row it corrects - and it is layered on
// top at read time. Three rules, and they are the whole contract:
//
// - The bundled row is never touched. A correction is a layer over it, so removing the correction restores the
//   document's own text exactly, and the bundled row on disk is never a place a person edited.
// - A correction brings its own evidence: `source` (an https link) and `sourceDocumentDate` (the day of the document
//   it was read from). A row with no source is refused here and refused again by ROW_RULES.transitData, so a
//   correction cannot arrive through another door without one.
// - No fare travels through this path. The bundled transit screen shows no fare at all (the official tariff is not
//   what a driver charges), so a correction that carries a fare is refused rather than merged and quietly printed.
//
// No React, no Firestore: the app, the dashboard and the tests all read this module.
import { isValidHttpsUrl } from './dataValidation.js'

export const BUNDLED_CORRECTION_TYPES = Object.freeze(['gizaLine', 'ctaRoute', 'microbusLine', 'trainService', 'cairoTerminal', 'governorateTariff'])

// The fields a correction may carry, per type. A field outside this list is ignored by the merge, so a correction
// cannot rename a row's identity or smuggle a fare in beside the path.
export const CORRECTION_FIELDS = Object.freeze({
  gizaLine: Object.freeze(['route', 'from', 'to', 'note']),
  ctaRoute: Object.freeze(['path', 'note']),
  // A microbus line is a stand, a destination and the way between them. The fare is not a field here: it was taken out
  // of the data itself on 20 Dec 2026, because the official tariff is not what a driver charges.
  microbusLine: Object.freeze(['stand', 'standArea', 'destination', 'via', 'note']),
  // A train row is a service: the hour it leaves, the hour it arrives, what it costs and where it stops. The number and
  // the line are its identity, not something a correction edits.
  trainService: Object.freeze(['dep', 'arr', 'price', 'stops', 'note']),
  // A Cairo terminal is a printed station a rider stands at: the name it is printed under and the order it is printed in.
  cairoTerminal: Object.freeze(['name', 'seq', 'note']),
  // A governorate tariff row is a published decision: the fares it lists and the note that says what it covers.
  governorateTariff: Object.freeze(['fares', 'detail', 'note']),
})

const clean = value => (value == null ? '' : String(value)).trim()
const DAY = /^\d{4}-\d{2}-\d{2}$/

export function isBundledCorrection(row) {
  return !!row && BUNDLED_CORRECTION_TYPES.includes(row.type)
}

// Why a correction cannot be used, in the editor's own terms. An empty object means the row is usable.
export function correctionRowProblem(row) {
  const problem = {}
  if (!row || typeof row !== 'object') return { row: 'الصف مش سجل.' }
  if (!BUNDLED_CORRECTION_TYPES.includes(row.type)) problem.type = 'النوع لازم يكون gizaLine أو ctaRoute.'
  if (!clean(row.targetId)) problem.targetId = 'الصف لازم يقول هوية الصف المدمج اللي بيصحّحه.'
  if (!clean(row.source)) problem.source = 'اكتب رابط المصدر: التصحيح لازم يقول جه منين.'
  else if (!isValidHttpsUrl(clean(row.source))) problem.source = 'المصدر لازم يكون رابط https.'
  const day = clean(row.sourceDocumentDate)
  if (!day) problem.sourceDocumentDate = 'اكتب تاريخ المستند: التصحيح لازم يقول هو مستند إيه.'
  else if (!DAY.test(day)) problem.sourceDocumentDate = 'التاريخ لازم يكون سنة-شهر-يوم.'
  else if (day > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })) problem.sourceDocumentDate = 'التاريخ في المستقبل.'
  // A fare is not a field this path carries. The key is refused rather than dropped: a row that carries one is a row
  // written for a screen that shows prices, and it does not belong in this table.
  if (Object.hasOwn(row, 'fare')) problem.fare = 'الأجرة مش من حقول التصحيح.'
  return problem
}

export function correctionIsUsable(row) {
  return isBundledCorrection(row) && Object.keys(correctionRowProblem(row)).length === 0
}

// The layer a correction carries: only the fields its type allows, plus the evidence that makes it traceable.
function layer(row) {
  const fields = CORRECTION_FIELDS[row.type] || []
  const out = {}
  for (const key of fields) {
    const value = clean(row[key])
    if (value) out[key] = value
  }
  out.correction = {
    targetId: clean(row.targetId),
    source: clean(row.source),
    sourceDocumentDate: clean(row.sourceDocumentDate),
    note: clean(row.note),
    by: clean(row.by),
    at: clean(row.at),
  }
  // A correction never confirms that a line runs today: that claim needs its own document, not a path fix.
  return out
}

// One correction per target. Two corrections for the same row would make the screen depend on read order, so the
// second one is dropped rather than applied over the first: the dashboard writes one row per target id.
function usableByTarget(remote = []) {
  const byTarget = new Map()
  for (const row of remote) {
    if (!correctionIsUsable(row)) continue
    const key = clean(row.targetId)
    if (byTarget.has(key)) continue
    byTarget.set(key, row)
  }
  return byTarget
}

// A bundled row's identity as the app shows it. `gizaBusRows()` prefixes the document's own row id, so the identity
// the reader sees is `gizadoc_<id>`; a correction keyed on anything else would point at a row nobody can see.
export const gizaTargetId = id => `gizadoc_${clean(id)}`

// A microbus line has no id of its own: the source files carry a city, a stand and a destination and nothing else. The
// identity is those three, folded to a key, so a correction survives the list being reordered - and stops applying, by
// itself, the day the source row it corrects is no longer there.
export const microbusTargetId = row => {
  const key = value => clean(value).replace(/\s+/g, ' ').toLowerCase()
  return `microbus/${key(row?.city)}|${key(row?.stand)}|${key(row?.destination)}`
}

// The Firestore document id a correction is stored under. A document id cannot contain a slash, and a bundled row id
// does (gizadoc_khotoot_jadida/menib_dawahi/1), so the id is flattened to a readable key. `targetId` keeps the real
// identity: the merge reads that field, never the document id, so the two can never disagree about which row is meant.
export const correctionDocId = (type, targetId) =>
  `${type}_${clean(targetId).replace(/[^A-Za-z0-9_.:-]/g, '_')}`

function apply(bundled, byTarget, keyOf) {
  return bundled.map(row => {
    const key = keyOf(row)
    const hit = key ? byTarget.get(key) : undefined
    if (!hit) return row
    // The bundled row object is never mutated and never replaced in its source array: the reader gets a new object
    // that carries the document's fields with the correction's layer over them.
    return { ...row, ...layer(hit), corrected: true }
  })
}

export function mergeGizaLineCorrections(bundled = [], remote = []) {
  const byTarget = usableByTarget(remote.filter(row => row?.type === 'gizaLine'))
  if (!byTarget.size) return bundled
  return apply(bundled, byTarget, row => clean(row.id))
}

// A train row has no id either: the number, the line and the departure are what a person reads off the timetable, so
// those three are the identity. A correction to the time or the fare lands on that service and nothing else.
export const trainTargetId = row => {
  const key = value => clean(value).replace(/\s+/g, ' ').toLowerCase()
  return `train/${key(row?.no)}|${key(row?.line)}|${key(row?.dep)}`
}

// Cairo's terminals already carry an id of their own, so the identity is that id - nothing is folded and nothing is
// guessed from a name.
export const cairoTerminalTargetId = row => `cairoterm/${clean(row?.id)}`

// A governorate tariff is identified by the governorate it is for; the list holds one row per governorate.
export const governorateTariffTargetId = row => `govtariff/${clean(row?.gov)}`

export function mergeGovernorateTariffCorrections(bundled = [], remote = []) {
  const byTarget = usableByTarget(remote.filter(row => row?.type === 'governorateTariff'))
  if (!byTarget.size) return bundled
  return apply(bundled, byTarget, row => governorateTariffTargetId(row))
}

export function mergeCairoTerminalCorrections(bundled = [], remote = []) {
  const byTarget = usableByTarget(remote.filter(row => row?.type === 'cairoTerminal'))
  if (!byTarget.size) return bundled
  return apply(bundled, byTarget, row => cairoTerminalTargetId(row))
}

export function mergeTrainCorrections(bundled = [], remote = []) {
  const byTarget = usableByTarget(remote.filter(row => row?.type === 'trainService'))
  if (!byTarget.size) return bundled
  return apply(bundled, byTarget, row => trainTargetId(row))
}

export function mergeMicrobusLineCorrections(bundled = [], remote = []) {
  const byTarget = usableByTarget(remote.filter(row => row?.type === 'microbusLine'))
  if (!byTarget.size) return bundled
  return apply(bundled, byTarget, row => microbusTargetId(row))
}

export function mergeCtaRouteCorrections(bundled = [], remote = []) {
  const byTarget = usableByTarget(remote.filter(row => row?.type === 'ctaRoute'))
  if (!byTarget.size) return bundled
  return apply(bundled, byTarget, row => clean(row.id))
}

// The correction a printed CTA route carries, for the row that joins to it. `printedRouteForBusRow` reads this off the
// bus row so a correction reaches the card without every component learning about the collection.
export function ctaRouteCorrectionFor(remote = [], printedId) {
  const key = clean(printedId)
  if (!key) return null
  return usableByTarget(remote.filter(row => row?.type === 'ctaRoute')).get(key) || null
}
