import { BOYCOTT_TIERS } from '../data/boycottBrandReference.js'
import { canonicalBrandKey } from '../data/brandAliases.js'

// Brand-reference rows published from the dashboard (settings/brandReference). They are merged over the
// bundled list, so new or corrected brands reach the app without a new APK. A row with the same brand
// (by canonical key) REPLACES the bundled row. Nothing here can delete a bundled row.
export const BRAND_OVERLAY_MAX_ROWS = 400
const ROW_KEYS = ['brand', 'company', 'tier', 'source', 'checkedAt', 'note']
const CLEAR_TIERS = ['egypt-local-verified', 'not-boycotted-verified']
const text = (value, max) => typeof value === 'string' && value.trim() && value.trim().length <= max && !/[<>\u0000-\u001f]/.test(value) ? value.trim() : ''
const day = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value
export const brandOverlayTiers = () => Object.keys(BOYCOTT_TIERS)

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
    const same = before && ['company', 'tier', 'source', 'checkedAt', 'note'].every(key => (before[key] || '') === (row[key] || ''))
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
    else if (seen.has(key)) errors.push(`الصف ${index + 1}: العلامة ${row.brand} مكررة في نفس اللصق.`)
    else { seen.add(key); rows.push(row) }
  })
  return { rows, errors }
}

