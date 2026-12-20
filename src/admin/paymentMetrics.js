export const REVIEW_STATES = ['pending', 'processing', 'approved', 'needs_info']

export function summarizePayments(requests) {
  const totals = { pendingCount: 0, EGP: 0, USD: 0 }
  for (const { status = 'pending', isTest, currency, amount } of requests) {
    if (REVIEW_STATES.includes(status)) totals.pendingCount++
    if (!isTest && (status === 'activated' || status === 'code_sent') && ['EGP', 'USD'].includes(currency)) {
      const value = Number(amount)
      if (Number.isFinite(value) && value > 0) totals[currency] += Math.round(value * 100)
    }
  }
  totals.EGP /= 100
  totals.USD /= 100
  return totals
}

export const AGED_FALLBACK_LIMIT = 500

export function isMissingIndexError(error) {
  return String(error?.code || '').split('/').at(-1) === 'failed-precondition'
}

// Fallback when the compound index is not active. rows are the newest old requests, at most `limit`.
// Fewer rows than the limit means every old request was read, so the count is exact.
// A full page means older ones were not read, so the count is only a lower bound.
export function agedPaymentsFallback(rows, limit = AGED_FALLBACK_LIMIT) {
  const list = Array.isArray(rows) ? rows : []
  const count = list.filter(row => REVIEW_STATES.includes(row?.status)).length
  return { count, scanned: list.length, partial: list.length >= limit }
}

// A proof whose alert never reached an owner is a request nobody was told about. alertedCount is written when the
// alert runs, so this counts from the request documents rather than trusting that delivery worked.
export function unannouncedAged(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter(row => REVIEW_STATES.includes(row?.status) && !(Number(row?.alertedCount) > 0)).length
}
