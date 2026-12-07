// Pure analytics helpers for the dashboard. They only summarise data that really exists in
// Firestore (users, events, tickets, payments…) — no invented history.

export const DAY = 864e5

export function toDate(v) {
  if (v == null || v === '') return null
  const date = v instanceof Date ? v
    : typeof v?.toDate === 'function' ? v.toDate()
    : typeof v?.seconds === 'number' ? new Date(v.seconds * 1000)
    : new Date(v)
  return date instanceof Date && Number.isFinite(date.getTime()) ? date : null
}

export const ANALYTICS_TIME_ZONE = 'Africa/Cairo'
export const isoDay = (d, timeZone = ANALYTICS_TIME_ZONE) => {
  const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const part = type => parts.find(p => p.type === type).value
  return `${part('year')}-${part('month')}-${part('day')}`
}

// Calendar days in Cairo, not rolling 24-hour buckets. Noon UTC avoids local DST arithmetic.
export function dailySeries(items, getDate, days = 30, now = Date.now(), timeZone = ANALYTICS_TIME_ZONE) {
  const end = new Date(isoDay(new Date(now), timeZone) + 'T12:00:00Z')
  const buckets = new Map()
  for (let i = days - 1; i >= 0; i--) buckets.set(new Date(end.getTime() - i * DAY).toISOString().slice(0, 10), 0)
  for (const it of items) {
    const d = toDate(getDate(it))
    if (!d || d.getTime() > now) continue
    const k = isoDay(d, timeZone)
    if (buckets.has(k)) buckets.set(k, buckets.get(k) + 1)
  }
  return [...buckets].map(([x, y]) => ({ x, y }))
}

export function countSince(items, getDate, ms, now = Date.now()) {
  let n = 0
  for (const item of items) {
    const date = toDate(getDate(item))
    if (date && date.getTime() <= now && now - date.getTime() <= ms) n++
  }
  return n
}

// Previous-window comparison: how many in [now-2w, now-w) vs [now-w, now]
export function periodDelta(items, getDate, ms, now = Date.now()) {
  let cur = 0, prev = 0
  for (const it of items) {
    const d = toDate(getDate(it)); if (!d) continue
    const age = now - d.getTime()
    if (age >= 0 && age <= ms) cur++
    else if (age > ms && age <= 2 * ms) prev++
  }
  return { cur, prev, delta: cur - prev }
}

export function activeUsers(users, now = Date.now()) {
  const seen = u => u.lastSeen || u.firstSeen
  return { dau: countSince(users, seen, DAY, now), wau: countSince(users, seen, 7 * DAY, now), mau: countSince(users, seen, 30 * DAY, now) }
}

export const PROVIDER_LABELS = { 'google.com': 'Google', password: 'بريد وكلمة سر', phone: 'رقم الموبايل', anonymous: 'زائر بدون حساب', 'apple.com': 'Apple', 'facebook.com': 'Facebook', unknown: 'غير معروف' }

export function recentPresenceCount(records, now = Date.now()) {
  return countSince(records, row => row.ts, 3 * 60 * 1000, now)
}

export function userActivitySegment(user, now = Date.now()) {
  const date = toDate(user?.lastSeen || user?.firstSeen)
  if (!date || date.getTime() > now) return 'unknown'
  return now - date.getTime() <= 30 * DAY ? 'active' : 'dormant'
}

// Missing legacy provider metadata is unknown. Email presence alone does not prove a sign-in method.
export function providerOf(u) {
  return typeof u?.provider === 'string' && u.provider ? u.provider : 'unknown'
}

export function breakdown(items, keyFn, labels = {}) {
  const m = new Map()
  for (const it of items) { const k = keyFn(it) || 'unknown'; m.set(k, (m.get(k) || 0) + 1) }
  return [...m].map(([k, value]) => ({ key: k, label: labels[k] || k, value })).sort((a, b) => b.value - a.value)
}

export const PLATFORM_LABELS = { android: 'Android', ios: 'iPhone', desktop: 'كمبيوتر', web: 'متصفح', pwa: 'متصفح مثبّت', unknown: 'غير معروف' }

export function pct(a, b) { return b ? Math.round((a / b) * 100) : 0 }
