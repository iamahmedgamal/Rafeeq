// Which country a person is standing in, when the provider's time zone name disagrees with them.
//
// The provider names a time zone for a coordinate, and a time zone name is not a country: at a border the
// name can belong to the neighbour, and the app then reads the neighbour's table, method and name off the
// screen for someone who never left their own country. The fix is not a list of border towns (that list is
// never finished and never current). It is the general rule: the phone knows which country it is in, from its
// own language region, and the geocoder says whether the fix is inside that country. When both agree, that
// country wins over the zone name.
//
// The geocoder is the same reverse lookup the prayer screen already makes for the city name, so this adds no
// request of its own.
import { prayerCountry } from '../data/prayerCountries.js'

// The region of the phone's own language: 'ar-EG' is Egypt, 'ar' alone is nothing.
export function localeRegion(languages) {
  const list = languages || (typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [])
  for (const tag of Array.isArray(list) ? list : [list]) {
    const match = String(tag || '').match(/^[A-Za-z]{2,3}(?:-[A-Za-z]{4})?[-_]([A-Za-z]{2})(?:[-_]|$)/)
    const code = match ? match[1].toUpperCase() : ''
    if (code && prayerCountry(code)) return code
  }
  return ''
}

// The country that wins, or '' when the provider's zone name stands.
//
// `geocoded` is the country the reverse geocoder put the coordinates in, `locale` is the phone's own region.
// Both have to name the same country, and it has to be a country the app ships a row for: a device set to a
// country it is not standing in must not move anyone's times.
export function deviceCountryWins({ geocoded, locale } = {}) {
  const inCountry = String(geocoded || '').toUpperCase()
  const fromPhone = String(locale || '').toUpperCase()
  if (!inCountry || !fromPhone || inCountry !== fromPhone) return ''
  return prayerCountry(inCountry) ? inCountry : ''
}

// What the prayer schedule does with the answer: the device's country takes over the table and the method,
// and the provider's zone name stops being the thing that decides.
export function resolvePrayerCountry({ zoneCountry, geocoded, locale }) {
  const wins = deviceCountryWins({ geocoded, locale })
  if (wins) return { code: wins, source: 'device', zoneCountry: String(zoneCountry || '').toUpperCase(), ambiguous: false }
  const zone = String(zoneCountry || '').toUpperCase()
  const geo = String(geocoded || '').toUpperCase()
  // No device answer: a zone name and a geocoder that disagree leave the fix on a border this app cannot
  // settle, and the screen asks for the country instead of guessing (unchanged behaviour).
  if (zone && geo && zone !== geo) return { code: '', source: 'ambiguous', zoneCountry: zone, ambiguous: true }
  return { code: zone || geo, source: zone ? 'zone' : geo ? 'geocoder' : 'none', zoneCountry: zone, ambiguous: false }
}
