import { canonicalBrandKey } from '../data/brandAliases.js'
import { tierHasVerdict } from './brandOverlay.js'
import { getBrandReferenceRows, findBrandReference } from './brandPresentation.js'

// Unknown barcode -> the maker's brand verdict, only when a curated company prefix says so.
// Returns the brand reference row, or null (which means: plain unknown). Never guesses.
export function brandForBarcode(code, rows = getBrandReferenceRows(), find = findBrandReference) {
  const digits = String(code || '')
  if (!/^[0-9]{13,14}$/.test(digits)) return null
  const gtin13 = digits.length === 14 ? (digits[0] === '0' ? digits.slice(1) : '') : digits
  if (!gtin13) return null
  const keys = new Set(), hits = []
  for (const row of rows) {
    if (!row.prefixes?.some(prefix => gtin13.startsWith(prefix))) continue
    keys.add(canonicalBrandKey(row.brand)); hits.push(row)
  }
  if (keys.size !== 1) return null
  const resolved = find(hits[0].brand) || hits[0]
  return tierHasVerdict(resolved.tier) ? resolved : null
}
