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
    return String(fee.price) === next.price.trim() ? { ...fee } : { ...fee, price: next.price.trim(), state: 'unconfirmed' }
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
