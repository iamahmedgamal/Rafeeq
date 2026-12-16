// Plan-expiry notices. One notice on the final day of the subscription, and only when the person turned the renewal
// reminder on: it is independent of the prayer/general notification toggle.
//
// This used to live in familyReminders.js, next to the medication schedule. The health hub is gone (2026-12-11), so
// the notice that said "review your medication reminders before expiry" has nothing left to point at and is removed
// with it; what remains is the plain renewal notice, which is a real feature and was never part of the health strip.
import { getNotifPrefs } from './notificationPrefs.js'
import { syncGroup } from './reminders.js'

export function proExpiryReminders(expiresAt, graceDays, policy = {}, opts = {}) {
  const end = Date.parse(expiresAt)
  if (!Number.isFinite(end)) return []
  const day = 86400000
  const final = policy.proNoticeFinalDays ?? 1
  const out = []
  // Muse 16 Dec: «باقي N يوم على انتهاء Pro» on two notices only, seven days out and one day out.
  if (opts.optIn && final > 0) {
    for (const days of [7, final]) if (!out.some(([d]) => d === days)) out.push([days, `باقي ${days} يوم على انتهاء Pro. جدّد من حسابك عشان ما يقفش.`])
  }
  return out.sort(([a], [b]) => b - a)
    .map(([days, body]) => ({ key: 'pro:' + end + ':-' + days, at: new Date(end - days * day), title: 'اشتراكك بيخلص', body, extra: { targetTab: 'profile' } }))
}

// Independent of the prayer/general notification toggle: only the opt-in switch controls the extra notice.
export const syncProExpiryNotices = (expiresAt, policy) =>
  syncGroup('pro', proExpiryReminders(expiresAt, policy.reminderGraceDays, policy, { optIn: getNotifPrefs().renewalReminders === true }))
