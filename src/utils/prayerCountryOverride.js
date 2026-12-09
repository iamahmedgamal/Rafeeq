// Applying a country's own published table over the provider's computation.
//
// The provider answers a rounded "HH:MM", so a precaution margin cannot be added to it: ten minutes
// on 11:48 is 11:58 where the published table says 11:57. The times a country's table sets
// differently are therefore computed from the sun for the place and the day (prayerSolar.js) and
// floored to the minute, which is what the published tables do. Flooring never shows a time earlier
// than the table's own arithmetic, and the precaution minutes stay whole inside the margin.
import { PRAYER_OVERRIDES, PRAYER_OVERRIDE_AR } from '../data/prayerCountryOverrides.js'
import { solarDay, clockMinutes, timeSuffix } from './prayerSolar.js'

export function countryOverride(code) {
  const key = String(code || '').toUpperCase()
  return key ? PRAYER_OVERRIDES[key] || null : null
}

// How the screen names what the country's table adds: «احتياط 10 دقائق للظهر والمغرب، وزاوية العشاء 16°».
export function overrideDetail(override) {
  if (!override) return ''
  const parts = []
  const minutes = Object.entries(override.ihtiyat || {})
  if (minutes.length) {
    const byValue = new Map()
    for (const [key, value] of minutes) {
      const names = byValue.get(value) || []
      names.push(PRAYER_OVERRIDE_AR[key] || key)
      byValue.set(value, names)
    }
    const named = [...byValue].map(([value, names]) => {
      const joined = names.map((name, index) => index === 0 ? `لل${name.replace(/^ال/, '')}` : name).join(' و')
      return `${value} دقائق ${joined}`
    })
    parts.push(`احتياط ${named.join('، و')}`)
  }
  if (Number.isFinite(override.fajrAngle)) parts.push(`وزاوية الفجر ${override.fajrAngle}°`)
  if (Number.isFinite(override.ishaAngle)) parts.push(`وزاوية العشاء ${override.ishaAngle}°`)
  return parts.join('، ')
}

// A copy of the day's timings with the country's own times in place. Anything the override does not
// name is left exactly as the provider answered it.
export function applyCountryOverride(timings, override, { dateKey, latitude, longitude, timezone } = {}) {
  if (!override || !timings || typeof timings !== 'object') return timings
  const sun = solarDay({ dateKey, latitude, longitude, timezone })
  if (!sun) return timings
  const next = { ...timings }
  const write = (key, minutes) => {
    const value = clockMinutes(minutes, timeSuffix(timings[key]))
    if (value) next[key] = value
  }
  if (Number.isFinite(override.fajrAngle)) {
    write('Fajr', sun.timeAtAngle(-override.fajrAngle, false))
  }
  if (Number.isFinite(override.ihtiyat?.Dhuhr) && Number.isFinite(sun.transit)) {
    write('Dhuhr', sun.transit + override.ihtiyat.Dhuhr)
  }
  if (Number.isFinite(override.ihtiyat?.Maghrib) && Number.isFinite(sun.sunset)) {
    write('Maghrib', sun.sunset + override.ihtiyat.Maghrib)
  }
  if (Number.isFinite(override.ishaAngle)) {
    write('Isha', sun.timeAtAngle(-override.ishaAngle, true))
  }
  return next
}
