export const REVIEW_STATES = ['pending', 'processing', 'approved', 'needs_info']

export function summarizePayments(requests) {
  const totals = { pendingCount: 0, EGP: 0, USD: 0 }
  for (const { status = 'pending', isTest, currency, amount } of requests) {
    if (REVIEW_STATES.includes(status)) totals.pendingCount++
    if (!isTest && (status === 'activated' || status === 'code_sent') && ['EGP', 'USD'].includes(currency)) {
      const value = Number(amount)
      if (Number.isFinite(value) && value > 0) totals[currency] += value
    }
  }
  return totals
}
