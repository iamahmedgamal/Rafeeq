import { deviceTimeZone, fetchPrayerCalendar, localDateKey } from './prayerCalendar.js'
import { resolveDeviceCity, resolveDevicePlace } from './freeApis.js'
import { applyCountryOverride, countryOverride } from './prayerCountryOverride.js'
import { PRAYER_CITY_COORDS, prayerCityLabel } from './prayerCities.js'
import { prayerCountry } from '../data/prayerCountries.js'
import { prayerCountryCities } from '../data/prayerCountryCities.js'
import { countryForTimeZone } from '../data/timeZoneCountries.js'
import { applyHighLatitudeToDays, readHighLatitudeRule } from './highLatitude.js'
import { localMethodId, localPrayerDays, localTimeZone } from './prayerLocal.js'
import { prayerTableVersion } from '../data/prayerMethodParams.js'
import { asrShadowFactor, readAsrSchool } from './asrSchool.js'
import { localeRegion, resolvePrayerCountry } from './deviceCountry.js'

const snapshotKey = 'rafeeq_prayer_times'
const calendarKey = 'rfq_prayer_calendar'
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback }
  catch { return fallback }
}
const requests = new Map()

export function prayerCityPreference() {
  const city=read('rafeeq_prayer_city','Cairo')
  const mode=read('rafeeq_prayer_city_mode','')
  return mode==='manual'||(!mode&&city!=='Cairo')?city:''
}

export function prayerCountryCityPreference() {
  const key = read('rafeeq_prayer_country_city', '')
  return typeof key === 'string' ? key : ''
}

// A phone's own time zone names the country it is in when there is no fix and no country was
// picked, so a user in Riyadh is not shown Cairo times under a banner naming Cairo. Egypt is left to
// the city path below, and a zone the app does not know leaves the Cairo fallback exactly as it was.
export function inferredCountryCode(zone = deviceTimeZone()) {
  const code = countryForTimeZone(zone)
  return code && code !== 'EG' && prayerCountry(code) ? code : ''
}

// The zone names a city as well as a country (Asia/Riyadh). Where that country ships a city list
// and the zone's own city is in it, the times are computed for that city, so a phone in Riyadh does
// not get Jeddah's times. The country's own row stays the fallback when the city is not in the list.
export function inferredPlace(zone = deviceTimeZone()) {
  const code = inferredCountryCode(zone)
  if (!code) return { code: '', city: '' }
  const cityPart = String(zone || '').split('/').pop().replace(/_/g, ' ').trim()
  const match = cityPart ? prayerCountryCities(code).find(entry => entry.en === cityPart || entry.ar === cityPart) : null
  return { code, city: match ? match.ar : '' }
}

export function prayerLocation(city, pos, country = '', countryCity = '', methodOverride = '', asrSchool = readAsrSchool()) {
  // A country chosen from the picker wins over both: it brings its own coordinates and the method
  // the provider applies there, so the screen shows the method actually used and the user can change it.
  const row = country ? prayerCountry(country) : null
  // A method the user picked on the screen wins over the country's default. It is part of the cache
  // key (the city tag) so a cached snapshot from another method is never shown for this one.
  const picked = Number(methodOverride) || null
  // The Asr school rides on the location and into the snapshot, so a cached Shafi'i day is
  // never shown to a person who picked Hanafi, or the other way round. The city itself stays
  // the plain city: coordinates and labels are looked up by it.
  const school = asrSchool === 'hanafi' ? 'hanafi' : ''
  if (row) {
    // A city picked under that country keeps the country's method and only moves the coordinates,
    // so a user in Riyadh or Makkah is not limited to the row's own city.
    const pick = countryCity ? prayerCountryCities(row.code).find(entry => entry.ar === countryCity) : null
    if (pick) {
      return { latitude: pick.lat, longitude: pick.lng, method: picked || row.method, countryCode: row.code, city: `country:${row.code}:${pick.ar}${picked ? `#m${picked}` : ''}`, asrSchool: school,
        countryName: row.name, cityName: pick.ar, coordTag: `${pick.lat.toFixed(2)},${pick.lng.toFixed(2)}`,
        qiblaCoordTag: `${pick.lat.toFixed(2)},${pick.lng.toFixed(2)}` }
    }
    return { latitude: row.lat, longitude: row.lng, method: picked || row.method, countryCode: row.code, city: `country:${row.code}${picked ? `#m${picked}` : ''}`, asrSchool: school,
      countryName: row.name, cityName: row.city || '',
      coordTag: `${row.lat.toFixed(2)},${row.lng.toFixed(2)}`,
      qiblaCoordTag: `${row.lat.toFixed(2)},${row.lng.toFixed(2)}` }
  }
  const coords = !city && pos?.ok && Number.isFinite(pos.lat) && Number.isFinite(pos.lng)
    ? { latitude: pos.lat, longitude: pos.lng } : {}
  const coordTag = coords.latitude === undefined ? '' : `${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`
  // The times on this screen are already computed from PRAYER_CITY_COORDS when there is no fix, so the qibla card
  // can use the same coordinates. It is a separate field on purpose: coordTag is what marks a location as a GPS
  // fix, and it decides the calculation method, the timezone check, the device label and the reverse geocode.
  const cityCoords = PRAYER_CITY_COORDS[city || 'Cairo']
  const qiblaCoordTag = coordTag || (cityCoords ? `${cityCoords[0].toFixed(2)},${cityCoords[1].toFixed(2)}` : '')
  return { ...coords, ...(picked ? { method: picked } : {}), city: city || 'Cairo', asrSchool: school, coordTag, qiblaCoordTag }
}

