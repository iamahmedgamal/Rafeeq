import { PRAYER_CITY_COORDS } from './prayerCities.js'
export const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']

export function localDateKey(now = new Date(), timezone) {
  if (timezone) {
    try {
      return new Intl.DateTimeFormat('sv-SE', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
    } catch {}
  }
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
}

export function prayerInstant(dateKey, time, timezone = 'Africa/Cairo') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null
  const match = String(time || '').match(/^(\d{2}):(\d{2})/)
  if (!match || +match[1] > 23 || +match[2] > 59) return null
  const target = Date.parse(`${dateKey}T${match[1]}:${match[2]}:00Z`)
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

export function upcomingPrayerDays(days, now = new Date()) {
  return (Array.isArray(days) ? days : []).filter(day => {
    const end = prayerInstant(day.dateKey, '23:59', day.timezone)
    return end && end > now
  }).sort((a,b)=>a.dateKey.localeCompare(b.dateKey)).slice(0,7)
}

export async function fetchPrayerCalendar({ latitude, longitude, city = 'Cairo' }, now = new Date(), signal) {
  const byGps = Number.isFinite(latitude) && Number.isFinite(longitude)
  if (!byGps && PRAYER_CITY_COORDS[city]) {
    ;[latitude, longitude] = PRAYER_CITY_COORDS[city]
  }
  const [year, month] = localDateKey(now, byGps ? 'UTC' : 'Africa/Cairo').split('-').map(Number)
  const months = [new Date(Date.UTC(year, month-1, 1)), new Date(Date.UTC(year, month, 1))]
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude)
  const fetchMonth = async month => {
    const query = new URLSearchParams({ method:'5', month:String(month.getUTCMonth()+1), year:String(month.getUTCFullYear()) })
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
      return { dateKey:`${y}-${m}-${d}`, timezone, timings:day.timings, hijri:day.date?.hijri?.date || '', date:day.date?.readable || '' }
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


export function formatPrayerTime(value, lang = 'ar') {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/)
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return '—'
  const hour = Number(match[1])
  const clock = `${hour % 12 || 12}:${match[2]}`
  if (lang === 'en') return `${clock} ${hour < 12 ? 'AM' : 'PM'}`
  return `${clock.padStart(5, '0')} ${hour < 12 ? 'ص' : 'م'}`
}
