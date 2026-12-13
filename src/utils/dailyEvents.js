// Event-driven worship reminders: one place that decides whether something real in the person's day
// deserves a notification. A new event is a resolver here, not a new notification system.
//
// What it refuses to do:
// - invent an occasion. Tomorrow is a fast day or it is not; an ordinary night says nothing.
// - claim anything on a day Egypt's announcement has not settled, because a fast on a possible Eid
//   is a sin, not a missed reminder.
// - repeat itself. Ramadan is announced on its first night, not on thirty.
// Times come from the prayer times the app already computed, so they follow the season and the city.

import { prayerInstant } from './prayerCalendar.js'
import { egyptHijri, isEgyptPlace, HIJRI_ESTIMATE_MARK } from './hijriEgypt.js'
import { getFastingReminder } from './worshipHelpers.js'
import { hijriApiToWords } from './dateFormat.js'

// The evening before a fast: after Isha, before sleep.
export const FASTING_AT = '21:00'
// The adhkar wait for the prayer to be prayed. A second notification at the same instant as the
// adhan is noise, and the adhkar are said after the prayer, not instead of it.
export const ADHKAR_DELAY_MINUTES = { Fajr: 20, Maghrib: 15 }

export function nextDateKey(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''))
  if (!m) return ''
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1, 12)).toISOString().slice(0, 10)
}

// The Hijri day as "DD-MM-YYYY" (the shape the app's fasting rule reads) plus whether the day is
// settled. In Egypt that is Dar al-Ifta's announcement; elsewhere the provider's own date.
export function hijriForDay(dateKey, { calendarDay = null, egypt = false } = {}) {
  if (egypt) {
    const e = egyptHijri(dateKey)
    const hasDay = e && Number.isFinite(e.day) && Number.isFinite(e.month) && Number.isFinite(e.year)
    // An estimated day still carries a date so nothing goes blank; it is not settled, so no occasion is
    // asserted on it and the caller shows it as a estimate.
    // The statement the day was read from travels with it: a screen that names an occasion on this day has to be
    // able to say which announcement fixed the month it is counting in (utils/liveLine.js puts it under the line).
    return hasDay
      ? { date: `${e.day}-${e.month}-${e.year}`, resolved: e.resolved === true, estimated: e.estimated === true, source: e.source || '', sourceKind: e.sourceKind || '' }
      : { date: '', resolved: false, source: '', sourceKind: '' }
  }
  const api = String(calendarDay?.hijri || '')
  return { date: api, resolved: /^\d{1,2}-\d{1,2}-\d{4}$/.test(api) }
}

// The Hijri date a screen prints for one day, in words: Egypt's announced row when the place is in Egypt, the
// provider's own date everywhere else. Two screens reading the same day must not answer differently, so the
// prayer tab and the home header both come through here. A day the announcement does not settle still gets a
// date, marked as an estimate, so a calculated day is never printed as the authority's statement.
// The Hijri day itself, resolved once for anything that reads it: the date line and the fasting reminder both
// come through here, so a month-start disagreement cannot put one part of the screen a day away from another.
export function dayHijri({ dateKey = '', calendarDay = null, snapshot = null } = {}) {
  return hijriForDay(dateKey, { calendarDay, egypt: isEgyptPlace(snapshot) })
}

export function hijriLineForDay({ dateKey = '', calendarDay = null, snapshot = null } = {}) {
  const day = dayHijri({ dateKey, calendarDay, snapshot })
  const words = hijriApiToWords(day.date)
  if (!words) return ''
  return day.estimated ? `${words} ${HIJRI_ESTIMATE_MARK}` : words
}