// The fields a prayer snapshot carries about where it was computed. One place, so the two snapshot paths cannot
// drift and so the qibla coordinate is testable without a network call.
export function prayerSnapshotFields(location, gov) {
  return {
    city: location.city,
    asrSchool: location.asrSchool || '',
    // The high-latitude rule that divided these days' nights, stamped like the Asr school:
    // a cached day divided by one rule is never shown after the person picks another.
    highLatitudeRule: readHighLatitudeRule(),
    coordTag: location.coordTag,
    qiblaCoordTag: location.qiblaCoordTag || '',
    locationIsGps: Boolean(location.coordTag),
    gov
  }
}

// What the prayers screen prints for a chosen country: the country, then the city the times are
// computed for. The coordinates stay in coordTag, which is a cache key and never shown.
function countryPlace(location) {
  if (!location.countryName) return ''
  return location.cityName ? `${location.countryName} · ${location.cityName}` : location.countryName
}

export function prayerCountryPreference() {
  const code = read('rafeeq_prayer_country', '')
  return typeof code === 'string' && prayerCountry(code) ? code : ''
}

export function readCachedPrayerSchedule() {
  const snapshot=read(snapshotKey,null), calendar=read(calendarKey,[])
  const rejectedLegacyGps=Boolean(snapshot?.locationIsGps||snapshot?.coordTag)&&snapshot?.timezoneVersion!==2
  return rejectedLegacyGps?{snapshot:null,calendar:[],rejectedLegacyGps:true}:{snapshot,calendar:Array.isArray(calendar)?calendar:[],rejectedLegacyGps:false}
}

const offlineNow = () => typeof navigator !== 'undefined' && navigator.onLine === false

// Today's times computed on the device from the place the app already knows. The provider is asked
// afterwards and replaces them when it answers; this is what the screen has until then, and all it
// has when nothing answers at all.
//
// The country's published table and the high-latitude rule are applied to a computed day exactly as
// they are applied to the provider's: the person follows one table, whichever way the numbers arrived.
function deviceSchedule(location, now = new Date(), cachedZone = '') {
  const timezone = localTimeZone(location, cachedZone, now)
  if (!timezone) return null
  const coords = Number.isFinite(location.latitude) && Number.isFinite(location.longitude)
    ? [location.latitude, location.longitude]
    : PRAYER_CITY_COORDS[location.city] || null
  if (!coords) return null
  const method = localMethodId(location, timezone)
  const today = localDateKey(now, timezone)
  let calendar = localPrayerDays({ startDateKey: today, latitude: coords[0], longitude: coords[1], timezone, method, asrFactor: asrShadowFactor(location.asrSchool) })
  if (!calendar) return null
  const code = String(location.countryCode || countryForTimeZone(timezone) || '').toUpperCase()
  const override = countryOverride(code)
  if (override) {
    calendar = calendar.map(day => {
      const timings = applyCountryOverride(day.timings, override, { dateKey: day.dateKey, latitude: coords[0], longitude: coords[1], timezone })
      return timings === day.timings ? day : { ...day, countryTable: code, timings }
    })
  }
  calendar = applyHighLatitudeToDays(calendar, { latitude: coords[0], longitude: coords[1], rule: readHighLatitudeRule(), asrFactor: asrShadowFactor(location.asrSchool) })
  const current = calendar.find(day => day.dateKey === today)
  if (!current) return null
  const snapshot = { ...current, timezoneVersion: 2, source: 'device', prayerTable: prayerTableVersion(),
    ...prayerSnapshotFields(location, countryPlace(location) || (location.coordTag ? 'حسب موقع الجهاز' : prayerCityLabel(location.city))) }
  return { snapshot, calendar, refreshed: true }
}

