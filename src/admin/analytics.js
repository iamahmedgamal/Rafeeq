// Pure analytics helpers for the dashboard. They only summarise data that really exists in
// Firestore (users, events, tickets, payments…) — no invented history.

export const DAY = 864e5

export function toDate(v) {
  if (!v) return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v
  if (typeof v === 'number') return new Date(v)
  if (typeof v === 'object' && typeof v.seconds === 'number') return new Date(v.seconds * 1000)
  if (typeof v?.toDate === 'function') return v.toDate()
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

export const isoDay = d => d.toISOString().slice(0, 10)

// [{x:'YYYY-MM-DD', y:n}] for the last `days` days ending today (UTC days).
export function dailySeries(items, getDate, days = 30, now = Date.now()) {
  const end = new Date(now)
  const buckets = new Map()
  for (let i = days - 1; i >= 0; i--) buckets.set(isoDay(new Date(end.getTime() - i * DAY)), 0)
  for (const it of items) {
    const d = toDate(getDate(it))
    if (!d) continue
    const k = isoDay(d)
    if (buckets.has(k)) buckets.set(k, buckets.get(k) + 1)
  }
  return [...buckets].map(([x, y]) => ({ x, y }))
}

export function countSince(items, getDate, ms, now = Date.now()) {
  let n = 0
  for (const it of items) { const d = toDate(getDate(it)); if (d && now - d.getTime() <= ms) n++ }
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

// Users written before Build 210 have no `provider` field: a stored email means a Google sign-in
// (the only provider the app offers), otherwise a guest.
export function providerOf(u) {
  if (u.provider) return u.provider
  return u.email ? 'google.com' : 'anonymous'
}

export function breakdown(items, keyFn, labels = {}) {
  const m = new Map()
  for (const it of items) { const k = keyFn(it) || 'unknown'; m.set(k, (m.get(k) || 0) + 1) }
  return [...m].map(([k, value]) => ({ key: k, label: labels[k] || k, value })).sort((a, b) => b.value - a.value)
}

export const PLATFORM_LABELS = { android: 'Android', ios: 'iPhone', desktop: 'كمبيوتر', web: 'متصفح' }

export function pct(a, b) { return b ? Math.round((a / b) * 100) : 0 }
