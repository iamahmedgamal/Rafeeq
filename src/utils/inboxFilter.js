export function toMillis(ts) {
  if (!ts) return 0
  if (typeof ts === 'number') return ts
  if (typeof ts?.seconds === 'number') return ts.seconds * 1000
  const parsed = Date.parse(ts)
  return Number.isFinite(parsed) ? parsed : 0
}

export function getOrInitFirstSeenMs(storage = typeof localStorage !== 'undefined' ? localStorage : null, nowMs = Date.now()) {
  if (!storage) return nowMs
  try {
    const existing = Number(storage.getItem('rfq_first_seen_ms'))
    if (Number.isFinite(existing) && existing > 0) return existing
    storage.setItem('rfq_first_seen_ms', String(nowMs))
    return nowMs
  } catch {
    return nowMs
  }
}

export function filterMessagesForUser(messages = [], firstSeenMs = 0, nowMs = Date.now()) {
  if (!Array.isArray(messages)) return []
  return messages.filter(m => {
    if (!m) return false
    if (m.expiresAt && toMillis(m.expiresAt) > 0 && toMillis(m.expiresAt) <= nowMs) return false
    if (m.to !== 'all') return true
    if (m.sticky === true) return true
    const msgMs = toMillis(m.ts)
    if (!msgMs) return false
    return msgMs >= firstSeenMs
  })
}
