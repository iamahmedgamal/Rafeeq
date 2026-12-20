// Content rules for the reference collections that travel as packs, plus the same rules the app applies to the rows
// it reads today. One implementation, two call sites: the client (refCache, before anything is cached or shown) and
// the server (before a pack is rendered), so a row the app would refuse is refused at the source rather than stored
// and refused later.
//
import { BUNDLED_CORRECTION_TYPES, correctionRowProblem } from './bundledTransitCorrections.js'

// The generic check answers "would this row render as a hole?" - a null, a blank string, markup, a value too long to
// be a label. The per-class rules answer "would this row mean something the screen cannot handle?" - an unknown
// transit type, a train with no number, half a coordinate, a guide row that is neither question nor answer.
//
// A row that fails is dropped on its own; the rest of the set still applies. A set where nothing survives is a
// failed read, so the caller keeps its last good copy or its bundled floor.

export const MAX_ROW_STRING = 600
// A note is prose the owner writes for the reader, not a label, so it gets a longer ceiling than every other string.
// The ceiling still exists: a field with no bound is a field that can quietly fill a pack document. 600 was shorter
// than the notes the dashboard already holds, so a sourced note was being cut to fit the validator instead.
export const LONG_TEXT_KEYS = Object.freeze(['note'])
export const MAX_LONG_TEXT = 1200
export const MAX_ROW_DEPTH = 3
const BAD_TEXT = /<[^>]*>|javascript:|data:text/i

// Blank is a finding only where it says "we have no value here". The default is required: a value with no key, an
// unknown key, or any key not listed here must carry something, so a field added later is safe until someone opts it
// out on purpose. An allowlist of required fields fails open; this fails closed.
export const OPTIONAL_BLANK = Object.freeze(['link', 'sourceUrl', 'sourceDate', 'source', 'notes'])

// A blank price is allowed only where the row answers with a verdict instead of a number: a verdict row («مفيش تعريفة
// منشورة») carries state and verdictText and no figure, and an empty price is how the whole app spells that row. Any
// other blank price is a service the reader meets with no number at all, so it stays required and the row is dropped.
// The condition is on the row, not on the field: 'price' is not in OPTIONAL_BLANK.
export const VERDICT_STATES = Object.freeze(['not_published', 'no_fee_by_nature'])
const filled = value => typeof value === 'string' && value.trim().length > 0
const blankPrice = value => typeof value === 'string' && value.trim().length === 0
export function rowHasVerdict(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return false
  if (VERDICT_STATES.includes(String(row.state || ''))) return true
  return filled(row.verdictText) || filled(row.verdict)
}

export function usableValue(value, depth = 0, key = '') {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') {
    const ceiling = LONG_TEXT_KEYS.includes(key) ? MAX_LONG_TEXT : MAX_ROW_STRING
    if (value.length > ceiling || BAD_TEXT.test(value)) return false
    return value.trim().length > 0 || OPTIONAL_BLANK.includes(key)
  }
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'boolean') return true
  if (typeof value !== 'object') return false
  if (depth >= MAX_ROW_DEPTH) return false
  if (Array.isArray(value)) return value.every(v => usableValue(v, depth + 1, key))
  // A nested row (a fee inside a service) follows the same rule as the top-level one: a blank price is allowed only
  // where the object that carries it also carries the verdict that stands in for the number.
  return Object.entries(value).every(([k, v]) => (k === 'price' && blankPrice(v) ? rowHasVerdict(value) : usableValue(v, depth + 1, k)))
}

export function rowUsable(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return false
  if (typeof row.id !== 'string' || !row.id) return false
  for (const [key, value] of Object.entries(row)) {
    if (key === 'price' && blankPrice(value)) continue
    if (!usableValue(value, 0, key)) return false
  }
  return !(blankPrice(row.price) && !rowHasVerdict(row))
}

