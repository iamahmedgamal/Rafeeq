// Which adhkar set is due right now. The sets are not a clock habit: the morning set runs from
// Fajr to Maghrib and the evening set from Maghrib to Fajr, both taken from the prayer times the
// app already computed for the person's own city, so the switch moves with the season and the
// place instead of happening at a fixed hour.
import { localDateKey, prayerInstant } from './prayerCalendar.js'

export const ADHKAR_MORNING = 'أذكار الصباح'
export const ADHKAR_EVENING = 'أذكار المساء'

// Returns the set that is due, or null when there are no usable times (the caller then keeps
// whatever it was showing instead of guessing).
export function adhkarPeriodFor(now, timings, timezone) {
  const time = now instanceof Date ? now : new Date(now)
  if (Number.isNaN(time.getTime())) return null
  const dateKey = localDateKey(time, timezone)
  const fajr = prayerInstant(dateKey, timings?.Fajr, timezone)
  const maghrib = prayerInstant(dateKey, timings?.Maghrib, timezone)
  if (!fajr || !maghrib || maghrib <= fajr) return null
  if (time < fajr) return ADHKAR_EVENING
  return time < maghrib ? ADHKAR_MORNING : ADHKAR_EVENING
}
