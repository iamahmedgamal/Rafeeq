const WEATHER_KEY = 'rafeeq_weather_cache_v1'
const FX_KEY = 'rafeeq_fx_cache_v1'
const WEATHER_TTL = 3 * 60 * 60 * 1000 // 3 hours
const FX_TTL = 6 * 60 * 60 * 1000 // 6 hours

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

export async function fetchCairoWeather() {
  const cached = readCache(WEATHER_KEY, WEATHER_TTL)
  if (cached?.fresh) return { ...cached, fromCache: true }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4500)
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m,weather_code&timezone=Africa%2FCairo',
      { signal: ctrl.signal }
    )
    clearTimeout(timer)
    if (!res.ok) throw new Error('weather_http')
    const json = await res.json()
    const temp = Math.round(json?.current?.temperature_2m ?? 0)
    const code = Number(json?.current?.weather_code ?? 0)
    const payload = {
      temp,
      label: wmoToArabic(code),
      city: 'القاهرة',
      updatedAt: new Date().toISOString()
    }
    writeCache(WEATHER_KEY, payload)
    return { ...payload, fromCache: false }
  } catch {
    clearTimeout(timer)
    return cached ? { ...cached, fromCache: true, stale: true } : null
  }
}

export async function fetchExchangeRates() {
  const cached = readCache(FX_KEY, FX_TTL)
  if (cached?.fresh) return { ...cached, fromCache: true }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 5000)
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: ctrl.signal })
    clearTimeout(timer)
    if (!res.ok) throw new Error('fx_http')
    const json = await res.json()
    const r = json?.rates
    if (!r?.EGP) throw new Error('fx_missing_egp')
    const egpPerUsd = r.EGP
    const toEgp = code => (r[code] ? +(egpPerUsd / r[code]).toFixed(2) : null)
    const payload = {
      rates: {
        USD: +egpPerUsd.toFixed(2),
        EUR: toEgp('EUR'),
        SAR: toEgp('SAR'),
        AED: toEgp('AED'),
        GBP: toEgp('GBP'),
        KWD: toEgp('KWD')
      },
      updatedAt: json.time_last_update_utc || new Date().toISOString(),
      source: 'open.er-api.com'
    }
    writeCache(FX_KEY, payload)
    return { ...payload, fromCache: false }
  } catch {
    clearTimeout(timer)
    return cached ? { ...cached, fromCache: true, stale: true } : null
  }
}

export const fetchRatesToEgp = fetchExchangeRates
