import { summarizePayments } from './paymentMetrics.js'

const member = (value, options) => options.includes(value) ? value : ''
const numeric = value => /^\d+(?:\.\d+)?$/.test(String(value)) ? Number(value) : ''
export const publicUserRow = user => [
  member(user.provider, ['google.com', 'anonymous', 'password', 'phone', 'apple.com', 'facebook.com']),
  member(user.platform, ['android', 'ios', 'web', 'pwa', 'desktop', 'unknown']),
  /^v?\d+\.\d+(?:\.\d+)?$/.test(user.appVersion) ? user.appVersion : ''
]
export const publicPaymentRow = request => [
  member(request.plan, ['monthly', 'quarterly', 'yearly', 'شهري', '3 شهور', 'سنوي']),
  member(request.method, ['instapay', 'paypal', 'InstaPay', 'PayPal']),
  numeric(request.amount),
  member(request.currency, ['EGP', 'USD']),
  member(request.status, ['pending', 'approved', 'activated', 'code_sent', 'rejected'])
]
export const publicTicketRow = ticket => [member(ticket.status || 'open', ['open', 'answered', 'closed'])]

export function dashboardReport(data, now = new Date()) {
  return {
    exportedAt: now.toISOString(),
    events: numeric(data.st?.events) === '' ? null : data.st.events,
    installs: numeric(data.st?.installs) === '' ? null : data.st.installs,
    userRecords: numeric(data.st?.usersTotal) === '' ? null : data.st.usersTotal,
    paymentSample: data.paymentsLoaded ? { size: data.payReqs.length, ...summarizePayments(data.payReqs) } : null
  }
}
