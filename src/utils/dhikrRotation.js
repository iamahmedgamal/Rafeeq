// The dhikr of the day belongs to the place, not to the phone and not to UTC. A UTC day count flips
// at midnight UTC, which is 03:00 in Riyadh and 12:00 at UTC-12, so for those hours the widget showed
// yesterday's dhikr. This rotates on the place's own date instead, by the same rule the native widget
// uses (days since 1970-01-01 of that date, modulo the list length), so the two widgets agree.

/** Days since 1970-01-01 for a YYYY-MM-DD key, or null when the key is not a date. */
export function epochDay(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''))
  if (!m) return null
  const day = Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000)
  return Number.isFinite(day) ? day : null
}

/** The place's own date at an instant. A zone the runtime does not know gives nothing, never the phone's date. */
function dateKeyIn(zone, now) {
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(now)
  } catch {
    return ''
  }
}

/**
 * The dhikr index for the place's date at `now`. -1 means there is no place to rotate on, and the
 * caller draws nothing rather than falling back to a UTC count.
 */
export function dhikrIndexFor(zone, now = new Date(), size) {
  if (!zone || !(size > 0)) return -1
  const day = epochDay(dateKeyIn(zone, now))
  if (day === null) return -1
  return ((day % size) + size) % size
}

/** The day's dhikr entry for the place, or null when there is no place. */
export function dhikrFor(zone, now = new Date(), list) {
  const index = dhikrIndexFor(zone, now, Array.isArray(list) ? list.length : 0)
  return index < 0 ? null : list[index] || null
}
