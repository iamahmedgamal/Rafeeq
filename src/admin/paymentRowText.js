// The amount on its own is not checkable: the owner compares a transfer against a currency, and the row used to
// leave it implied by the method. A missing amount says so instead of printing empty brackets.
export const paymentAmount = item => {
  const amount = Number(item?.amount)
  if (!Number.isFinite(amount) || amount <= 0) return 'المبلغ مش مسجّل'
  return `${amount} ${item?.currency || ''}`.trim()
}
// A code with no usage counters printed «0/undefined». A missing counter is a missing value, not a zero.
export const usageText = code => {
  const used = code?.usedCount === null || code?.usedCount === undefined || !Number.isFinite(Number(code.usedCount)) ? null : Number(code.usedCount)
  const max = code?.maxUses === null || code?.maxUses === undefined || !Number.isFinite(Number(code.maxUses)) ? null : Number(code.maxUses)
  if (used === null && max === null) return 'مش مسجّل'
  if (max === null) return `${used} مرة`
  return `${used === null ? 'مش مسجّل' : used} من ${max}`
}
