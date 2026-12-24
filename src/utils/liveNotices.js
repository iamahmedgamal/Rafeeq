// Live in-app notices: what is true right now, shown inside the app while it is open.
//
// Android does not draw a push while the app is in the foreground, and a person who has just opened
// Rafeeq does not need an OS notification anyway. What they need is the one thing that is true at this
// minute: the prayer has just come in, the adhkar window is open, tonight is the night before a fast.
//
// The rule is the same as for the notifications themselves: one notice at a time, nothing invented,
// nothing that would not make the day slightly better. Every notice carries a key so the app can
// remember it was shown and never repeat it.

import { localDateKey, prayerInstant } from './prayerCalendar.js'
import { buildDailyEvents } from './dailyEvents.js'
import { ADHAN_ADVICE } from '../data/adhanCopy.js'

// How long after the adhan the notice still makes sense, and how long an adhkar window stays open.
export const PRAYER_JUST_ARRIVED_MINUTES = 12
export const ADHKAR_WINDOW_MINUTES = 45
// The fasting notice stays up for the evening it was meant for, not all night.
export const FASTING_WINDOW_MINUTES = 180

const PRAYERS = [
  ['Fajr', 'الفجر'],
  ['Dhuhr', 'الظهر'],
  ['Asr', 'العصر'],
  ['Maghrib', 'المغرب'],
  ['Isha', 'العشاء']
]

function minutesOf(hhmm) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

// Same rule the notification scheduler uses. Kept local so this module has no plugin imports and can
// be tested outside the app shell. The timezone is the one the prayer times were computed for, so the
// quiet hours follow the place, not the phone's clock.
function wallMinutes(at, timezone) {
  if (timezone) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at)
      const get = t => Number((parts.find(p => p.type === t) || {}).value)
      const h = get('hour'), m = get('minute')
      if (Number.isFinite(h) && Number.isFinite(m)) return h * 60 + m
    } catch {}
  }
  return at.getHours() * 60 + at.getMinutes()
}

export function inQuietHours(at, quietHours, timezone) {
  if (!quietHours?.enabled) return false
  const start = minutesOf(quietHours.from || '23:00')
  const end = minutesOf(quietHours.to || '06:30')
  if (start === null || end === null || start === end) return false
  const cur = wallMinutes(at, timezone)
  return start < end ? cur >= start && cur < end : cur >= start || cur < end
}

// One notice for this moment, or null. `seenKey` is the key of the last notice the app already showed.
export function dueLiveNotice({ now = new Date(), snapshot = {}, calendar = [], templates = [], prefs = {}, seenKey = '' } = {}) {
  const timezone = snapshot.timezone || ''
  const today = localDateKey(now, timezone)
  const list = Array.isArray(calendar) ? calendar : []
  const day = list.find(d => d && d.dateKey === today) ||
    (snapshot.dateKey === today && snapshot.timings ? { dateKey: today, timings: snapshot.timings, timezone } : null)
  if (!day || !day.timings) return null

  const quiet = inQuietHours(now, prefs.quietHours, timezone)

  // 1. A prayer that has just come in. This is the one thing a person opens the app for at that minute.
  for (const [key, label] of PRAYERS) {
    if (prefs.prayers && prefs.prayers[key] === 'off') continue
    const at = prayerInstant(today, day.timings[key], timezone)
    if (!at) continue
    const mins = (now.getTime() - at.getTime()) / 60000
    if (mins < 0 || mins > PRAYER_JUST_ARRIVED_MINUTES) continue
    const notice = {
      key: `prayer-${today}-${key}`,
      title: `حان الآن موعد أذان ${label}`,
      body: ADHAN_ADVICE,
      targetTab: 'worship'
    }
    return notice.key === seenKey ? null : notice
  }

  // 2. The evening before a fast, and 3. the adhkar that follow a prayer. Both come from the same
  // builder the notification scheduler uses, so the app can never say two different things about one day.
  // Built from the start of the day, not from now: the builder drops events that are already past, and
  // here the past few minutes are exactly what we are asking about. The windows below decide what is
  // still worth showing.
  const dayStart = prayerInstant(today, '00:00', timezone) || new Date(`${today}T00:00:00Z`)
  const { events } = buildDailyEvents({
    days: [day],
    calendar: list.length ? list : [day],
    snapshot: { ...snapshot, timezone },
    templates: Array.isArray(templates) ? templates.filter(t => t && t.enabled !== false && t.prayerAnchor) : [],
    now: dayStart
  })

  const fast = events.find(e => e.slot === 'fasting' && now.getTime() - e.at.getTime() >= 0 && now.getTime() - e.at.getTime() <= FASTING_WINDOW_MINUTES * 60000)
  if (fast && !quiet) {
    const notice = { key: `fasting-${today}`, title: fast.title, body: fast.body || '', targetTab: 'worship' }
    return notice.key === seenKey ? null : notice
  }

  // The adhkar ignore quiet hours on purpose: they hang off a prayer the person is already being
  // alerted for, and with the default 23:00-06:30 quiet hours the morning adhkar would otherwise never
  // be seen in winter. A person who wants neither switches the category off.
  const adhkar = events.find(e => (e.slot === 'adhkarMorning' || e.slot === 'adhkarEvening') &&
    now.getTime() - e.at.getTime() >= 0 && now.getTime() - e.at.getTime() <= ADHKAR_WINDOW_MINUTES * 60000)
  if (adhkar) {
    const notice = { key: `adhkar-${today}-${adhkar.slot}`, title: adhkar.title, body: adhkar.body || '', targetTab: 'worship' }
    return notice.key === seenKey ? null : notice
  }

  return null
}
