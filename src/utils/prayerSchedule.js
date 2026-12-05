import { deviceTimeZone, fetchPrayerCalendar, localDateKey } from './prayerCalendar.js'
import { resolveDeviceCity } from './freeApis.js'
import { prayerCityLabel } from './prayerCities.js'

export const PRAYER_TIMEZONE = 'Africa/Cairo'
const snapshotKey = 'rafeeq_prayer_times'
const calendarKey = 'rfq_prayer_calendar'
const asrSchoolKey = 'rafeeq_prayer_asr_school'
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

// Asr school: 0 = jumhur (Shafi'i/Maliki/Hanbali), 1 = Hanafi. AlAdhan's own default is jumhur, so 0 keeps
// every existing user's times unchanged; the person switches it from the prayers screen.
export function prayerAsrSchool() {
  return read(asrSchoolKey,'')==='hanafi'?1:0
}

export function setPrayerAsrSchool(school) {
  try { localStorage.setItem(asrSchoolKey, JSON.stringify(Number(school)===1?'hanafi':'')) } catch {}
}

export function prayerLocation(city, pos) {
  const coords = !city && pos?.ok && Number.isFinite(pos.lat) && Number.isFinite(pos.lng)
    ? { latitude: pos.lat, longitude: pos.lng } : {}
  const coordTag = coords.latitude === undefined ? '' : `${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`
  return { ...coords, city: city || 'Cairo', coordTag, school: prayerAsrSchool() }
}

export function readCachedPrayerSchedule() {
  const snapshot=read(snapshotKey,null), calendar=read(calendarKey,[])
  const rejectedLegacyGps=Boolean(snapshot?.locationIsGps||snapshot?.coordTag)&&snapshot?.timezoneVersion!==2
  return rejectedLegacyGps?{snapshot:null,calendar:[],rejectedLegacyGps:true}:{snapshot,calendar:Array.isArray(calendar)?calendar:[],rejectedLegacyGps:false}
}
export function readPrayerSchedule(location) {
  const cached=readCachedPrayerSchedule(),{snapshot}=cached
  return snapshot?.city === location.city && (snapshot.coordTag || '') === location.coordTag
    && Boolean(snapshot.locationIsGps) === Boolean(location.coordTag)
    && Number(snapshot.school || 0) === Number(location.school || 0)
    ? cached : {snapshot:null,calendar:[],rejectedLegacyGps:cached.rejectedLegacyGps}
}

export function loadPrayerSchedule(location, now = new Date()) {
  const cached = readPrayerSchedule(location)
  const today = localDateKey(now, cached.snapshot?.timezone || deviceTimeZone())
  if (cached.snapshot?.dateKey === today && cached.calendar?.some(day => day.dateKey > today)) {
    return Promise.resolve(cached)
  }
  const key = JSON.stringify([location.city, location.coordTag, Number(location.school || 0), today])
  if (requests.has(key)) return requests.get(key)
  const promise = (async () => {
    const calendar = await fetchPrayerCalendar(location, now, AbortSignal.timeout(15000))
    const deviceCity=location.coordTag?await resolveDeviceCity(location.latitude,location.longitude):''
    const current = calendar.find(day => day.dateKey === localDateKey(now, day.timezone))
    if (!current) throw new Error('Prayer schedule is missing today')
    const snapshot = { ...current, timezoneVersion: 2, city: location.city, coordTag: location.coordTag,
      school: Number(location.school || 0), locationIsGps: Boolean(location.coordTag),
      gov: location.coordTag ? (deviceCity || 'حسب موقع الجهاز') : prayerCityLabel(location.city) }
    return { snapshot, calendar, refreshed: true }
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
