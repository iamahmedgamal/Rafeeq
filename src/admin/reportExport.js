import { summarizePayments } from './paymentMetrics.js'
import { PLATFORM_LABELS, PROVIDER_LABELS } from './analytics.js'

const member = (value, options) => options.includes(value) ? value : ''
const numeric = value => /^\d+(?:\.\d+)?$/.test(String(value)) ? Number(value) : ''
const PROVIDER_IDS = ['google.com', 'anonymous', 'password', 'phone', 'apple.com', 'facebook.com']
const PLATFORM_IDS = ['android', 'ios', 'web', 'pwa', 'desktop', 'unknown']
// The export is read by the person looking at the panel, so each pair starts with the words the screen shows. The
// provider and platform ids are a different value, not a different spelling, so each gets its own named column beside
// the readable one. The version has no such pair: the id and the words are the same, so it stands alone.
export const USER_EXPORT_HEADERS = ['طريقة التسجيل', 'معرّف طريقة التسجيل', 'نظام جهاز آخر دخول', 'معرّف النظام', 'الإصدار']
export const publicUserRow = user => {
  const provider = member(user.provider, PROVIDER_IDS)
  const platform = member(user.platform, PLATFORM_IDS)
  return [
    PROVIDER_LABELS[provider] || provider,
    provider,
    PLATFORM_LABELS[platform] || platform,
    platform,
    /^v?\d+\.\d+(?:\.\d+)?$/.test(user.appVersion) ? user.appVersion : ''
  ]
}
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
