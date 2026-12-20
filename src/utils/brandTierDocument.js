// The words on the brand reference: the seventeen tier labels the person reads when a brand is classified. They live in
// the code today, so rewording one is a release. This makes the wording readable from settings/brandTiers, with the code
// list as the floor: no document, a failed read or a document that would relabel a classification all end at the words
// the app ships with.
//
// A document may reword a tier. It may not reclassify one: `kind` and `tone` decide colour and verdict and they belong to
// the code, so a document whose kind or tone differs from the code's for that id is refused whole rather than half
// applied. A tier missing from the document keeps its code words.
import { BOYCOTT_TIERS } from '../data/boycottBrandReference.js'

export const BRAND_TIER_IDS = Object.freeze(Object.keys(BOYCOTT_TIERS))
export const BRAND_TIER_KINDS = Object.freeze(['unknown', 'boycott', 'clear', 'identity', 'primary', 'press'])
export const BRAND_TIER_TONES = Object.freeze(['neutral', 'boycott', 'clear', 'unknown', 'pressure'])
export const BRAND_TIER_LABEL_MAX = 240

const cleanLabel = value => {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  if (!text || text.length > BRAND_TIER_LABEL_MAX) return ''
  if (/[<>\u0000-\u001f]/.test(text)) return ''
  return text
}

/** {tiers:{id:{ar,en}}} when the document is usable, null when it is not. Anything doubtful falls to the code words. */
export function normalizeBrandTierDocument(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const rows = value.tiers
  const entries = Array.isArray(rows)
    ? rows.map(row => [row && row.id, row])
    : rows && typeof rows === 'object' ? Object.entries(rows) : null
  if (!entries || !entries.length) return null
  const tiers = {}
  for (const [id, row] of entries) {
    if (!BRAND_TIER_IDS.includes(id)) return null
    if (!row || typeof row !== 'object') return null
    const ar = cleanLabel(row.ar), en = cleanLabel(row.en)
    if (!ar || !en) return null
    const code = BOYCOTT_TIERS[id]
    if (row.kind !== undefined && row.kind !== code.kind) return null
    if (row.tone !== undefined && row.tone !== code.tone) return null
    tiers[id] = { ar, en, kind: code.kind, tone: code.tone }
  }
  return { tiers }
}

/** The vocabulary the app shows: the document's words over the code's, per tier. */
export function brandTierVocabulary(documentValue) {
  const normalized = normalizeBrandTierDocument(documentValue)
  const out = {}
  for (const id of BRAND_TIER_IDS) {
    const code = BOYCOTT_TIERS[id]
    const words = normalized && normalized.tiers[id]
    out[id] = { ar: words ? words.ar : code.ar, en: words ? words.en : code.en, kind: code.kind, tone: code.tone }
  }
  return out
}