export function readPrayerSchedule(location, now = new Date()) {
  const cached=readCachedPrayerSchedule(),{snapshot}=cached
  // A saved day belongs to the prayer table it was computed with. When the panel publishes a corrected
  // angle or a precaution minute, the stamp stops matching and the day is computed again here, in the same
  // session, instead of the screen showing the old angle until the calendar rolls over.
  if (snapshot?.city === location.city && (snapshot.coordTag || '') === location.coordTag
    && (snapshot.asrSchool || '') === (location.asrSchool || '')
    && (snapshot.highLatitudeRule || 'seventh') === readHighLatitudeRule()
    && (snapshot.source !== 'device' || snapshot.prayerTable === prayerTableVersion())
    && Boolean(snapshot.locationIsGps) === Boolean(location.coordTag)) return cached
  // Nothing saved for this place: the device's own computation is the first paint, so the card has
  // today's times before any network call finishes. A rejected legacy GPS snapshot is not a place to
  // compute over — the caller is mid-migration and must not see new times on top of the old ones.
  if (cached.rejectedLegacyGps) return { snapshot: null, calendar: [], rejectedLegacyGps: true }
  const device = deviceSchedule(location, now)
  return device
    ? { snapshot: device.snapshot, calendar: device.calendar, rejectedLegacyGps: false, local: true }
    : { snapshot: null, calendar: [], rejectedLegacyGps: false }
}

