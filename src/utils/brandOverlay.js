import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../data/boycottBrandReference.js'
import { canonicalBrandKey } from '../data/brandAliases.js'
import { hasArabicIndicDigits } from './dataValidation.js'

// Brand-reference rows published from the dashboard (settings/brandReference). They are merged over the
// bundled list, so new or corrected brands reach the app without a new APK. A row with the same brand
// (by canonical key) REPLACES the bundled row. Nothing here can delete a bundled row.
export const BRAND_OVERLAY_MAX_ROWS = 400
const ROW_KEYS = ['brand', 'company', 'tier', 'source', 'checkedAt', 'note', 'prefixes', 'prefixBasis']
export const CLEAR_TIERS = ['egypt-local-verified', 'not-boycotted-verified']
const text = (value, max) => typeof value === 'string' && value.trim() && value.trim().length <= max && !/[<>\u0000-\u001f]/.test(value) && !hasArabicIndicDigits(value) ? value.trim() : ''
const day = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value
export const brandOverlayTiers = () => Object.keys(BOYCOTT_TIERS)

// Curated GS1 company prefixes (9 to 12 digits) a brand row may list. Used only for the unknown-barcode brand fallback.
export const BRAND_PREFIX_MIN = 9, BRAND_PREFIX_MAX = 12
// The least evidence a prefix may rest on: three catalogue products carrying it.
export const BRAND_PREFIX_MIN_PRODUCTS = 3
export function cleanPrefixes(list) {
  if (!Array.isArray(list) || list.length > 8) return null
  const out = []
  for (const value of list) {
    if (typeof value !== 'string' || !new RegExp('^[0-9]{' + BRAND_PREFIX_MIN + ',' + BRAND_PREFIX_MAX + '}$').test(value)) return null
    if (!out.includes(value)) out.push(value)
  }
  return out
}
const VERDICT_KINDS = ['boycott', 'clear', 'primary']
export const tierHasVerdict = tier => VERDICT_KINDS.includes(BOYCOTT_TIERS[tier]?.kind)
const companyKey = value => String(value || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
// Returns a list of problems; empty means the prefix data is safe to use.
// A prefix claimed by two brands, a prefix on a row with no verdict, or a company whose rows disagree is a conflict.
export function brandPrefixConflicts(rows) {
  const problems = [], claims = []
  for (const row of rows) for (const prefix of row.prefixes || []) claims.push({ prefix, key: canonicalBrandKey(row.brand), row })
  for (const claim of claims) {
    if (!tierHasVerdict(claim.row.tier)) problems.push(`${claim.row.brand}: prefix ${claim.prefix} on a row without a verdict`)
    const sameCompany = rows.filter(other => companyKey(other.company) === companyKey(claim.row.company))
    if (sameCompany.some(other => BOYCOTT_TIERS[other.tier]?.kind !== BOYCOTT_TIERS[claim.row.tier]?.kind))
      problems.push(`${claim.row.brand}: company has rows with different verdict kinds`)
  }
  for (let i = 0; i < claims.length; i++) for (let j = i + 1; j < claims.length; j++) {
    const a = claims[i], b = claims[j]
    if (a.key !== b.key && (a.prefix.startsWith(b.prefix) || b.prefix.startsWith(a.prefix))) problems.push(`${a.row.brand} and ${b.row.brand} share prefix ${a.prefix}`)
  }
  return [...new Set(problems)]
}

export function brandOverlayRow(input, today = new Date().toISOString().slice(0, 10)) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  if (Object.keys(input).some(key => !ROW_KEYS.includes(key))) return null
  const brand = text(input.brand, 80), company = text(input.company, 140), tier = input.tier, source = text(input.source, 400)
  if (!brand || !company || !Object.hasOwn(BOYCOTT_TIERS, tier) || !canonicalBrandKey(brand)) return null
  let url
  try { url = new URL(source) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  if (!day(input.checkedAt) || input.checkedAt > today) return null
  const row = { brand, company, tier, source: url.href, checkedAt: input.checkedAt }
  if (input.note !== undefined && input.note !== '') {
    const note = text(input.note, 900)
    if (!note) return null
    row.note = note
  }
  // A "not boycotted" verdict must say what it rests on; a bare green label is worse than no label.
  if (input.prefixes !== undefined) {
    const prefixes = cleanPrefixes(input.prefixes)
    if (!prefixes) return null
    if (prefixes.length) {
      // A prefix ships with how it was built: it is inferred from the product catalogue, and the row says which
      // catalogue and how many products carry it. Without that basis the inference is dropped, but the row and
      // its verdict stand - a thin or unexplained number must not take the brand's judgement down with it.
      const basis = input.prefixBasis
      const source = basis && text(basis.source, 300)
      const counts = basis && basis.counts
      const keys = counts && typeof counts === 'object' && !Array.isArray(counts) ? Object.keys(counts) : []
      const supported = !!source && keys.length === prefixes.length && prefixes.every(p => keys.includes(p))
        && prefixes.every(p => Number.isInteger(counts[p]) && counts[p] >= BRAND_PREFIX_MIN_PRODUCTS)
      if (supported) {
        row.prefixes = prefixes
        row.prefixBasis = { source, counts: Object.fromEntries(prefixes.map(p => [p, counts[p]])) }
      }
    }
  }
  if (CLEAR_TIERS.includes(tier) && (row.note || '').length < 30) return null
  return row
}

export function normalizeBrandOverlay(input, today) {
  if (input === null || input === undefined) return { schemaVersion: 1, rows: [] }
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.schemaVersion !== 1 || !Array.isArray(input.rows)) return null
  if (Object.keys(input).some(key => !['schemaVersion', 'rows', 'version', 'publishedAt'].includes(key))) return null
  if (input.rows.length > BRAND_OVERLAY_MAX_ROWS) return null
  const rows = [], seen = new Set()
  for (const raw of input.rows) {
    const row = brandOverlayRow(raw, today)
    const key = row && canonicalBrandKey(row.brand)
    if (!row || seen.has(key)) return null
    seen.add(key)
    rows.push(row)
  }
  if (brandPrefixConflicts(mergeBrandReference(BOYCOTT_BRAND_REFERENCE, rows)).length) return null
  return { schemaVersion: 1, rows }
}