// What the transit screen actually switches on (Transit.jsx): a hub, a managed train, a metro entry. Anything else
// falls through every branch there and renders as an empty row.
// Four kinds, plus the operator names the transit table actually carries. There is no `operator` field: the published
// app reads `type` as the operator label for a bus row (it is in the search text and the row heading) and as the
// kind for a hub or a metro station, so the shape of the data is the contract and this list follows it. The list is
// explicit rather than "any string" so a new operator arriving by accident fails here instead of shipping.
export const TRANSIT_TYPES = Object.freeze([
  'hub', 'train', 'metro', 'bus',
  'هيئة النقل العام (CTA)',
  'هيئة النقل العام (CTA) / جهاز القاهرة الجديدة',
  'شركات النقل الجماعي',
  'نقل جماعي',
  'مواصلات مصر (مكيف)',
  'نقل عام (CTA)',
  'نقل عام (CTA مكيف)',
  'نقل عام / شاتل',
  'أتوبيس العاصمة / نقل عام',
  'ميني باص',
  'خطوط محافظة الجيزة (حي الهرم)',
  'خطوط محافظة الجيزة (حي جنوب الجيزة)',
  'خطوط محافظة الجيزة (حي الوراق)',
  'خطوط محافظة الجيزة (حي العجوزة)',
  'خطوط محافظة الجيزة (حي بولاق الدكرور)',
  'خطوط محافظة الجيزة (حي العمرانية)',
  // Not operator names: the two row types that carry a correction for a bundled table. They travel in transitData so
  // the dashboard's existing write path (commitTransportChange) can store them with a version and an audit entry, but
  // they are a layer over a bundled row and never render as a row of their own.
  ...BUNDLED_CORRECTION_TYPES
])
const coordinate = value => typeof value === 'number' && Number.isFinite(value) && value !== 0

export const ROW_RULES = Object.freeze({
  services(row) {
    if (row.fees !== undefined && !Array.isArray(row.fees)) return false
    if (row.docs !== undefined && !Array.isArray(row.docs)) return false
    if (row.steps !== undefined && !Array.isArray(row.steps)) return false
    return true
  },
  transitData(row) {
    if (row.type !== undefined && !TRANSIT_TYPES.includes(row.type)) return false
    // A row with no document date has to say why it has none, in its own fields. Three answers are honest: the row
    // marks the date unrecorded (sourceDateUnrecorded), its source is not a document at all (sourceTier community, so
    // there is no date to read), or the row is not shown at all (hidden) and makes no claim to trace. A row that is
    // shown, claims an official document, and carries a blank date with no flag is a row nobody can trace: it still
    // fails here, and it is not in OPTIONAL_BLANK, so silence never passes for a reason.
    // The rule is about a row that claims a document, not about every row that travels in the collection: a hub, a
    // station or a train carries no document date and never claimed one. A row that names a source or a tier is the
    // one that has to say why its date is blank.
    const claimsDocument = row.source !== undefined || row.sourcePage !== undefined || row.sourceTier !== undefined
    const noDocumentDate = row.sourceDocumentDate === undefined || row.sourceDocumentDate === null || !String(row.sourceDocumentDate).trim()
    if (noDocumentDate && claimsDocument && row.sourceDateUnrecorded !== true && row.sourceTier !== 'community' && row.hidden !== true) return false
    if (row.type === 'train' && !(typeof row.no === 'string' && row.no.trim())) return false
    // A correction row has to name the bundled row it corrects and bring its own evidence, and it may not carry a
    // fare: the bundled transit screen shows none, and a price arriving through this path would print beside a line
    // the document never priced. One implementation, in utils/bundledTransitCorrections.js, used by the editor, the
    // merge and this rule.
    if (BUNDLED_CORRECTION_TYPES.includes(row.type) && Object.keys(correctionRowProblem(row)).length) return false
    const hasLat = row.lat !== undefined && row.lat !== null
    const hasLng = row.lng !== undefined && row.lng !== null
    if (hasLat !== hasLng) return false
    if (hasLat && !(coordinate(row.lat) && coordinate(row.lng))) return false
    return true
  },
  intercityData(row) {
    // Intercity rows are routes and stops: a price or a duration that is not text cannot be shown as one.
    for (const key of ['price', 'duration', 'from', 'to']) {
      if (row[key] !== undefined && typeof row[key] !== 'string') return false
    }
    return true
  }
})

