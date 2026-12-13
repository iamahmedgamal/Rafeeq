// The sun for one place and one day, in local clock minutes.
//
// Why this exists: the times on the screen come from the provider, and the provider answers a
// rounded "HH:MM". A country whose published table differs by a precaution margin or by a different
// Isha angle cannot be reached by adding minutes to that rounded string: adding ten minutes to
// 11:48 gives 11:58 where the published table says 11:57, because the real transit is 11:47.97. So
// the two or three times a country's own table sets differently are computed here, and every other
// time still comes from the provider.
//
// Checked 09/12/2026 against the provider for Sanaa on 16/11/2026: this reproduces its transit
// (11:47.97), sunset (17:30.15), sunrise (06:05.79), Fajr at 18 degrees (04:51.25), Asr with shadow
// factor 1 (15:04.52) and Isha at 17 degrees (18:40.38) to the minute.
const RAD = Math.PI / 180
const toDeg = rad => rad / RAD

const julianDay = (year, month, day) => {
  let y = year
  let m = month
  if (m <= 2) { y -= 1; m += 12 }
  const a = Math.floor(y / 100)
  const b = 2 - a + Math.floor(a / 4)
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 + 0.5
}

function sunPosition(jd) {
  const T = (jd - 2451545.0) / 36525
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
  const C = Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T))
    + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T)
    + Math.sin(3 * M * RAD) * 0.000289
  const trueLongitude = L0 + C
  const omega = 125.04 - 1934.136 * T
  const apparentLongitude = trueLongitude - 0.00569 - 0.00478 * Math.sin(omega * RAD)
  const meanObliquity = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60
  const obliquity = meanObliquity + 0.00256 * Math.cos(omega * RAD)
  const declination = toDeg(Math.asin(Math.sin(obliquity * RAD) * Math.sin(apparentLongitude * RAD)))
  const y = Math.tan(obliquity * RAD / 2) ** 2
  const equationOfTime = 4 * toDeg(
    y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD)
    + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD)
    - 0.5 * y * y * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD)
  )
  return { declination, equationOfTime }
}

// How far the clock in `timezone` runs ahead of UTC on that day, in minutes.
function zoneOffsetMinutes(dateKey, timezone) {
  const [y, m, d] = String(dateKey || '').split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d) || !timezone) return null
  let parts
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(new Date(Date.UTC(y, m - 1, d, 12, 0, 0)))
  } catch { return null }
  const read = type => Number(parts.find(part => part.type === type)?.value)
  const hour = read('hour')
  const minute = read('minute')
  const day = read('day')
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || !Number.isFinite(day)) return null
  return hour * 60 + minute - 720 + (day - d) * 1440
}

// Local clock minutes (may sit outside 0..1440 for a place whose date differs from the input's) for
// the day's solar transit, its apparent sunset, and any altitude above or below the horizon.
export function solarDay({ dateKey, latitude, longitude, timezone }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) return null
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
  const offset = zoneOffsetMinutes(dateKey, timezone)
  if (offset === null) return null
  const [y, m, d] = String(dateKey).split('-').map(Number)
  const { declination, equationOfTime } = sunPosition(julianDay(y, m, d))
  const transit = 720 - 4 * longitude - equationOfTime + offset
  const phi = latitude * RAD
  const dec = declination * RAD
  const hourAngle = altitude => {
    const cosine = (Math.sin(altitude * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))
    if (!Number.isFinite(cosine) || cosine > 1 || cosine < -1) return null
    return toDeg(Math.acos(cosine))
  }
  const at = (altitude, after) => {
    const angle = hourAngle(altitude)
    return angle === null ? null : transit + (after ? 1 : -1) * angle * 4
  }
  // Asr is not an angle of the sun but a shadow: when an object's shadow is `shadow` times its own length. The
  // sun's altitude at that moment depends on how far the place is from the sun's declination, so it is computed
  // here where the declination is already known rather than guessed at from outside.
  const timeAtAsr = (shadow = 1) => {
    const altitude = toDeg(Math.atan(1 / (shadow + Math.tan(Math.abs(phi - dec)))))
    return at(altitude, true)
  }
  return {
    transit,
    sunset: at(-0.833, true),
    sunrise: at(-0.833, false),
    timeAtAngle: at,
    timeAtAsr,
  }
}

// "HH:MM" from local clock minutes, keeping the provider's suffix when there is one, so a replaced
// time reads exactly like the times around it.
//
// `round` is how the fraction of a minute is taken, and it is not a display detail: every time this
// app prints opens or closes a prayer window, and a minute printed before the event has started is a
// minute a person can pray in and be early. A window that opens is rounded up ('up'); a window that
// closes is floored ('down'). The epsilon keeps an exact minute exact under the ceiling.
//
// 'nearest' is for a whole day computed on the device: there is no window to protect, and the thing
// the time is compared with is a published table. Dar al-Ifta's own daily table for ten Egyptian
// towns, and the provider's calendar for six cities over 2026, both print the nearest minute — the
// measurement is in docs/PRAYER-LOCAL.md, and rounding either way instead would put the app a minute
// away from the mosque on most days.
export function clockMinutes(minutes, suffix = '', round = 'down') {
  if (!Number.isFinite(minutes)) return ''
  const raw = ((minutes % 1440) + 1440) % 1440
  const total = (round === 'up' ? Math.ceil(raw - 1e-9) : round === 'nearest' ? Math.round(raw) : Math.floor(raw)) % 1440
  const hour = Math.floor(total / 60)
  const minute = total - hour * 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}${suffix}`
}

export function timeSuffix(value) {
  const match = String(value || '').match(/^\d{1,2}:\d{2}(.*)$/)
  return match ? match[1] : ''
}
