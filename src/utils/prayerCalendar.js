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
  const months = [new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth()+1, 1)]
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude)
  const days = await Promise.all(months.map(async month => {
    const query = new URLSearchParams({ method:'5', month:String(month.getMonth()+1), year:String(month.getFullYear()) })
    if (hasCoords) { query.set('latitude', String(latitude)); query.set('longitude', String(longitude)) }
    else { query.set('city',city); query.set('country','Egypt') }
    const response = await fetch(`https://api.aladhan.com/v1/${hasCoords?'calendar':'calendarByCity'}?${query}`, { signal })
    if (!response.ok) throw new Error('Prayer calendar unavailable')
    const payload = await response.json()
    if (!Array.isArray(payload.data)) throw new Error('Invalid prayer calendar')
    return payload.data.map(day => {
      const [d,m,y] = String(day.date?.gregorian?.date || '').split('-')
      return { dateKey:`${y}-${m}-${d}`, timezone:day.meta?.timezone || 'Africa/Cairo', timings:day.timings }
    }).filter(day => /^\d{4}-\d{2}-\d{2}$/.test(day.dateKey))
  }))
  return days.flat()
}