// Tolerant reader for the app: a damaged document means "no overlay", never a crash and never a half-applied list.
export const safeBrandOverlayRows = input => normalizeBrandOverlay(input)?.rows || []

export function mergeBrandReference(bundled, overlayRows) {
  if (!overlayRows?.length) return bundled
  const replaced = new Set(overlayRows.map(row => canonicalBrandKey(row.brand)))
  return [...bundled.filter(row => !replaced.has(canonicalBrandKey(row.brand))), ...overlayRows]
}

export function brandOverlayDiff(bundled, currentOverlay, nextRows) {
  const base = mergeBrandReference(bundled, currentOverlay)
  const byKey = new Map(base.map(row => [canonicalBrandKey(row.brand), row]))
  return nextRows.map(row => {
    const before = byKey.get(canonicalBrandKey(row.brand))
    const same = before && ['company', 'tier', 'source', 'checkedAt', 'note'].every(key => (before[key] || '') === (row[key] || '')) && JSON.stringify(before.prefixes || []) === JSON.stringify(row.prefixes || [])
    return { row, before: before || null, status: !before ? 'new' : same ? 'same' : 'replace' }
  })
}

// Parses pasted JSON: an array of rows, or {rows:[...]}. Returns {rows, errors}; one bad row blocks publishing.
export function parseBrandRows(text) {
  let data
  try { data = JSON.parse(text) } catch { return { rows: [], errors: ['الصيغة مش JSON صحيح.'] } }
  const list = Array.isArray(data) ? data : data?.rows
  if (!Array.isArray(list) || !list.length) return { rows: [], errors: ['لازم مصفوفة صفوف أو {"rows":[…]}.'] }
  const rows = [], errors = [], seen = new Set()
  list.forEach((raw, index) => {
    const row = brandOverlayRow(raw)
    const key = row && canonicalBrandKey(row.brand)
    if (!row) errors.push(`الصف ${index + 1}: بيانات ناقصة أو غير صالحة (${raw?.brand || 'بدون اسم'}). الشرائح الخضرا لازم يبقى ليها ملاحظة بالأساس (30 حرف على الأقل) والمصدر https.`)
    else if (seen.has(key)) errors.push(`الصف ${index + 1}: العلامة ${row.brand} مكررة في البيانات اللي لصقتها.`)
    else { seen.add(key); rows.push(row) }
  })
  return { rows, errors }
}

