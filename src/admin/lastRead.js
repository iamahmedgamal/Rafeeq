// When a screen last read its numbers. The time lives in the screen's own state, not in a shared clock: one screen's
// refresh must never make another screen's stale numbers look fresh. A read that fails does not move the stamp, so a
// screen that says «القراءة فشلت» cannot also claim it just read something.
export const READ_STATES = ['idle', 'loading', 'ready', 'error']

// The stamp after an outcome. Only a finished read moves it; anything else keeps whatever the screen had.
export function stampLastRead(previous, outcome, now = new Date()) {
  if (outcome !== 'ready') return previous || null
  const at = now instanceof Date ? now : new Date(now)
  return Number.isFinite(at.getTime()) ? at : (previous || null)
}

// The clock time of that read, and the day as well once it is no longer today: a bare «23:10» after midnight would
// claim a read that happened yesterday.
export function lastReadLabel(at, { zone, today = new Date() } = {}) {
  const when = at instanceof Date ? at : (at ? new Date(at) : null)
  if (!when || !Number.isFinite(when.getTime())) return ''
  const stamp = zone ? { timeZone: zone } : {}
  const parts = value => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { ...stamp, ...value })
    .formatToParts(when).map(part => [part.type, part.value]))
  const time = parts({ hour: '2-digit', minute: '2-digit', hour12: false })
  const clock = `${time.hour}:${time.minute}`
  const day = parts({ day: '2-digit', month: '2-digit', year: 'numeric' })
  const now = today instanceof Date ? today : new Date(today)
  const sameDay = Number.isFinite(now.getTime())
    && new Intl.DateTimeFormat('en-GB', { ...stamp, day: '2-digit', month: '2-digit', year: 'numeric' }).format(when)
      === new Intl.DateTimeFormat('en-GB', { ...stamp, day: '2-digit', month: '2-digit', year: 'numeric' }).format(now)
  void sameDay
  return `${day.day}/${day.month}/${day.year} ${clock}`
}

// The same stamp, split: the day as a date the rest of the dashboard prints in words, and the clock on its own. Muse's
// Hijri note: this line read «19/12/2026 14:16» while every other date on the dashboard says «19 ديسمبر 2026».
export function lastReadParts(at, { zone } = {}) {
  const when = at instanceof Date ? at : (at ? new Date(at) : null)
  if (!when || !Number.isFinite(when.getTime())) return null
  const stamp = zone ? { timeZone: zone } : {}
  const parts = value => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { ...stamp, ...value })
    .formatToParts(when).map(part => [part.type, part.value]))
  const time = parts({ hour: '2-digit', minute: '2-digit', hour12: false })
  return { when, clock: `${time.hour}:${time.minute}` }
}

// The next {state, lastRead} for a screen. Kept here, pure, so the rule that a failed read never moves the stamp is
// held by a test rather than by the hook's internals.
export function nextReadSnapshot(previous, next) {
  const value = typeof next === 'function' ? next(previous.state) : next
  return { state: value, lastRead: stampLastRead(previous.lastRead, value) }
}
