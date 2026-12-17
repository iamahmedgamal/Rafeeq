import { apiUrl } from './apiBase.js'
import { FX_CACHE_KEY, FX_CACHE_TTL, exchangeCacheState, normalizeExchangeResponse } from './exchangeRates.js'

const WEATHER_KEY = 'rafeeq_weather_cache_v2'
const WEATHER_TTL = 2 * 60 * 60 * 1000 // 2 hours

function readCache(key, ttl) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.ts) return null
    return { ...parsed, fresh: Date.now() - parsed.ts < ttl }
  } catch {
    return null
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, ts: Date.now() }))
  } catch {}
}

function wmoToArabic(code) {
  if (code === 0) return 'سماء صافية'
  if (code <= 3) return 'غائم جزئياً'
  if (code <= 48) return 'شبورة / ضباب'
  if (code <= 67) return 'أمطار خفيفة'
  if (code <= 77) return 'ثلج'
  if (code <= 82) return 'زخات مطر'
  if (code <= 86) return 'زخات ثلج'
  if (code >= 95) return 'عواصف رعدية'
  return 'تقلبات جوية'
}

const placeRequests = new Map()
// The city and the country the fix falls in, from one reverse geocode. The country matters for the
// prayer times: a person who only shares a location still has a country whose published table the
// times should follow (data/prayerCountryOverrides.js), and the provider's own zone for those
// coordinates is the second opinion the caller compares against.
export async function resolveDevicePlace(lat,lng) {
  const key=`${lat.toFixed(2)},${lng.toFixed(2)}`
  if(placeRequests.has(key))return placeRequests.get(key)
  if(placeRequests.size>=12)placeRequests.delete(placeRequests.keys().next().value)
  const request=(async()=>{
    try{
      const response=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=ar`,{
        headers:{'Accept-Language':'ar'},signal:AbortSignal.timeout(3500)
      })
      if(response.ok){
        const {address}=await response.json()
        // The city a person would name, not the neighbourhood under it. Nominatim keeps the city in
        // `city` in most countries and in `province` in Turkey, while `town`, `suburb` and `quarter`
        // name the district inside it: a fix in Ankara answered town «ألتنداغ» and province «Ankara»,
        // and with the district first the screen named a neighbourhood nobody recognises.
        const pick=(...keys)=>{for(const k of keys){const v=address?.[k];if(typeof v==='string'&&v.trim())return v.trim()}return ''}
        const city=pick('city','province','municipality','town','village','city_district','district','county','state_district','suburb','quarter','neighbourhood','hamlet','state','region')
        // The country stays a code: the prayer table and the picker key off it, and a name would not match.
        const country=typeof address?.country_code==='string'?address.country_code.toUpperCase():''
        if((typeof city==='string'&&city)||country)return { city: typeof city==='string'?city:'', country }
      }
    }catch{}
    placeRequests.delete(key)
    return { city:'', country:'' }
  })()
  placeRequests.set(key,request)
  return request
}

export async function resolveDeviceCity(lat,lng) {
  const { city } = await resolveDevicePlace(lat,lng)
  return city
}

export async function fetchLocalWeather(coords = null) {
  const hasCoords = coords && Number.isFinite(Number(coords.lat)) && Number.isFinite(Number(coords.lng))
  // No coordinates means no known place: show no weather rather than borrowing Cairo's for the person's own location.
  if (!hasCoords) return null
  const lat = Number(coords.lat)
  const lng = Number(coords.lng)
  const coordTag = `${lat.toFixed(2)},${lng.toFixed(2)}`
  const rawCached = readCache(WEATHER_KEY, WEATHER_TTL)
  const cached = rawCached && Number.isFinite(Number(rawCached.temp)) && typeof rawCached.label === 'string' && rawCached.label.trim() && typeof rawCached.city === 'string' && rawCached.city.trim() ? rawCached : null
  const age = cached ? Date.now() - cached.ts : -1
  if (cached && age >= 0 && age < WEATHER_TTL && cached.coordTag === coordTag && Boolean(cached.isGps) === Boolean(hasCoords)) {
    return { ...cached, fromCache: true }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 5000)
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=auto`,
      { signal: ctrl.signal }
    )
    clearTimeout(timer)
    if (!res.ok) throw new Error('weather_http')
    const json = await res.json()
    // Missing readings are missing, never 0 / clear sky (native parity):
    // fail into the stale same-place cache below, or null so the strip hides.
    const tempRaw = json?.current?.temperature_2m
    const codeRaw = json?.current?.weather_code
    if (tempRaw == null || codeRaw == null || !Number.isFinite(Number(tempRaw)) || !Number.isFinite(Number(codeRaw))) throw new Error('weather_no_reading')
    const temp = Math.round(Number(tempRaw))
    const code = Number(codeRaw)
    let city = coords.city || (cached?.coordTag === coordTag ? cached?.city : '')
    if (!city) city = await resolveDeviceCity(lat, lng)
    if (!city) city = 'موقعك الحالي'
    const payload = {
      temp,
      label: wmoToArabic(code),
      city,
      coordTag,
      isGps: !!hasCoords,
      updatedAt: new Date().toISOString()
    }
    writeCache(WEATHER_KEY, payload)
    return { ...payload, fromCache: false }
  } catch {
    clearTimeout(timer)
    return cached?.coordTag === coordTag && Boolean(cached.isGps) === Boolean(hasCoords) ? { ...cached, fromCache: true, stale: true } : null
  }
}

let exchangeRequest = null
export function fetchExchangeRates(options = {}) {
  if (exchangeRequest) return exchangeRequest
  exchangeRequest = loadExchangeRates(options).finally(() => { exchangeRequest = null })
  return exchangeRequest
}

async function loadExchangeRates({ getToken } = {}) {
  const cached = exchangeCacheState(readCache(FX_CACHE_KEY, FX_CACHE_TTL))
  if (cached?.fresh) return { ...cached, fromCache: true, stale: false }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  try {
    const token = getToken ? await getToken() : await (async () => {
      const { ensureAuth } = await import('../firebase.js')
      const user = await ensureAuth()
      return user.getIdToken()
    })()
    const res = await fetch(apiUrl('/api/ip?action=exchange_rates_geneh_v1'), { signal: ctrl.signal, headers: { Authorization: 'Bearer ' + token } })
    if (!res.ok) throw new Error('fx_http')
    const payload = normalizeExchangeResponse(await res.json())
    if (!payload) throw new Error('fx_invalid_or_old_source')
    writeCache(FX_CACHE_KEY, payload)
    return { ...payload, fromCache: false, stale: payload.stale === true }
  } catch {
    const fallback = exchangeCacheState(cached)
    return fallback ? { ...fallback, fromCache: true, stale: true } : null
  } finally {
    clearTimeout(timer)
  }
}

export const fetchRatesToEgp = fetchExchangeRates
