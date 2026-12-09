import { arDate } from './dateFormat.js'

// A read date on its own tells a reader when something was read, not whether that is recent. Every place
// the screen prints a read date also says how old it is, worked out from today at render time so the words
// cannot go stale the way a typed «قبل 16 يوم» would. The difference is counted in calendar days in the
// reader's own zone, so a read this morning is «النهارده» and not «امبارح» after midnight.
export function readAgeAr(iso, now = Date.now()) {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''
  const today = new Date(now)
  const dayOf = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const days = Math.round((dayOf(today) - dayOf(then)) / 86400000)
  if (days < 0) return ''
  if (days === 0) return 'النهارده'
  if (days === 1) return 'امبارح'
  if (days === 2) return 'قبل يومين'
  if (days <= 10) return `قبل ${days} أيام`
  if (days < 60) return `قبل ${days} يوم`
  const months = Math.round(days / 30)
  if (months <= 1) return 'قبل شهر'
  if (months === 2) return 'قبل شهرين'
  if (months <= 10) return `قبل ${months} أشهر`
  return `قبل ${months} شهر`
}

export const dmyAge = (iso, now = Date.now()) => {
  const age = readAgeAr(iso, now)
  return age ? `${arDate(iso)}، ${age}` : arDate(iso)
}
