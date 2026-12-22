import { PRAYER_CITY_COORDS } from './prayerCities.js'
import { applyCountryOverride, countryOverride } from './prayerCountryOverride.js'
import { wt } from './worshipI18n.js'
export const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']

export function localDateKey(now = new Date(), timezone) {
  if (timezone) {
    try {
      return new Intl.DateTimeFormat('sv-SE', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
    } catch {}
  }
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
}

// The phone's own zone. Used wherever a missing prayer timezone used to fall back to
// Cairo, so an unknown zone shows the person's real zone instead of Egypt's.
export function deviceTimeZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch { return '' }
}

export function prayerInstant(dateKey, time, timezone = deviceTimeZone()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null
  const match = String(time || '').match(/^(\d{2}):(\d{2})/)
  if (!match || +match[1] > 47 || +match[2] > 59) return null
  // Above the polar circle in summer the sunset is after midnight: Maghrib 24:03 means 00:03 tomorrow, and the
  // clock keeps the day it belongs to instead of placing it a day early.
  const dayOffset = Math.floor(Number(match[1]) / 24)
  const clockHour = Number(match[1]) % 24
  const target = Date.parse(`${dateKey}T${String(clockHour).padStart(2, '0')}:${match[2]}:00Z`) + dayOffset * 86400000
  try {
    const format = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23' })
    let instant = target
    for (let i=0;i<3;i++) {
      const p = Object.fromEntries(format.formatToParts(new Date(instant)).map(x=>[x.type,x.value]))
      const wall = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`)
      instant += target-wall
    }
    return new Date(instant)
  } catch { return null }
}

// Minutes on the day's own clock, or null when the value is not a time this file can read.
const dayMinutes = value => {
  const match = String(value || '').match(/^(\d{1,2}):([0-5]\d)/)
  if (!match) return null
  const hour = Number(match[1])
  if (hour > 47) return null
  return hour * 60 + Number(match[2])
}

// `limit` is how many upcoming days to return. Seven is the default the screens use; the notification
// scheduler asks for a longer horizon (see PRAYER_HORIZON_DAYS in utils/notificationPrefs.js).
//
// A day ends at 23:59 as it always has - this is the DISPLAY rule, so dropping today's card at Isha time would
// blank the times screen every evening - or at its own last time when that is later: a high-latitude day can
// carry Maghrib or Isha like 24:30, a real time on the next morning, and closing the day at 23:59 hid that Isha
// while it was still ahead. (Native fix/prayer-sync 83cd0fb, same rule on both sides.)
export function upcomingPrayerDays(days, now = new Date(), limit = 7) {
  const keep = Number.isSafeInteger(limit) && limit > 0 ? limit : 7
  return (Array.isArray(days) ? days : []).filter(day => {
    const last = Math.max(0, ...Object.values(day?.timings || {}).map(dayMinutes).filter(v => v !== null))
    const endMinutes = Math.max(last, 23 * 60 + 59)
    const end = prayerInstant(
      day.dateKey,
      `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`,
      day.timezone,
    )
    return end && end > now
  }).sort((a,b)=>a.dateKey.localeCompare(b.dateKey)).slice(0,keep)
}

export async function fetchPrayerCalendar({ latitude, longitude, city = 'Cairo', method = null, countryCode = '', asrSchool = '' }, now = new Date(), signal) {
  // A country with its own published table sets the times, not the provider's computation: the
  // person follows the adhan of their own country (data/prayerCountryOverrides.js).
  const override = countryOverride(countryCode)
  const byGps = Number.isFinite(latitude) && Number.isFinite(longitude)
  if (!byGps && PRAYER_CITY_COORDS[city]) {
    ;[latitude, longitude] = PRAYER_CITY_COORDS[city]
  }
  const [year, month] = localDateKey(now, byGps ? 'UTC' : 'Africa/Cairo').split('-').map(Number)
  const months = [new Date(Date.UTC(year, month-1, 1)), new Date(Date.UTC(year, month, 1))]
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude)
  const fetchMonth = async month => {
    const query = new URLSearchParams({ month:String(month.getUTCMonth()+1), year:String(month.getUTCFullYear()) })
    // Manual Egyptian cities always use the Egyptian Survey Authority method. GPS mode omits
    // the method so AlAdhan applies the calculation method of the country the person is in
    // (verified 03/12/2026: Cairo coords -> method 5, Riyadh coords -> method 4 Umm Al-Qura).
    // A country chosen from the picker carries its own method, taken from the provider's answer for
    // that country, so the picker and GPS mode cannot disagree about the calculation.
    const chosenMethod = method === null || method === undefined || method === '' ? null : Number(method)
    if (Number.isFinite(chosenMethod)) query.set('method', String(chosenMethod))
    else if (!byGps) query.set('method','5')
    // Asr school is the person's explicit pick (utils/asrSchool.js). Shafi'i is the provider's own
    // default, so only Hanafi is sent and the default request stays exactly what it was.
    if (asrSchool === 'hanafi') query.set('school', '1')
    if (hasCoords) { query.set('latitude', String(latitude)); query.set('longitude', String(longitude)) }
    else { query.set('city',city); query.set('country','Egypt') }
    const response = await fetch(`https://api.aladhan.com/v1/${hasCoords?'calendar':'calendarByCity'}?${query}`, { signal })
    if (!response.ok) throw new Error('Prayer calendar unavailable')
    const payload = await response.json()
    if (!Array.isArray(payload.data)) throw new Error('Invalid prayer calendar')
    if (!byGps && payload.data.some(d => d?.meta?.timezone && d.meta.timezone !== 'Africa/Cairo')) throw new Error('Prayer calendar returned a non-Egypt timezone')
    return payload.data.map(day => {
      const [d,m,y] = String(day.date?.gregorian?.date || '').split('-')
      const timezone = day.meta?.timezone || (!byGps ? 'Africa/Cairo' : '')
      try { if (!timezone) throw new Error('missing'); new Intl.DateTimeFormat('en', {timeZone:timezone}).format(now) } catch { throw new Error('Invalid prayer calendar timezone') }
      const methodId = Number(day.meta?.method?.id)
      const method = Number.isFinite(methodId) ? { id: methodId, name: String(day.meta?.method?.name || '') } : null
      const dateKey = `${y}-${m}-${d}`
      const timings = applyCountryOverride(day.timings, override, { dateKey, latitude, longitude, timezone })
      // The day is marked with the country's table only when that table is what its times are. An override that
      // could not compute (no place, no zone) hands back the provider's own object, and a day carrying the country's
      // name over the provider's numbers names a source the times did not come from.
      return { dateKey, timezone, timings, hijri:day.date?.hijri?.date || '', date:day.date?.readable || '', method, ...(override && timings !== day.timings ? { countryTable: countryCode.toUpperCase() } : {}) }
    }).filter(day => /^\d{4}-\d{2}-\d{2}$/.test(day.dateKey))
  }
  const days = (await Promise.all(months.map(fetchMonth))).flat()
  const zones = new Set(days.map(day=>day.timezone))
  if (zones.size !== 1) throw new Error('Inconsistent prayer calendar timezone')
  const timezone = days[0]?.timezone
  if (!timezone) throw new Error('Empty prayer calendar')
  const today = localDateKey(now,timezone)
  // West of UTC, the first hours of a month still belong to the previous month.
  if (byGps && !days.some(day=>day.dateKey===today)) {
    const [y,m]=today.split('-').map(Number)
    const extra=await fetchMonth(new Date(Date.UTC(y,m-1,1)))
    if(extra.some(day=>day.timezone!==timezone))throw new Error('Inconsistent prayer calendar timezone')
    days.push(...extra)
  }
  return days
}


// Arabic labels for AlAdhan calculation methods, shown in the method line of the prayers screen.
// Method ids and names checked against api.aladhan.com/v1/methods on 05/12/2026: 0-5, 7-23 (no 6), plus 99 custom.
export const PRAYER_METHODS_AR = {
  0:"الشيعة الإثنا عشرية", 1:"جامعة كراتشي", 2:"الجمعية الإسلامية لأمريكا الشمالية (ISNA)",
  3:"رابطة العالم الإسلامي", 4:"أم القرى بمكة المكرمة", 5:"الهيئة المصرية العامة للمساحة",
  7:"جامعة طهران", 8:"منطقة الخليج", 9:"الكويت", 10:"قطر", 11:"سنغافورة", 12:"فرنسا",
  13:"تركيا", 14:"روسيا", 15:"لجنة الرؤية الشرعية", 16:"دبي", 17:"ماليزيا", 18:"تونس",
  19:"الجزائر", 20:"إندونيسيا", 21:"المغرب", 22:"البرتغال (لشبونة)", 23:"الأردن (وزارة الأوقاف)"
}

export function prayerMethodLabel(method) {
  const id = Number(method?.id)
  return Number.isFinite(id) && PRAYER_METHODS_AR[id] ? wt(PRAYER_METHODS_AR[id]) : ''
}

export function formatPrayerTime(value, lang = 'ar') {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/)
  if (!match || Number(match[1]) > 47 || Number(match[2]) > 59) return '—'
  const hour = Number(match[1]) % 24
  const clock = `${hour % 12 || 12}:${match[2]}`
  if (lang === 'en') return `${clock} ${hour < 12 ? 'AM' : 'PM'}`
  return wt("{clock} {ampm}", {clock: (clock), ampm: (hour < 12 ? wt("ص") : wt("م"))})
}