export const PACK_CLASSES_WITH_RULES = Object.freeze(Object.keys(ROW_RULES))

// Why a row was refused, in the row's own terms: the field that failed, so the publisher can name the row instead of
// counting it. Null means the row passes.
export function rowProblem(name, row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return 'shape'
  if (typeof row.id !== 'string' || !row.id) return 'no-id'
  for (const [key, value] of Object.entries(row)) {
    if (key === 'price' && blankPrice(value)) continue
    if (!usableValue(value, 0, key)) return `field:${key}`
  }
  if (blankPrice(row.price) && !rowHasVerdict(row)) return 'field:price'
  const rule = ROW_RULES[name]
  return rule && rule(row) !== true ? 'rule' : null
}

export function rowPasses(name, row) {
  return rowProblem(name, row) === null
}

// A dropped row is a fact about the publish, not a detail to swallow: the caller gets the id and the reason and says
// them out loud. `dropped` stays the count so every existing caller keeps working.
// An empty key inside a source entry is not a value: 103 transit rows carry `sources[].route: ''` because the source
// page printed no route. The key is dropped rather than the row, and the row keeps the rest of the entry.
function dropBlankSourceKeys(row) {
  if (!row || typeof row !== 'object') return row
  // Two more blanks are an absence rather than a value, and both are already how the app spells them: a document date
  // the row itself marks as unrecorded, and a terminal the row never had (the planner reads a missing from/to as null).
  const cleaned = { ...row }
  if (row.sourceDateUnrecorded === true && (cleaned.sourceDocumentDate === null || (typeof cleaned.sourceDocumentDate === 'string' && !cleaned.sourceDocumentDate.trim()))) delete cleaned.sourceDocumentDate
  for (const key of ['from', 'to']) if (typeof cleaned[key] === 'string' && !cleaned[key].trim()) delete cleaned[key]
  if (!Array.isArray(row.sources)) return cleaned
  row = cleaned
  const sources = row.sources.map(entry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry
    const kept = {}
    for (const [key, value] of Object.entries(entry)) {
      if (typeof value === 'string' && !value.trim()) continue
      kept[key] = value
    }
    return kept
  })
  return { ...row, sources }
}

export function sanitizeRows(name, rows) {
  if (!Array.isArray(rows)) return { docs: [], dropped: 0, droppedRows: [] }
  const docs = []
  const droppedRows = []
  for (const raw of rows) {
    const row = dropBlankSourceKeys(raw)
    const problem = rowProblem(name, row)
    if (problem) droppedRows.push({ id: typeof row?.id === 'string' ? row.id : '', name: typeof row?.name === 'string' ? row.name : '', reason: problem })
    else docs.push(row)
  }
  return { docs, dropped: droppedRows.length, droppedRows }
}

// The predicate a pack client hands to `accept`: the envelope has already been checked by the client, so this only
// decides whether the payload is worth keeping. An empty set is a real publication ("no overrides"); a set with
// nothing usable in it is a damaged one.
export function packRowsAcceptable(name) {
  return body => {
    if (!body || !Array.isArray(body.rows)) return false
    if (body.rows.length === 0) return true
    return sanitizeRows(name, body.rows).docs.length > 0
  }
}

// A published settings document (appContent, brandReference) travels as a pack too. Its validator already exists and
// is the one the dashboard uses, so this only refuses a document that arrived damaged: one that exists, whose items
// are all rejected, and which is therefore not the same thing as an empty publication.
export function packDocumentAcceptable(validate) {
  return body => {
    if (!body || !body.document || typeof body.document !== 'object') return false
    const result = validate(body.document)
    if (!result) return false
    const items = Array.isArray(result.items) ? result.items : Array.isArray(result.rows) ? result.rows : null
    if (!items) return true
    if (items.length > 0) return true
    return !(Number(result.rejected) > 0)
  }
}
