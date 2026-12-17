// Prayer times computed on the device, for the place the phone already knows.
//
// The screen used to have one source for its times: the provider. A phone with no network and no day
// saved from an earlier answer had nothing to show, so a cold start in Egypt read «مفيش مواقيت
// محفوظة» over a prayer time that is a solar fact about its own coordinates. The provider is still
// the source of the method and of the correction; what it stops being is a requirement.
//
// Nothing here is invented. The angles, the Isha and Maghrib intervals and the per-prayer offsets come
// from data/prayerMethodParams.js, whose header says where each figure was read, and the arithmetic is
// the app's own (utils/prayerSolar.js), already used for the country tables. docs/PRAYER-LOCAL.md holds
// the measurement: Egypt's method against Dar al-Ifta's published table for ten towns over December
// 2026, and against the provider's calendar for six cities over the whole of 2026. Every prayer, every
// town, inside one minute.
import { clockMinutes, solarDay } from './prayerSolar.js'
import { prayerMethodParams } from '../data/prayerMethodParams.js'
import { prayerCountry } from '../data/prayerCountries.js'
import { countryForTimeZone } from '../data/timeZoneCountries.js'
import { deviceTimeZone, localDateKey } from './prayerCalendar.js'

// How many days a device calendar carries. The notification scheduler asks for thirty and the screen
// shows a week; a month and a few days means a phone that stays offline over a month boundary still
// has tomorrow.
export const LOCAL_HORIZON_DAYS = 35

// The minutes are printed the way the country's own table prints them: the nearest minute. Both
// references were measured that way (docs/PRAYER-LOCAL.md), and rounding up instead would put the app
// a minute after the mosque on most days while rounding down would put it before.
const clock = minutes => Number.isFinite(minutes) ? clockMinutes(minutes, '', 'nearest') : null

export function addDays(dateKey, count) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''))
  if (!match) return ''
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + count, 12)).toISOString().slice(0, 10)
}

// One day's five prayers plus sunrise, as "HH:MM" on the place's own clock, or null when this app
// cannot compute the method. A time the sun never reaches (a polar summer) is null, not a guess: the
// high-latitude rule fills it, and a day the rule cannot fill carries a warning instead of a clock
// (utils/highLatitude.js).
export function localTimings({ dateKey, latitude, longitude, timezone, method, asrFactor = 1 }) {
  const params = prayerMethodParams(method)
  if (!params) return null
  const sun = solarDay({ dateKey, latitude, longitude, timezone })
  if (!sun) return null
  const offset = params.offsets || {}
  const shift = (value, minutes) => Number.isFinite(value) ? value + (minutes || 0) : null
  const at = (angle, after) => Number.isFinite(angle) ? sun.timeAtAngle(-angle, after) : null
  const maghrib = params.maghribAngle !== undefined ? shift(at(params.maghribAngle, true), offset.Maghrib)
    : shift(shift(sun.sunset, params.maghribMinutes), offset.Maghrib)
  // An Isha given in minutes is counted from Maghrib, the way the provider's own rows read: Lisbon's
  // Isha is 77 minutes after its Maghrib, which is sunset + 3.
  const isha = params.ishaAngle !== undefined ? shift(at(params.ishaAngle, true), offset.Isha)
    : params.ishaMinutes !== undefined ? shift(maghrib, params.ishaMinutes)
      : null
  return {
    Fajr: clock(shift(at(params.fajrAngle, false), offset.Fajr)),
    Sunrise: clock(shift(sun.sunrise, offset.Sunrise)),
    Dhuhr: clock(shift(sun.transit, offset.Dhuhr)),
    Asr: clock(shift(sun.timeAtAsr(asrFactor === 2 ? 2 : 1), offset.Asr)),
    Maghrib: clock(maghrib),
    Isha: clock(isha),
  }
}

// The days themselves, in the shape the screens and the notification scheduler already read from a
// provider calendar: dateKey, timezone, timings, method. The Hijri date is left empty on purpose —
// Egypt's day comes from Dar al-Ifta's announcement (utils/hijriEgypt.js), and for anywhere else a
// calculated Hijri date would be this app asserting a month start nobody announced.
export function localPrayerDays({ startDateKey, latitude, longitude, timezone, method, days = LOCAL_HORIZON_DAYS, asrFactor = 1 }) {
  const params = prayerMethodParams(method)
  if (!params || !timezone) return null
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
  const calendar = []
  for (let index = 0; index < days; index++) {
    const dateKey = addDays(startDateKey, index)
    const timings = localTimings({ dateKey, latitude, longitude, timezone, method, asrFactor })
    if (!timings) continue
    calendar.push({
      dateKey, timezone, timings, hijri: '', date: dateKey,
      method: { id: Number(method), name: params.name || '' },
      computed: 'device',
    })
  }
  return calendar.length ? calendar : null
}

function zoneWorks(zone) {
  if (!zone) return false
  try { new Intl.DateTimeFormat('en', { timeZone: zone }).format(new Date()); return true } catch { return false }
}

// A zone this app can put the place's clock in. The order matters:
//   1. the zone the provider answered for this same place last time, which is the authority on it;
//   2. a fix: the phone's own zone, which is the clock of the place the phone is in;
//   3. a chosen Egyptian governorate or town: Cairo, which every Egyptian row is already queried in;
//   4. a chosen country: the phone's zone only when it names that country.
// Anything else answers '' and the app asks the provider instead of printing a clock it cannot place.
export function localTimeZone(location, cachedZone = '', now = new Date()) {
  if (zoneWorks(cachedZone)) return cachedZone
  const device = deviceTimeZone()
  if (location?.coordTag) {
    // The phone's zone is a guess about where the fix is, and a wrong guess moves every time by an
    // hour. Solar noon is the check: no place on earth has its transit before 10:00 or after 15:00 on
    // its own clock, so a zone that puts it outside that window is the wrong clock for this fix and
    // is refused rather than shown.
    if (!zoneWorks(device)) return ''
    const sun = solarDay({ dateKey: localDateKey(now, device), latitude: location.latitude, longitude: location.longitude, timezone: device })
    if (!sun || !Number.isFinite(sun.transit)) return ''
    const transit = ((sun.transit % 1440) + 1440) % 1440
    return transit >= 600 && transit <= 900 ? device : ''
  }
  if (!location?.countryCode) return 'Africa/Cairo'
  const code = String(location.countryCode).toUpperCase()
  if (code === 'EG') return 'Africa/Cairo'
  return zoneWorks(device) && countryForTimeZone(device) === code ? device : ''
}

// The method the times on this screen follow: the one picked on the screen, else the country's own
// method from the app's table (the same table the picker and the provider agree on), else the
// worldwide default this app already prints for a country with no published body. A method this app
// cannot compute comes back as is and the caller falls back to the provider.
export function localMethodId(location, timezone = '') {
  // Method 0 (Jafari) is a real method id, not "nothing picked": a > 0 test silently
  // recomputed a picked Jafari day with the country's method instead. An absent pick
  // (null/undefined/'') is what means nothing was picked.
  const raw = location?.method
  const picked = raw === null || raw === undefined || raw === '' ? NaN : Number(raw)
  if (Number.isFinite(picked) && picked >= 0) return picked
  const code = String(location?.countryCode || countryForTimeZone(timezone) || '').toUpperCase()
  const method = Number(code ? prayerCountry(code)?.method : NaN)
  if (Number.isFinite(method) && method >= 0) return method
  return timezone === 'Africa/Cairo' ? 5 : 3
}
