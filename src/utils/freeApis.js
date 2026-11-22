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
  if (code <= 77) return 'أمطار متوسطة'
  if (code <= 82) return 'زخات مطر'
  return 'تقلبات جوية'
}

const placeRequests = new Map()
export async function resolveDeviceCity(lat,lng) {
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
        const city=address?.city||address?.town||address?.village||address?.state
        if(typeof city==='string'&&city)return city
      }
    }catch{}
    placeRequests.delete(key)
    return ''
  })()
  placeRequests.set(key,request)
  return request
}

export async function fetchLocalWeather(coords = null) {
  const hasCoords = coords && Number.isFinite(Number(coords.lat)) && Number.isFinite(Number(coords.lng))
  const lat = hasCoords ? Number(coords.lat) : 30.0444
  const lng = hasCoords ? Number(coords.lng) : 31.2357
  const coordTag = `${lat.toFixed(2)},${lng.toFixed(2)}`
  const cached = readCache(WEATHER_KEY, WEATHER_TTL)
  if (cached?.fresh && cached.coordTag === coordTag && Boolean(cached.isGps) === Boolean(hasCoords)) {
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
    const temp = Math.round(json?.current?.temperature_2m ?? 0)
    const code = Number(json?.current?.weather_code ?? 0)
    let city = hasCoords ? (coords.city || (cached?.coordTag === coordTag ? cached?.city : '')) : 'القاهرة'
    if (hasCoords && !city) city=await resolveDeviceCity(lat,lng)
    if (!city) city = hasCoords ? 'موقعك الحالي' : 'القاهرة'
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

export const fetchCairoWeather = () => fetchLocalWeather(null)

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