export function loadPrayerSchedule(location, now = new Date()) {
  const cached = readPrayerSchedule(location, now)
  const today = localDateKey(now, cached.snapshot?.timezone || deviceTimeZone())
  // A provider answer for today with days still ahead of it is the corrected state. A device
  // computation is not: the provider is asked again on the next open, so a phone that was offline at
  // noon and online at night ends up showing the provider's own times and the table that belongs to
  // them.
  if (cached.snapshot?.source !== 'device' && cached.snapshot?.dateKey === today && (cached.snapshot?.prayerTable || prayerTableVersion()) === prayerTableVersion() && cached.calendar?.some(day => day.dateKey > today)) {
    return Promise.resolve(cached)
  }
  // The cached month already carries today's row: a new day with no network must not leave the
  // screen empty while the times sit in localStorage.
  const cachedDay = cached.calendar?.find(day => day.dateKey === today)
  const key = JSON.stringify([location.city, location.coordTag, today, location.asrSchool || '', readHighLatitudeRule(), prayerTableVersion()])
  if (requests.has(key)) return requests.get(key)
  const promise = (async () => {
    const device = deviceSchedule(location, now, cached.snapshot?.timezone || '')
    let calendar
    try {
      if (offlineNow()) throw new Error('No connection')
      // A device answer is already in hand, so the provider gets a shorter wait: a bad connection
      // must not hold the card for fifteen seconds when the times are already known.
      calendar = await fetchPrayerCalendar(location, now, AbortSignal.timeout(device ? 8000 : 15000))
    } catch (error) {
      if (cachedDay) {
        const offlineSnapshot = { ...cachedDay, timezoneVersion: 2, prayerTable: cachedDay.prayerTable || cached.snapshot?.prayerTable || prayerTableVersion(),
          ...(cached.snapshot?.source === 'device' || cachedDay.computed === 'device' ? { source: 'device' } : {}),
          ...prayerSnapshotFields(location, countryPlace(location) || cached.snapshot?.gov || (location.coordTag ? 'حسب موقع الجهاز' : prayerCityLabel(location.city))),
          offline: true }
        return { snapshot: offlineSnapshot, calendar: cached.calendar, refreshed: false }
      }
      // Nothing saved and nobody answering: the device's own times are the honest answer, and the
      // screen says where they came from.
      if (device) return { ...device, offline: true }
      throw error
    }
    const devicePlace = location.coordTag ? await resolveDevicePlace(location.latitude, location.longitude) : { city:'', country:'' }
    const deviceCity = devicePlace.city
    // A fix with no country picked still has a country, and that country's own published table is
    // what the times follow. The provider's zone for those coordinates names it, and the reverse
    // geocode confirms it. When the two disagree the fix sits on a border this app cannot settle, so
    // the times stay the provider's and the screen asks for the country instead of guessing.
    let days = calendar
    let countryAmbiguous = false
    let deviceCountry = ''
    if (!location.countryCode && location.coordTag) {
      const zoneCountry = countryForTimeZone(days[0]?.timezone || '')
      const geoCountry = devicePlace.country
      // A zone name is not a country: at a border it can name the neighbour, and the screen would then show
      // that neighbour's table and method to someone who never left their own country. When the phone's own
      // country and the geocoder agree, that country wins over the zone name (utils/deviceCountry.js).
      const decided = resolvePrayerCountry({ zoneCountry, geocoded: geoCountry, locale: localeRegion() })
      countryAmbiguous = decided.ambiguous
      deviceCountry = decided.source === 'device' ? decided.code : ''
      if (deviceCountry && deviceCountry !== String(zoneCountry || '').toUpperCase()) {
        // The times already fetched carry the zone's method. Fetch again with the country's own method, and if
        // that fails the first answer stands: a wrong method for one screen beats no times at all.
        try {
          const again = await fetchPrayerCalendar({ ...location, method: prayerCountry(deviceCountry)?.method ?? null, countryCode: deviceCountry }, now, AbortSignal.timeout(15000))
          if (Array.isArray(again) && again.length) days = again
        } catch {}
      }
      if (!countryAmbiguous) {
        const code = decided.code
        const override = countryOverride(code)
        if (override) {
          // A day is marked with the country's table only when that table replaced at least one time: the override
          // hands back the provider's own object when it could not compute, and naming the country over the
          // provider's numbers claims a source the times did not come from.
          days = days.map(day => {
            const timings = applyCountryOverride(day.timings, override, { dateKey: day.dateKey, latitude: location.latitude, longitude: location.longitude, timezone: day.timezone })
            return timings === day.timings ? day : { ...day, countryTable: code, timings }
          })
        }
      }
    }
    // Above the polar circle the provider's Fajr and Isha can be missing, or land on the same minute as
    // another prayer. The rule the person chose fills them in; a day it cannot fill carries a warning
    // instead of a time, and the screen and the scheduler both refuse to use it.
    days = applyHighLatitudeToDays(days, { latitude: location.latitude, longitude: location.longitude, rule: readHighLatitudeRule(), asrFactor: asrShadowFactor(location.asrSchool) })
    const current = days.find(day => day.dateKey === localDateKey(now, day.timezone))
    if (!current) throw new Error('Prayer schedule is missing today')
    const snapshot = { ...current, timezoneVersion: 2, prayerTable: prayerTableVersion(), ...(countryAmbiguous ? { countryAmbiguous: true } : {}),
      ...(deviceCountry ? { deviceCountry } : {}),
      ...prayerSnapshotFields(location, countryPlace(location) || (location.coordTag ? (deviceCity || 'حسب موقع الجهاز') : prayerCityLabel(location.city))) }
    return { snapshot, calendar: days, refreshed: true }
  })().finally(() => requests.delete(key))
  requests.set(key, promise)
  return promise
}

export function savePrayerSchedule({ snapshot, calendar }) {
  try {
    localStorage.setItem(snapshotKey, JSON.stringify(snapshot))
    localStorage.setItem(calendarKey, JSON.stringify(calendar))
  } catch {}
}
