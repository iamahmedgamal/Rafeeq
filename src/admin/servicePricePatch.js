import { isValidHttpsUrl } from '../utils/dataValidation.js'

// A price a person typed by hand needs a page anyone can open. A name alone cannot be checked later, so the screen
// refuses it before it becomes a stored number: this is the same rule the service editor applies to a fee change.
export const priceSourceError = source =>
  isValidHttpsUrl(String(source || '').trim()) ? '' : 'تعديل سعر محتاج رابط HTTPS للمصدر، مش اسم بس. الصق رابط الصفحة اللي فيها السعر.'

// A manual price entry is not an official field review. Never carry old fee evidence
// onto new amounts or drop per-row metadata from untouched fees.
export function servicePricePatch(current, nextFees, source, recordedAt) {
  if (!current || !Array.isArray(current.fees) || !Array.isArray(nextFees) || current.fees.length !== nextFees.length || typeof source !== 'string' || !source.trim()) throw new Error('invalid-price-edit')
  const fees = current.fees.map((fee, index) => {
    const next = nextFees[index]
    if (!fee || !next || fee.label !== next.label || typeof next.price !== 'string' || !next.price.trim()) throw new Error('invalid-price-edit')
    if (String(fee.price) === next.price.trim()) return { ...fee }
    // Muse #42: a hand-typed amount is a new number, so it carries the page it was read from and it stops claiming
    // the old verification. Keeping `verified: true` from the row that held the old amount published the typed number
    // on the public site as an official figure (verifiedGuideFees keeps only verified rows).
    return {
      ...fee,
      price: next.price.trim(),
      state: 'unconfirmed',
      verified: false,
      sourceUrl: source.trim(),
      sourceDate: String(recordedAt || '').slice(0, 10)
    }
  })
  const changed = fees.some((fee, index) => String(current.fees[index].price) !== String(fee.price))
  if (!changed) return null
  return {
    fees,
    checkedFields: (Array.isArray(current.checkedFields) ? current.checkedFields : []).filter(field => !['fees', 'current-tariff'].includes(field)),
    unresolvedFields: [...new Set([...(Array.isArray(current.unresolvedFields) ? current.unresolvedFields : []), 'fees', 'current-tariff'])],
    priceEdit: { source: source.trim(), recordedAt, verification: 'unconfirmed' }
  }
}