// The reminder that goes out on the evening of `dateKey` about `tomorrowKey`. Null on an ordinary
// night, and null whenever the day is not settled.
export function fastingNotice({ dateKey, tomorrowKey, tomorrowHijri, settled = true, timezone, now = new Date() }) {
  if (!settled) return null
  const at = prayerInstant(dateKey, FASTING_AT, timezone)
  if (!at || at <= now) return null
  const [hDay, hMonth] = String(tomorrowHijri || '').split('-').map(Number)
  if (!(hDay >= 1 && hDay <= 30) || !(hMonth >= 1 && hMonth <= 12)) return null
  // Ramadan: the first night says something the person does not know, the other twenty-nine do not.
  if (hMonth === 9 && hDay !== 1) return null
  // The 12th is the night before the white days, already covered by the 13th's own reminder.
  if (hDay === 12) return null
  const noon = new Date(`${tomorrowKey}T12:00:00Z`)
  if (!Number.isFinite(noon.getTime())) return null
  // getFastingReminder reads the Hijri day it is given and the weekday of `now`; passing tomorrow's
  // own noon makes its "tomorrow" wording and its Monday/Thursday rule agree with the notification.
  const reminder = getFastingReminder(tomorrowHijri, noon, 'UTC')
  if (!reminder || reminder.kind === 'boundary') return null
  // That rule also speaks about "tomorrow" on a Sunday and a Wednesday, which would be a day later
  // than the day this notification is about. Only the day's own occasions are kept here.
  // The day-before suggestion belongs on tomorrow's card, not in tonight's notice. It used to be spotted by the
  // title's first word; the title now says «صيام غدًا …», so the reminder says it itself.
  if (reminder.kind === 'sunnah' && reminder.tomorrow === true) return null
  return { at, title: reminder.title, body: reminder.detail || '', kind: reminder.kind }
}

// Morning and evening adhkar, anchored to the prayer they follow.
export function adhkarNotice({ dateKey, anchor, timings, timezone, template, now = new Date() }) {
  if (!template) return null
  const at = prayerInstant(dateKey, timings?.[anchor], timezone)
  if (!at) return null
  const shifted = new Date(at.getTime() + (ADHKAR_DELAY_MINUTES[anchor] || 0) * 60000)
  if (shifted <= now) return null
  return {
    at: shifted,
    title: template.title || '',
    body: template.body || '',
    extra: { targetTab: template.targetTab || 'worship', worshipIntent: template.worshipIntent || null }
  }
}

// Everything worth saying across a stretch of days. `usable` reports whether the Hijri date could be
// established at all, so the caller knows whether the older fixed-weekday fasting reminders should
// stand in for a device that cannot work it out.
export function buildDailyEvents({ days = [], calendar = [], snapshot = {}, templates = [], now = new Date() } = {}) {
  const egypt = isEgyptPlace(snapshot)
  const byKey = new Map((Array.isArray(calendar) ? calendar : []).filter(d => d && d.dateKey).map(d => [d.dateKey, d]))
  const anchors = [['Fajr', 'adhkarMorning'], ['Maghrib', 'adhkarEvening']]
  const events = []
  let settledDays = 0
  ;(Array.isArray(days) ? days : []).forEach((day, dayIndex) => {
    if (!day || !day.dateKey) return
    const timezone = day.timezone || snapshot.timezone || ''
    for (const [anchor, slot] of anchors) {
      const template = templates.find(t => t && t.enabled !== false && t.prayerAnchor === anchor)
      const notice = adhkarNotice({ dateKey: day.dateKey, anchor, timings: day.timings, timezone, template, now })
      if (notice) events.push({ slot, dayIndex, ...notice })
    }
    const tomorrowKey = nextDateKey(day.dateKey)
    const hijri = hijriForDay(tomorrowKey, { calendarDay: byKey.get(tomorrowKey), egypt })
    if (hijri.resolved) settledDays++
    const fast = fastingNotice({ dateKey: day.dateKey, tomorrowKey, tomorrowHijri: hijri.date, settled: hijri.resolved, timezone, now })
    if (fast) events.push({ slot: 'fasting', dayIndex, ...fast })
  })
  return { events, usable: settledDays > 0 }
}
